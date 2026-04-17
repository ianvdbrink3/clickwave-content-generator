/**
 * Gutenberg → Classic HTML converter
 *
 * Strips all <!-- wp:* --> block comments and rewrites a handful of
 * Gutenberg-specific wrappers into plain HTML. The output is suitable for:
 *   - WordPress sites using the Classic Editor plugin
 *   - Themes that don't support blocks
 *   - Export to other CMS platforms
 */

/** Remove wp:* block comments but preserve the HTML inside them. */
function stripBlockComments(html: string): string {
  return html.replace(/<!--\s*\/?\s*wp:[^>]*-->/g, "");
}

/**
 * Gutenberg buttons are nested <div>s. We convert to a simple link with
 * a predictable "button" class so classic themes can style them easily.
 *
 * Input:
 *   <div class="wp-block-buttons">
 *     <div class="wp-block-button">
 *       <a class="wp-block-button__link" href="...">Label</a>
 *     </div>
 *   </div>
 *
 * Output:
 *   <p class="cw-buttons"><a class="button" href="...">Label</a></p>
 */
function normalizeButtons(html: string): string {
  // Match the whole nested buttons structure and extract the inner anchors.
  return html.replace(
    /<div class="wp-block-buttons[^"]*">([\s\S]*?)<\/div>\s*<\/div>/g,
    (_match, inner) => {
      // Collect all <a> tags inside the buttons wrapper
      const anchors: string[] = [];
      inner.replace(/<a[^>]*href="([^"]*)"[^>]*>([^<]*)<\/a>/g, (_m: string, href: string, text: string) => {
        anchors.push(`<a class="button" href="${href}">${text}</a>`);
        return "";
      });
      return anchors.length > 0 ? `<p class="cw-buttons">${anchors.join(" ")}</p>` : "";
    }
  );
}

/** Strip other wp-block-* class prefixes where they add no value in classic HTML. */
function stripWpBlockClasses(html: string): string {
  return html
    // wp-block-quote has no styling role in classic themes; use bare <blockquote>
    .replace(/<blockquote class="wp-block-quote"[^>]*>/g, "<blockquote>")
    // wp-block-separator → just <hr>
    .replace(/<hr class="wp-block-separator[^"]*"[^>]*\/?>/g, "<hr>")
    // wp-block-table → <table> (strip the <figure> wrapper)
    .replace(/<figure class="wp-block-table"[^>]*>/g, "")
    .replace(/<\/figure>/g, "")
    // Remove any remaining "wp-block-*" class attributes (keep other classes if any)
    .replace(/class="([^"]*)"/g, (match, classList) => {
      const filtered = classList
        .split(/\s+/)
        .filter((c: string) => !c.startsWith("wp-block-") && !c.startsWith("has-"))
        .join(" ")
        .trim();
      return filtered ? `class="${filtered}"` : "";
    });
}

/** Collapse excess whitespace left behind after stripping. */
function collapseWhitespace(html: string): string {
  return html
    .replace(/\n{3,}/g, "\n\n")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n[ \t]+/g, "\n")
    .trim();
}

export function convertGutenbergToClassicHtml(gutenbergHtml: string): string {
  let out = gutenbergHtml;
  out = normalizeButtons(out); // before stripping comments, so we can still match
  out = stripBlockComments(out);
  out = stripWpBlockClasses(out);
  out = collapseWhitespace(out);
  return out;
}
