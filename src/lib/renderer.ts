/**
 * Content renderer — Fase 1
 *
 * Central dispatch that converts LLM-generated HTML into the format that
 * matches the brand's `contentMode`. The LLM always produces Gutenberg-shaped
 * HTML (because that's the richest format to reason about); this module
 * converts down to simpler formats where needed.
 *
 * Why not prompt the LLM per mode? Because:
 *   - Gutenberg is a strict superset in terms of semantic information
 *   - Converting Gutenberg → HTML is deterministic; the reverse is lossy
 *   - One prompt path is easier to maintain than three
 *
 * The brand.wp.contentMode determines the target format; renderer.ts
 * handles the conversion without needing a second LLM call.
 */

import type { BrandProfile, ContentMode } from "./types";
import { resolveContentMode } from "./types";
import { convertGutenbergToClassicHtml } from "./renderers/classic-html";
import { convertGutenbergToElementor } from "./renderers/elementor";

export interface RenderResult {
  /** Final content string in the brand's target format. */
  content: string;
  /** The mode that was actually used (resolved from brand). */
  mode: ContentMode;
  /** Extra data for certain modes (e.g. Elementor post meta). */
  meta?: {
    /** Elementor needs `_elementor_data` as a stringified JSON in post_meta. */
    elementorData?: string;
    /** Elementor also needs `_elementor_edit_mode = "builder"`. */
    elementorEditMode?: string;
  };
}

/**
 * Render Gutenberg-format input into the brand's target content mode.
 *
 * For "gutenberg" mode, this is a no-op — we just pass the input through.
 * For "classic_html", we strip the wp:* block comments.
 * For "elementor", we parse the Gutenberg blocks and emit Elementor widget JSON.
 */
export function renderContent(
  gutenbergHtml: string,
  brand: BrandProfile
): RenderResult {
  const mode = resolveContentMode(brand);

  switch (mode) {
    case "gutenberg":
      return { content: gutenbergHtml, mode };

    case "classic_html":
      return {
        content: convertGutenbergToClassicHtml(gutenbergHtml),
        mode,
      };

    case "elementor": {
      const result = convertGutenbergToElementor(gutenbergHtml);
      return {
        // The `content` field for Elementor posts is the raw HTML fallback
        // (shown when Elementor is deactivated). We keep classic HTML here
        // so the post remains viewable.
        content: convertGutenbergToClassicHtml(gutenbergHtml),
        mode,
        meta: {
          elementorData: JSON.stringify(result.elementorData),
          elementorEditMode: "builder",
        },
      };
    }

    default: {
      // Unknown mode — fall back to Gutenberg passthrough to stay safe.
      const _exhaustive: never = mode;
      return { content: gutenbergHtml, mode: _exhaustive };
    }
  }
}

/**
 * Format-specific output instructions for the LLM system prompt.
 * These are appended to the existing prompt so Claude knows what markup
 * to emit. For classic_html and elementor, Claude still emits Gutenberg
 * under the hood — we just relax certain constraints.
 */
export function getModeSpecificPromptAddendum(mode: ContentMode): string {
  switch (mode) {
    case "gutenberg":
      return [
        `OUTPUT FORMAT: Gutenberg blocks.`,
        `Use <!-- wp:paragraph -->, <!-- wp:heading -->, <!-- wp:list -->, <!-- wp:buttons --> etc.`,
        `Always wrap each block with its opening AND closing comment markers.`,
      ].join("\n");

    case "classic_html":
      return [
        `OUTPUT FORMAT: Classic HTML (no Gutenberg block comments).`,
        `Still emit the Gutenberg wrappers as you normally would — they will be stripped server-side.`,
        `This client uses the Classic Editor or a non-block theme. Keep markup simple: <p>, <h2>, <h3>, <ul>, <ol>, <blockquote>, <a>, <strong>, <em>.`,
        `Do NOT use inline styles. Do NOT use <div> wrappers unless strictly necessary.`,
      ].join("\n");

    case "elementor":
      return [
        `OUTPUT FORMAT: Gutenberg blocks (will be converted to Elementor widgets server-side).`,
        `Use semantic block types — heading, paragraph, list, button, quote, separator.`,
        `Keep sections clearly separated with wp:separator or wp:heading so the Elementor converter can split them into widgets cleanly.`,
        `Avoid deeply nested wp:group / wp:columns — the Elementor converter handles flat section lists best.`,
      ].join("\n");
  }
}
