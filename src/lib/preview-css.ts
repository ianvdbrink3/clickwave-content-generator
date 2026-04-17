/**
 * Preview CSS builder — QW-3
 *
 * Compiles a VisualStyleProfile into a self-contained CSS string suitable
 * for injecting into a sandboxed preview iframe.
 *
 * Extracted from the inline buildPreviewCSS in generate/page.tsx and
 * extended with:
 *   - A top-level :root CSS variables block (so downstream block CSS can
 *     use var(--cw-*) references)
 *   - A broader set of wp-block-* selectors (group, cover, columns, pullquote)
 *   - A more nuanced font-family mapping (minimum 3 buckets instead of serif/not)
 *   - Proper h1 styling so the preview title honours the tokens too
 */

import type { VisualStyleProfile } from "./types";

export interface PreviewDocumentInput {
  /** Full Gutenberg/HTML content body to render */
  contentHtml: string;
  /** Rendered page title (goes in the h1) */
  title: string;
  /** Author display name */
  authorName: string;
  /** Category label above title, or "" to hide */
  categoryLabel?: string;
  /** Reading time in minutes (for blog-style meta line) */
  readingTimeMinutes?: number;
  /** Product short description, if applicable */
  shortDescription?: string;
  /** Tag labels */
  tags?: string[];
  /** Visual tokens (may be undefined → fallback CSS) */
  visual?: VisualStyleProfile;
  /** Single fallback accent color if visual not provided (brand.primaryColor) */
  fallbackAccent: string;
  /** Locale string for date formatting */
  locale?: string;
  /** Show browser chrome frame around preview */
  showChrome?: boolean;
  /** Optional URL shown in the chrome bar */
  chromeUrl?: string;
}

// ─── Token mapping helpers ───────────────────────────────────────────────

function mapBorderRadius(style: string | undefined): string {
  switch (style) {
    case "sharp": return "0px";
    case "pill": return "50px";
    case "rounded": return "6px";
    default: return style || "6px";
  }
}

function mapButtonPadding(style: string | undefined): string {
  switch (style) {
    case "compact": return "8px 18px";
    case "spacious": return "16px 36px";
    default: return "12px 28px";
  }
}

function mapHeadingWeight(weight: string | undefined): string {
  switch (weight) {
    case "extrabold": return "800";
    case "bold": return "700";
    case "semibold": return "600";
    case "regular": return "400";
    case "light": return "300";
    default: return "700";
  }
}

function mapFontFamily(style: string | undefined, fallback: "body" | "heading"): string {
  // Three buckets instead of binary serif/not:
  //   serif       → Georgia stack
  //   modern/sans → Inter-ish system stack
  //   minimal     → lighter geometric stack
  switch (style) {
    case "serif":
      return `Georgia, 'Times New Roman', 'Source Serif Pro', serif`;
    case "modern":
    case "minimal":
      // "modern" typically means geometric sans (Inter, Manrope, Figtree).
      // We can't load custom fonts in the iframe without a font URL, so we
      // use the best available system match + a web-safe fallback.
      return `'Inter', 'Söhne', -apple-system, BlinkMacSystemFont, 'Segoe UI', system-ui, sans-serif`;
    case "sans":
    default:
      return `-apple-system, BlinkMacSystemFont, 'Segoe UI', system-ui, Roboto, sans-serif`;
  }
}

function mapLineHeight(height: string | undefined): string {
  switch (height) {
    case "tight": return "1.5";
    case "relaxed": return "1.85";
    case "normal": return "1.7";
    default: return "1.75";
  }
}

function mapLetterSpacing(spacing: string | undefined): string {
  switch (spacing) {
    case "tight": return "-0.02em";
    case "wide": return "0.02em";
    case "normal": return "0";
    default: return "-0.01em";
  }
}

// ─── Main builder ────────────────────────────────────────────────────────

/**
 * Build a scoped stylesheet from visual tokens. Uses CSS custom properties
 * on :root so block styles can reference var(--cw-*).
 */
