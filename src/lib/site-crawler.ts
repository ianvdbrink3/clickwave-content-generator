/**
 * Site crawler — HIR-1
 *
 * Replaces the simplistic "5 posts + 3 pages" approach in the old
 * brand-scraper with a sitemap-aware crawl that samples pages by type.
 *
 * Pipeline:
 *   1. Fetch homepage HTML + CSS
 *   2. Try to find a sitemap (wp-sitemap.xml, sitemap_index.xml, sitemap.xml)
 *   3. If sitemap present: parse URLs, classify by page type, sample per type
 *   4. Fallback: WP REST API + homepage nav link crawl
 *   5. For each sampled URL, fetch raw HTML (NOT stripped — Gutenberg HTML is
 *      needed to extract block patterns)
 *
 * Output is consumed by style-profiler.ts which runs targeted Claude calls
 * per page type instead of one giant catch-all call.
 */

import { classifyPageType, type PageType } from "./page-type-classifier";

const HEADERS = { "User-Agent": "Clickwave-Site-Crawler/1.0" };
const FETCH_TIMEOUT = 8000;

export interface CrawledPage {
  url: string;
  title: string;
  /** Raw HTML (not stripped) — needed for block/class extraction */
  rawHtml: string;
  /** Plain text, capped at 4000 chars — for tone/voice analysis */
  plainText: string;
  /** Classification confidence 0–1 */
  pageType: PageType;
  classificationConfidence: number;
}

export interface CrawlResult {
  homepage: {
    url: string;
    rawHtml: string;
    plainText: string;
  };
  cssContent: string;
  navigationLinks: string[];
  wpCategories: string[];
  /** Sampled pages, organised by detected page type */
  samplesByType: Partial<Record<PageType, CrawledPage[]>>;
  /** Raw flat list of everything we crawled — useful for fallback site-wide analysis */
  allSamples: CrawledPage[];
  /** Metadata about crawl quality */
  meta: {
    sitemapUsed: boolean;
    restApiUsed: boolean;
    totalUrlsDiscovered: number;
    totalUrlsSampled: number;
  };
}

async function fetchText(url: string, timeoutMs = FETCH_TIMEOUT): Promise<string> {
  try {
    const res = await fetch(url, { headers: HEADERS, signal: AbortSignal.timeout(timeoutMs) });
    if (!res.ok) return "";
    return await res.text();
  } catch {
    return "";
  }
}

async function fetchJson<T>(url: string, timeoutMs = FETCH_TIMEOUT): Promise<T | null> {
  try {
    const res = await fetch(url, { headers: HEADERS, signal: AbortSignal.timeout(timeoutMs) });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

function stripHtml(html: string): string {
  return html
    .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, "")
    .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, "")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/\s+/g, " ")
    .trim();
}

function extractTitle(html: string): string {
  const m = html.match(/<title[^>]*>([^<]+)<\/title>/i);
  if (m) return m[1].trim();
  const h1 = html.match(/<h1[^>]*>([^<]+)<\/h1>/i);
  return h1 ? stripHtml(h1[1]).slice(0, 120) : "";
}

function resolveUrl(base: string, href: string): string {
  if (!href) return "";
  if (href.startsWith("http")) return href;
  if (href.startsWith("//")) return `https:${href}`;
  const origin = new URL(base).origin;
  return href.startsWith("/") ? `${origin}${href}` : `${origin}/${href}`;
}

/**
 * Sitemap discovery — try the common locations in order of specificity.
 * WordPress 5.5+ ships /wp-sitemap.xml by default; older sites or Yoast/RankMath
 * use /sitemap_index.xml. Fall back to plain /sitemap.xml last.
 */
