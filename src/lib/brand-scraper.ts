import { generateText } from "ai";
import { anthropic } from "@ai-sdk/anthropic";

const HEADERS = { "User-Agent": "Clickwave-Brand-Scraper/1.0" };

async function fetchText(url: string): Promise<string> {
  try {
    const res = await fetch(url, { headers: HEADERS, signal: AbortSignal.timeout(8000) });
    if (!res.ok) return "";
    return await res.text();
  } catch {
    return "";
  }
}

function resolveUrl(base: string, href: string): string {
  if (!href) return "";
  if (href.startsWith("http")) return href;
  if (href.startsWith("//")) return `https:${href}`;
  const origin = new URL(base).origin;
  return href.startsWith("/") ? `${origin}${href}` : `${origin}/${href}`;
}

function stripHtml(html: string): string {
  return html
    .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, "")
    .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, "")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

async function fetchWpPosts(baseUrl: string, count = 5): Promise<{title: string; url: string; content: string}[]> {
  try {
    const apiBase = baseUrl.replace(/\/$/, "");
    const res = await fetch(`${apiBase}/wp-json/wp/v2/posts?per_page=${count}&_embed`, {
      headers: HEADERS, signal: AbortSignal.timeout(8000)
    });
    if (!res.ok) return [];
    const posts = await res.json();
    return posts.map((p: any) => ({
      title: p.title?.rendered || "",
      url: p.link || "",
      content: stripHtml(p.content?.rendered || "").slice(0, 2000),
    }));
  } catch { return []; }
}

async function fetchWpPages(baseUrl: string): Promise<{title: string; url: string; content: string}[]> {
  try {
    const apiBase = baseUrl.replace(/\/$/, "");
    const res = await fetch(`${apiBase}/wp-json/wp/v2/pages?per_page=10&_embed`, {
      headers: HEADERS, signal: AbortSignal.timeout(8000)
    });
    if (!res.ok) return [];
    const pages = await res.json();
    return pages.map((p: any) => ({
      title: p.title?.rendered || "",
      url: p.link || "",
      content: stripHtml(p.content?.rendered || "").slice(0, 1000),
    }));
  } catch { return []; }
}

async function fetchWpMenus(baseUrl: string): Promise<string[]> {
  try {
    const apiBase = baseUrl.replace(/\/$/, "");
    const res = await fetch(`${apiBase}/wp-json/wp/v2/menus`, {
      headers: HEADERS, signal: AbortSignal.timeout(5000)
    });
    if (!res.ok) return [];
    const menus = await res.json();
    if (!Array.isArray(menus)) return [];
    return menus.flatMap((m: any) =>
      (m.items || []).map((i: any) => i.title || i.label || "")
    ).filter(Boolean);
  } catch { return []; }
}

async function fetchWpCategories(baseUrl: string): Promise<string[]> {
  try {
    const apiBase = baseUrl.replace(/\/$/, "");
    const res = await fetch(`${apiBase}/wp-json/wp/v2/categories?per_page=20&hide_empty=true`, {
      headers: HEADERS, signal: AbortSignal.timeout(5000)
    });
    if (!res.ok) return [];
    const cats = await res.json();
    return cats.map((c: any) => c.name).filter(Boolean);
  } catch { return []; }
}

