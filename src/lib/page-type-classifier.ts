/**
 * Page type classifier — HIR-1
 *
 * Rule-based classification of page type from URL patterns + HTML signals.
 * No LLM call. Fast, deterministic, auditable.
 *
 * The page types mirror style-profiler's `page_type_templates` keys so the
 * classifier's output plugs directly into targeted template extraction.
 */

export type PageType =
  | "blog_post"
  | "service_page"
  | "location_page"
  | "landing_page"
  | "informational_page"
  | "product_page"
  | "unknown";

interface ClassifyInput {
  url: string;
  html: string;
  baseUrl: string;
}

interface ClassifyResult {
  pageType: PageType;
  /** 0–1 — how sure we are. Low confidence results should be double-checked. */
  confidence: number;
  signals: string[];
}

// ─── URL-pattern signals ─────────────────────────────────────────────────
// Tuned for Dutch WordPress sites. Expand with patterns for other locales.

const URL_PATTERNS: Array<{ pattern: RegExp; type: PageType; weight: number; name: string }> = [
  // Blog
  { pattern: /\/blog\//i, type: "blog_post", weight: 0.6, name: "path:/blog/" },
  { pattern: /\/artikel\//i, type: "blog_post", weight: 0.6, name: "path:/artikel/" },
  { pattern: /\/news\//i, type: "blog_post", weight: 0.6, name: "path:/news/" },
  { pattern: /\/nieuws\//i, type: "blog_post", weight: 0.6, name: "path:/nieuws/" },
  { pattern: /\/\d{4}\/\d{2}\//i, type: "blog_post", weight: 0.4, name: "date-structured URL" },

  // Service
  { pattern: /\/diensten?\//i, type: "service_page", weight: 0.7, name: "path:/diensten/" },
  { pattern: /\/services?\//i, type: "service_page", weight: 0.7, name: "path:/services/" },
  { pattern: /\/aanbod\//i, type: "service_page", weight: 0.6, name: "path:/aanbod/" },
  { pattern: /\/oplossingen\//i, type: "service_page", weight: 0.5, name: "path:/oplossingen/" },

  // Location
  { pattern: /\/locaties?\//i, type: "location_page", weight: 0.7, name: "path:/locaties/" },
  { pattern: /\/locations?\//i, type: "location_page", weight: 0.7, name: "path:/locations/" },
  { pattern: /\/vestiging\//i, type: "location_page", weight: 0.6, name: "path:/vestiging/" },
  {
    // e.g. /schoonmaakbedrijf-utrecht/ or /tandarts-amsterdam/
    pattern: /\/[a-z-]+-(amsterdam|rotterdam|den-haag|utrecht|eindhoven|groningen|tilburg|almere|breda|nijmegen|apeldoorn|haarlem|arnhem|enschede|amersfoort|zaanstad|zwolle|leiden|maastricht|dordrecht|ede|leeuwarden|alphen-aan-den-rijn|emmen|delft|venlo|deventer|sittard-geleen|helmond|oss|amstelveen|hilversum|heerlen|roosendaal|purmerend|schiedam|leidschendam|spijkenisse|vlaardingen|barneveld|ede|nijkerk|harderwijk)\/?$/i,
    type: "location_page", weight: 0.8, name: "city-slug URL",
  },

  // Landing
  { pattern: /\/lp\//i, type: "landing_page", weight: 0.7, name: "path:/lp/" },
  { pattern: /\/landing\//i, type: "landing_page", weight: 0.7, name: "path:/landing/" },
  { pattern: /\/campagne\//i, type: "landing_page", weight: 0.6, name: "path:/campagne/" },
  { pattern: /\/actie\//i, type: "landing_page", weight: 0.5, name: "path:/actie/" },

  // Informational
  { pattern: /\/kennisbank\//i, type: "informational_page", weight: 0.6, name: "path:/kennisbank/" },
  { pattern: /\/uitleg\//i, type: "informational_page", weight: 0.5, name: "path:/uitleg/" },
  { pattern: /\/wat-is-\//i, type: "informational_page", weight: 0.6, name: "path:/wat-is-/" },
  { pattern: /\/(veelgestelde-vragen|faq)\/?/i, type: "informational_page", weight: 0.5, name: "faq URL" },
  { pattern: /\/over-ons\/?/i, type: "informational_page", weight: 0.6, name: "path:/over-ons/" },
  { pattern: /\/about\/?/i, type: "informational_page", weight: 0.6, name: "path:/about/" },

  // Product
  { pattern: /\/product\//i, type: "product_page", weight: 0.8, name: "path:/product/" },
  { pattern: /\/shop\//i, type: "product_page", weight: 0.6, name: "path:/shop/" },
  { pattern: /\/winkel\//i, type: "product_page", weight: 0.6, name: "path:/winkel/" },
];

// ─── HTML-content signals ────────────────────────────────────────────────

interface HtmlSignal {
  check: (html: string) => boolean;
  type: PageType;
  weight: number;
  name: string;
}

const HTML_SIGNALS: HtmlSignal[] = [
  // WooCommerce product — very high confidence
  {
    check: (h) => /woocommerce|wc-add-to-cart|single-product/.test(h),
    type: "product_page", weight: 0.9, name: "woocommerce markup",
  },
  { check: (h) => /add_to_cart|class="price"/.test(h), type: "product_page", weight: 0.6, name: "price/cart markup" },

  // Blog signals
  { check: (h) => /class="[^"]*(?:post-|single-post|entry-|blog-post)/i.test(h), type: "blog_post", weight: 0.6, name: "class:post-*" },
  { check: (h) => /<time[^>]+datetime/i.test(h), type: "blog_post", weight: 0.3, name: "<time datetime>" },
  { check: (h) => /"@type":\s*"(?:Article|BlogPosting|NewsArticle)"/i.test(h), type: "blog_post", weight: 0.8, name: "Article schema" },
  { check: (h) => /leestijd|reading.?time|min.?read/i.test(h), type: "blog_post", weight: 0.4, name: "reading-time marker" },

  // Service signals
  { check: (h) => /"@type":\s*"Service"/i.test(h), type: "service_page", weight: 0.8, name: "Service schema" },
  { check: (h) => /<h2[^>]*>\s*(?:onze aanpak|werkwijze|proces|hoe werkt het)/i.test(h), type: "service_page", weight: 0.4, name: "process h2" },

  // Location signals
  { check: (h) => /"@type":\s*"LocalBusiness"/i.test(h), type: "location_page", weight: 0.7, name: "LocalBusiness schema" },
  { check: (h) => /<address\b/i.test(h), type: "location_page", weight: 0.4, name: "<address> tag" },
  { check: (h) => /openingstijden|opening.?hours/i.test(h), type: "location_page", weight: 0.4, name: "opening hours" },
  { check: (h) => /maps\.google\.com|google\.com\/maps/i.test(h), type: "location_page", weight: 0.3, name: "google maps embed" },

  // Landing signals
  { check: (h) => /<button[^>]*>\s*(?:schrijf[- ]?in|meld[- ]?aan|registreer|nu inschrijven)/i.test(h), type: "landing_page", weight: 0.4, name: "conversion button text" },

  // Informational signals
  { check: (h) => /"@type":\s*"FAQPage"/i.test(h), type: "informational_page", weight: 0.7, name: "FAQPage schema" },
  { check: (h) => (h.match(/<h2|<h3/gi)?.length ?? 0) >= 5 && !/wc-add-to-cart/.test(h), type: "informational_page", weight: 0.2, name: "many headings (≥5)" },
];

/**
 * Classify a single page. Returns the winning page type and a confidence
 * score 0–1. If all signals fall below threshold, returns "unknown" with 0.
 */
export function classifyPageType(input: ClassifyInput): ClassifyResult {
  const { url, html } = input;
  const scores: Partial<Record<PageType, number>> = {};
  const signals: string[] = [];

  // URL signals
  for (const p of URL_PATTERNS) {
    if (p.pattern.test(url)) {
      scores[p.type] = (scores[p.type] ?? 0) + p.weight;
      signals.push(`url:${p.name}`);
    }
  }

  // HTML signals
  for (const s of HTML_SIGNALS) {
    try {
      if (s.check(html)) {
        scores[s.type] = (scores[s.type] ?? 0) + s.weight;
        signals.push(`html:${s.name}`);
      }
    } catch {
      // Regex on big HTML can fail; skip
    }
  }

  // Pick winner
  const entries = Object.entries(scores) as [PageType, number][];
  if (entries.length === 0) {
    return { pageType: "unknown", confidence: 0, signals };
  }

  entries.sort((a, b) => b[1] - a[1]);
  const [winnerType, winnerScore] = entries[0];

  // Normalise confidence: cap at 1.0. A score of ~1.5 means strong match.
  const confidence = Math.min(1, winnerScore / 1.5);

  // If the top score is very low (< 0.4), treat as unknown
  if (confidence < 0.25) {
    return { pageType: "unknown", confidence, signals };
  }

  return { pageType: winnerType, confidence, signals };
}