async function discoverSitemapUrls(baseUrl: string): Promise<string[]> {
  const candidates = [
    `${baseUrl}/wp-sitemap.xml`,
    `${baseUrl}/sitemap_index.xml`,
    `${baseUrl}/sitemap.xml`,
  ];

  for (const candidate of candidates) {
    const xml = await fetchText(candidate);
    if (!xml) continue;

    // If it's a sitemap index, expand it (one level deep)
    const sitemapRefs = [...xml.matchAll(/<sitemap>[\s\S]*?<loc>([^<]+)<\/loc>[\s\S]*?<\/sitemap>/g)].map(m => m[1]);
    if (sitemapRefs.length > 0) {
      const allUrls: string[] = [];
      // Cap at 10 child sitemaps to avoid huge crawls
      for (const ref of sitemapRefs.slice(0, 10)) {
        const childXml = await fetchText(ref);
        if (!childXml) continue;
        const urls = [...childXml.matchAll(/<url>[\s\S]*?<loc>([^<]+)<\/loc>[\s\S]*?<\/url>/g)].map(m => m[1]);
        allUrls.push(...urls);
      }
      if (allUrls.length > 0) return allUrls;
    }

    // Or a flat sitemap
    const urls = [...xml.matchAll(/<url>[\s\S]*?<loc>([^<]+)<\/loc>[\s\S]*?<\/url>/g)].map(m => m[1]);
    if (urls.length > 0) return urls;
  }

  return [];
}

/** WordPress REST API fallback — works even without sitemap */
async function fetchWpUrlsViaRest(baseUrl: string): Promise<{ url: string; title: string; categories?: string[] }[]> {
  const apiBase = `${baseUrl}/wp-json/wp/v2`;
  const results: { url: string; title: string; categories?: string[] }[] = [];

  // Posts
  const posts = await fetchJson<any[]>(`${apiBase}/posts?per_page=20&_fields=id,link,title`);
  if (posts) {
    results.push(...posts.map(p => ({
      url: p.link || "",
      title: p.title?.rendered || "",
    })).filter(x => x.url));
  }

  // Pages
  const pages = await fetchJson<any[]>(`${apiBase}/pages?per_page=30&_fields=id,link,title`);
  if (pages) {
    results.push(...pages.map(p => ({
      url: p.link || "",
      title: p.title?.rendered || "",
    })).filter(x => x.url));
  }

  return results;
}

async function fetchWpCategories(baseUrl: string): Promise<string[]> {
  const cats = await fetchJson<any[]>(`${baseUrl}/wp-json/wp/v2/categories?per_page=20&hide_empty=true&_fields=name`);
  if (!Array.isArray(cats)) return [];
  return cats.map(c => c.name).filter(Boolean);
}

function extractNavLinksFromHtml(html: string): string[] {
  const navMatches = html.match(/<nav[^>]*>[\s\S]*?<\/nav>/gi) || [];
  const linkTexts = navMatches
    .join(" ")
    .match(/>([^<]{2,40})</g)
    ?.map(m => m.slice(1, -1).trim())
    .filter(t => t && !t.includes("{") && !t.includes("\n")) ?? [];
  return Array.from(new Set(linkTexts)).slice(0, 15);
}

/**
 * Main entrypoint. Does the full crawl + classification + sampling.
 *
 * @param baseUrl The site's base URL (no trailing slash preferred)
 * @param options Optional sampling budget overrides
 */