export async function scrapeBrandFromUrl(url: string) {
  const baseUrl = url.replace(/\/$/, "");

  const [
    homepageHtml,
    wpPosts,
    wpPages,
    wpMenuItems,
    wpCategories,
  ] = await Promise.all([
    fetchText(baseUrl),
    fetchWpPosts(baseUrl, 5),
    fetchWpPages(baseUrl),
    fetchWpMenus(baseUrl),
    fetchWpCategories(baseUrl),
  ]);

  if (!homepageHtml) throw new Error(`Kan ${url} niet ophalen`);

  const cssMatches = homepageHtml.match(/href="([^"]*\.css[^"]*)"/g) || [];
  const cssUrls = cssMatches
    .map(m => resolveUrl(baseUrl, m.match(/href="([^"]*)"/)?.[1] || ""))
    .filter(Boolean)
    .slice(0, 3);

  let cssContent = "";
  for (const cssUrl of cssUrls) {
    const text = await fetchText(cssUrl);
    if (text) cssContent += text.slice(0, 3000) + "\n";
  }

  const homepageText = stripHtml(homepageHtml).slice(0, 3000);

  const navLinks = wpMenuItems.length > 0 ? wpMenuItems :
    Array.from(new Set(
      (homepageHtml.match(/<nav[^>]*>[\s\S]*?<\/nav>/gi) || [""])
        .join(" ")
        .match(/href="([^"#][^"]*)"|>([^<]+)</g)
        ?.map(m => m.match(/>([^<]+)</)?.[1]?.trim() || "")
        .filter(t => t.length > 0 && t.length < 40) || []
    )).slice(0, 10) as string[];

  const siteStructure = {
    navigation: navLinks,
    pages: wpPages.map(p => ({ title: p.title, url: p.url })),
    blogCategories: wpCategories,
    totalBlogPosts: wpPosts.length,
  };

  const contextParts: string[] = [];
  contextParts.push(`WEBSITE: ${url}`);
  contextParts.push(`\nNAVIGATIESTRUCTUUR:\n${navLinks.length > 0 ? navLinks.map(l => `- ${l}`).join("\n") : "Niet beschikbaar"}`);
  contextParts.push(`\nPAGINA'S:\n${wpPages.length > 0 ? wpPages.map(p => `- ${p.title}: ${p.url}`).join("\n") : "Niet via REST API beschikbaar"}`);
  if (wpCategories.length > 0) contextParts.push(`\nBLOG CATEGORIE\u00ebN: ${wpCategories.join(", ")}`);
  contextParts.push(`\nHOMEPAGE TEKST (eerste 3000 tekens):\n${homepageText}`);
  contextParts.push(`\nCSS (eerste 6000 tekens):\n${cssContent.slice(0, 6000)}`);
  if (wpPosts.length > 0) {
    contextParts.push(`\nBESTAANDE BLOGPOSTS (voor tone of voice analyse):`);
    wpPosts.forEach(post => {
      contextParts.push(`\n### ${post.title}\nURL: ${post.url}\n${post.content}`);
    });
  }
  if (wpPages.length > 0) {
    contextParts.push(`\nPAGINA CONTENT (voor schrijfstijl analyse):`);
    wpPages.slice(0, 3).forEach(page => {
      if (page.content) contextParts.push(`\n### ${page.title}\n${page.content}`);
    });
  }

  const { text } = await generateText({
    model: anthropic("claude-sonnet-4-5"),
    maxTokens: 4000,
    prompt: `Analyseer deze Nederlandse website grondig en geef een volledig ingevuld brand profile terug.\n\n${contextParts.join("\n")}\n\nAnalyseer op basis van bovenstaande data:\n1. De exacte huisstijl (kleuren direct uit CSS, fonts)\n2. De tone of voice (formeel/informeel, je/u, doelgroep)\n3. Terugkerende zinnen, woorden en CTA's\n4. Woorden die de klant NIET gebruikt\n5. De structuur van blogartikelen\n6. SEO-patronen\n7. De merkpersoonlijkheid\n\nGeef ALLEEN een JSON object terug. Geen markdown, geen uitleg:\n\n{\n  "style": {\n    "primaryColor": "#hex",\n    "secondaryColor": "#hex",\n    "accentColor": "#hex of null",\n    "backgroundColor": "#hex",\n    "textColor": "#hex",\n    "fontHeading": "font naam",\n    "fontBody": "font naam",\n    "headingStyle": "beschrijving",\n    "buttonStyle": "beschrijving"\n  },\n  "tone": {\n    "formality": "informeel|neutraal|formeel",\n    "perspective": "je/jij|u|wij|men",\n    "doelgroep": "concrete beschrijving",\n    "kenmerken": ["kenmerk1", "kenmerk2"],\n    "merkpersoonlijkheid": "\u00e9\u00e9n zin",\n    "verbodenWoorden": ["woord1"],\n    "verplichtWoorden": ["woord1"],\n    "voorbeeldZinnen": ["echte zin uit de website"],\n    "schrijfregels": ["regel1", "regel2"]\n  },\n  "seo": {\n    "metaDescriptionStyle": "beschrijving",\n    "slugStyle": "beschrijving",\n    "focusKeywordPlacement": "beschrijving"\n  },\n  "contentStructure": {\n    "introStyle": "hoe beginnen artikelen",\n    "outroStyle": "hoe eindigen artikelen",\n    "preferredCtaText": "meest gebruikte CTA tekst",\n    "preferredCtaUrl": "meest gebruikte CTA URL"\n  },\n  "referenceContent": [\n    { "title": "titel", "url": "URL", "content": "eerste 500 tekens" }\n  ],\n  "siteStructure": ${JSON.stringify(siteStructure)}\n}`,
  });

  const clean = text.replace(/^```(?:json)?\n?|\n?```$/g, "").trim();
  const jsonMatch = clean.match(/\{[\s\S]*\}/);
  if (!jsonMatch) throw new Error(`Analyse kon niet geparsed worden. Response: ${clean.slice(0, 300)}`);

  return JSON.parse(jsonMatch[0]);
}