export function buildPreviewCss(visual: VisualStyleProfile | undefined, fallbackAccent: string): string {
  const v = visual;
  const accent = v?.colors.accent || fallbackAccent;
  const linkColor = v?.colors.link_color || fallbackAccent;
  const primaryText = v?.colors.primary_text || "#111111";
  const secondaryText = v?.colors.secondary_text || "#666666";
  const borderColor = v?.colors.border_color || "#e0e0e0";
  const pageBg = v?.colors.page_background || "#ffffff";
  const sectionLight = v?.colors.section_background_light || "#f5f5f5";
  const btnBg = v?.colors.primary_button_bg || fallbackAccent;
  const btnText = v?.colors.primary_button_text || "#ffffff";

  const bodyFont = mapFontFamily(v?.typography.body_font_style, "body");
  const headingFont = mapFontFamily(v?.typography.heading_font_style, "heading");
  const headingWeight = mapHeadingWeight(v?.typography.heading_weight);
  const lineHeight = mapLineHeight(v?.typography.line_height);
  const headingTracking = mapLetterSpacing(v?.typography.heading_letter_spacing);

  const btnRadius = mapBorderRadius(v?.buttons.border_radius);
  const btnPadding = mapButtonPadding(v?.buttons.padding_style);
  const btnTextTransform = v?.buttons.text_transform || "none";

  const contentMaxWidth = v?.layout.content_max_width || "780px";

  return `
:root {
  --cw-bg: ${pageBg};
  --cw-section-light: ${sectionLight};
  --cw-text: ${primaryText};
  --cw-text-secondary: ${secondaryText};
  --cw-accent: ${accent};
  --cw-link: ${linkColor};
  --cw-border: ${borderColor};
  --cw-btn-bg: ${btnBg};
  --cw-btn-text: ${btnText};
  --cw-btn-radius: ${btnRadius};
  --cw-btn-padding: ${btnPadding};
  --cw-btn-text-transform: ${btnTextTransform};
  --cw-heading-font: ${headingFont};
  --cw-body-font: ${bodyFont};
  --cw-heading-weight: ${headingWeight};
  --cw-heading-tracking: ${headingTracking};
  --cw-line-height: ${lineHeight};
  --cw-content-max-width: ${contentMaxWidth};
}

* { box-sizing: border-box; }

html, body {
  margin: 0;
  padding: 0;
  background: var(--cw-bg);
  color: var(--cw-text);
  font-family: var(--cw-body-font);
  font-size: 17px;
  line-height: var(--cw-line-height);
  -webkit-font-smoothing: antialiased;
}

.cw-page {
  max-width: var(--cw-content-max-width);
  margin: 0 auto;
  padding: 48px 32px 64px;
}

.cw-category-label {
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  color: var(--cw-accent);
  margin-bottom: 16px;
  font-family: var(--cw-body-font);
}

.cw-title {
  font-family: var(--cw-heading-font);
  font-size: 40px;
  font-weight: var(--cw-heading-weight);
  line-height: 1.15;
  letter-spacing: var(--cw-heading-tracking);
  color: var(--cw-text);
  margin: 0 0 16px;
}

.cw-meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 12px;
  margin-bottom: 32px;
  padding-bottom: 24px;
  border-bottom: 1px solid var(--cw-border);
  font-size: 13px;
  color: var(--cw-text-secondary);
}
.cw-meta strong { color: var(--cw-text); font-weight: 600; }
.cw-meta-sep { opacity: 0.5; }

.cw-short-desc {
  font-size: 18px;
  line-height: 1.6;
  color: var(--cw-text-secondary);
  margin: 0 0 32px;
  font-style: italic;
  border-left: 3px solid var(--cw-accent);
  padding-left: 16px;
}

.cw-content {
  color: var(--cw-text);
}

.cw-content p { margin: 0 0 20px; }
.cw-content h2 {
  font-family: var(--cw-heading-font);
  font-size: 28px;
  font-weight: var(--cw-heading-weight);
  letter-spacing: var(--cw-heading-tracking);
  color: var(--cw-text);
  margin: 44px 0 16px;
  line-height: 1.25;
}
.cw-content h3 {
  font-family: var(--cw-heading-font);
  font-size: 21px;
  font-weight: var(--cw-heading-weight);
  color: var(--cw-text);
  margin: 32px 0 12px;
  line-height: 1.3;
}
.cw-content h4 {
  font-family: var(--cw-heading-font);
  font-size: 17px;
  font-weight: 600;
  color: var(--cw-text);
  margin: 24px 0 8px;
}
.cw-content ul, .cw-content ol { margin: 0 0 20px; padding-left: 24px; }
.cw-content li { margin-bottom: 6px; }
.cw-content strong, .cw-content b { font-weight: 700; color: var(--cw-text); }
.cw-content em, .cw-content i { font-style: italic; }
.cw-content a {
  color: var(--cw-link);
  text-decoration: underline;
  text-underline-offset: 2px;
}
.cw-content blockquote,
.cw-content .wp-block-quote {
  border-left: 3px solid var(--cw-accent);
  margin: 28px 0;
  padding: 4px 0 4px 20px;
  color: var(--cw-text-secondary);
  font-style: italic;
  font-size: 18px;
}
.cw-content blockquote cite,
.cw-content .wp-block-quote cite {
  display: block;
  margin-top: 8px;
  font-size: 13px;
  font-style: normal;
  color: var(--cw-text-secondary);
}
.cw-content .wp-block-pullquote {
  margin: 32px 0;
  padding: 24px;
  text-align: center;
  border-top: 2px solid var(--cw-accent);
  border-bottom: 2px solid var(--cw-accent);
  font-size: 20px;
  line-height: 1.4;
}
.cw-content hr,
.cw-content .wp-block-separator {
  border: none;
  border-top: 1px solid var(--cw-border);
  margin: 36px 0;
}
.cw-content .wp-block-separator.is-style-wide { border-top-width: 2px; }
.cw-content .wp-block-separator.is-style-dots {
  border-top: none;
  text-align: center;
  line-height: 1;
}
.cw-content .wp-block-separator.is-style-dots::before {
  content: "· · ·";
  color: var(--cw-text-secondary);
  font-size: 20px;
  letter-spacing: 1em;
}

.cw-content table {
  width: 100%;
  border-collapse: collapse;
  margin: 24px 0;
  font-size: 14px;
}
.cw-content th {
  background: var(--cw-section-light);
  padding: 10px 14px;
  text-align: left;
  font-weight: 600;
  border: 1px solid var(--cw-border);
  color: var(--cw-text);
}
.cw-content td {
  padding: 9px 14px;
  border: 1px solid var(--cw-border);
  color: var(--cw-text-secondary);
}
.cw-content figure.wp-block-table { margin: 0; }

.cw-content .wp-block-buttons {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  margin: 28px 0;
}
.cw-content .wp-block-button__link,
.cw-content .wp-block-button .wp-block-button__link {
  display: inline-block;
  background: var(--cw-btn-bg);
  color: var(--cw-btn-text) !important;
  text-decoration: none !important;
  padding: var(--cw-btn-padding);
  border-radius: var(--cw-btn-radius);
  font-size: 15px;
  font-weight: 600;
  text-transform: var(--cw-btn-text-transform);
  border: none;
  cursor: pointer;
}

.cw-content .wp-block-group {
  padding: 24px;
  margin: 24px 0;
  border-radius: var(--cw-btn-radius);
}
.cw-content .wp-block-group.has-background {
  background: var(--cw-section-light);
}

.cw-content .wp-block-columns {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 24px;
  margin: 24px 0;
}
@media (max-width: 600px) {
  .cw-content .wp-block-columns { grid-template-columns: 1fr; }
}

.cw-content .wp-block-cover {
  position: relative;
  padding: 48px 24px;
  background: var(--cw-section-light);
  border-radius: var(--cw-btn-radius);
  margin: 24px 0;
}

.cw-tags {
  margin-top: 48px;
  padding-top: 24px;
  border-top: 1px solid var(--cw-border);
  display: flex;
  gap: 6px;
  flex-wrap: wrap;
}
.cw-tags span {
  padding: 4px 10px;
  background: var(--cw-section-light);
  border-radius: 20px;
  font-size: 12px;
  color: var(--cw-text-secondary);
}

/* Chrome bar (fake browser frame) */
.cw-chrome {
  background: #f0f0f0;
  border-bottom: 1px solid var(--cw-border);
  padding: 8px 16px;
  display: flex;
  align-items: center;
  gap: 8px;
  font-family: -apple-system, BlinkMacSystemFont, system-ui, sans-serif;
}
.cw-chrome-dots { display: flex; gap: 5px; }
.cw-chrome-dots span {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  display: block;
}
.cw-chrome-url {
  flex: 1;
  background: #fff;
  border: 1px solid #d0d0d0;
  border-radius: 5px;
  padding: 3px 10px;
  font-size: 11.5px;
  color: #555;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.cw-chrome-id {
  font-size: 10.5px;
  color: #888;
  white-space: nowrap;
}
`;
}