export async function crawlSite(
  baseUrl: string,
  options: {
    /** Max pages to sample per page type. Default 3. */
    samplesPerType?: number;
    /** Max total pages to sample across all types. Default 15. */
    maxTotalSamples?: number;
  } = {}
): Promise<CrawlResult> {
  const base = baseUrl.replace(/\/$/, "");
  const samplesPerType = options.samplesPerType ?? 3;
  const maxTotalSamples = options.maxTotalSamples ?? 15;

  // ─── 1. Homepage + CSS (parallel) ──────────────────────────────────────
  const [homepageHtml, wpCategories, sitemapUrls, wpRestUrls] = await Promise.all([
    fetchText(base),
    fetchWpCategories(base),
    discoverSitemapUrls(base),
    fetchWpUrlsViaRest(base),
  ]);

  if (!homepageHtml) {
    throw new Error(`Kan homepage ${base} niet ophalen`);
  }

  // CSS — up to 3 stylesheets, 3000 chars each
  const cssMatches = homepageHtml.match(/href="([^"]*\.css[^"]*)"/g) || [];
  const cssUrls = cssMatches
    .map(m => resolveUrl(base, m.match(/href="([^"]*)"/)?.[1] || ""))
    .filter(Boolean)
    .slice(0, 3);

  let cssContent = "";
  for (const cssUrl of cssUrls) {
    const text = await fetchText(cssUrl, 5000);
    if (text) cssContent += text.slice(0, 3000) + "\n\n";
  }

  // ─── 2. Consolidate URLs from sitemap + REST ──────────────────────────
  const sitemapUsed = sitemapUrls.length > 0;
  const restApiUsed = wpRestUrls.length > 0;

  const urlsWithMeta = new Map<string, { title?: string }>();

  for (const u of sitemapUrls) {
    if (u.startsWith(base)) urlsWithMeta.set(u, {});
  }
  for (const r of wpRestUrls) {
    if (!urlsWithMeta.has(r.url) && r.url.startsWith(base)) {
      urlsWithMeta.set(r.url, { title: r.title });
    }
  }

  // Exclude obviously uninteresting URLs (media files, search, tags/categories archives)
  const filteredUrls = [...urlsWithMeta.entries()]
    .filter(([u]) => {
      if (/\.(jpg|jpeg|png|gif|svg|webp|pdf|mp4|webm|zip)$/i.test(u)) return false;
      if (/\/(tag|category|author|wp-admin|wp-content|feed)\//i.test(u)) return false;
      if (u === base || u === `${base}/`) return false;
      return true;
    })
    .map(([url, meta]) => ({ url, title: meta.title ?? "" }));

  // ─── 3. Fetch + classify up to 30 URLs (budget) ───────────────────────
  // We fetch more than we'll sample because classification needs the HTML.
  const CLASSIFICATION_BUDGET = Math.min(30, filteredUrls.length);
  const urlsToClassify = filteredUrls.slice(0, CLASSIFICATION_BUDGET);

  const classified: CrawledPage[] = [];
  // Fetch in small batches of 5 to avoid overwhelming the target server
  const BATCH = 5;
  for (let i = 0; i < urlsToClassify.length; i += BATCH) {
    const batch = urlsToClassify.slice(i, i + BATCH);
    const results = await Promise.all(
      batch.map(async ({ url, title }) => {
        const html = await fetchText(url);
        if (!html) return null;
        const { pageType, confidence } = classifyPageType({
          url,
          html,
          baseUrl: base,
        });
        return {
          url,
          title: title || extractTitle(html),
          rawHtml: html,
          plainText: stripHtml(html).slice(0, 4000),
          pageType,
          classificationConfidence: confidence,
        } as CrawledPage;
      })
    );
    classified.push(...results.filter((r): r is CrawledPage => r !== null));
  }

  // ─── 4. Sample per page type ──────────────────────────────────────────
  const samplesByType: Partial<Record<PageType, CrawledPage[]>> = {};
  for (const page of classified) {
    // Prefer higher-confidence classifications first
    const bucket = (samplesByType[page.pageType] ??= []);
    if (bucket.length < samplesPerType) bucket.push(page);
  }

  // Flatten and cap
  const allSamples = Object.values(samplesByType)
    .flat()
    .sort((a, b) => b.classificationConfidence - a.classificationConfidence)
    .slice(0, maxTotalSamples);

  const navigationLinks = extractNavLinksFromHtml(homepageHtml);

  return {
    homepage: {
      url: base,
      rawHtml: homepageHtml,
      plainText: stripHtml(homepageHtml).slice(0, 4000),
    },
    cssContent,
    navigationLinks,
    wpCategories,
    samplesByType,
    allSamples,
    meta: {
      sitemapUsed,
      restApiUsed,
      totalUrlsDiscovered: urlsWithMeta.size,
      totalUrlsSampled: allSamples.length,
    },
  };
}