/**
 * Build a complete standalone HTML document ready for `iframe srcDoc`.
 */
export function buildPreviewDocument(input: PreviewDocumentInput): string {
  const {
    contentHtml, title, authorName, categoryLabel, readingTimeMinutes,
    shortDescription, tags, visual, fallbackAccent,
    locale = "nl-NL", showChrome = true, chromeUrl,
  } = input;

  // Strip WordPress block comments from rendered content — they're not
  // useful in the preview and can clutter the output.
  const cleanContent = contentHtml.replace(/<!--[^>]*-->/g, "");

  const css = buildPreviewCss(visual, fallbackAccent);
  const formattedDate = new Date().toLocaleDateString(locale, {
    day: "numeric", month: "long", year: "numeric",
  });
  const visualIdentity = visual?.visual_identity || "default";

  const chromeHtml = showChrome ? `
    <div class="cw-chrome">
      <div class="cw-chrome-dots">
        <span style="background:#ff5f57"></span>
        <span style="background:#febc2e"></span>
        <span style="background:#28c840"></span>
      </div>
      <div class="cw-chrome-url">${escapeHtml(chromeUrl ?? "")}</div>
      <div class="cw-chrome-id">◈ stijl: ${escapeHtml(visualIdentity)}</div>
    </div>
  ` : "";

  const categoryHtml = categoryLabel ? `<div class="cw-category-label">${escapeHtml(categoryLabel)}</div>` : "";
  const readingHtml = typeof readingTimeMinutes === "number" ? `
    <span class="cw-meta-sep">·</span>
    <span>${readingTimeMinutes} min leestijd</span>
  ` : "";
  const shortDescHtml = shortDescription ? `<p class="cw-short-desc">${escapeHtml(shortDescription)}</p>` : "";
  const tagsHtml = tags && tags.length > 0 ? `
    <div class="cw-tags">
      ${tags.map(t => `<span>${escapeHtml(t)}</span>`).join("")}
    </div>
  ` : "";

  return `<!DOCTYPE html>
<html lang="${locale.split("-")[0] || "nl"}">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Preview — ${escapeHtml(title)}</title>
<style>${css}</style>
</head>
<body>
${chromeHtml}
<article class="cw-page">
  ${categoryHtml}
  <h1 class="cw-title">${escapeHtml(title)}</h1>
  <div class="cw-meta">
    <span>Door <strong>${escapeHtml(authorName)}</strong></span>
    <span class="cw-meta-sep">·</span>
    <span>${formattedDate}</span>
    ${readingHtml}
  </div>
  ${shortDescHtml}
  <div class="cw-content">${cleanContent}</div>
  ${tagsHtml}
</article>
</body>
</html>`;
}

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}
