/**
 * Gutenberg → Elementor widget JSON converter
 *
 * This is the v1 Elementor renderer. It produces an Elementor document
 * structure that covers the basic widgets: heading, text-editor, button,
 * spacer, divider.
 *
 * Limitations of this renderer (fixed by the Clickwave Bridge plugin, Fase 2):
 *   - No access to Elementor's element_id generation → we use random IDs
 *   - Cannot read the target site's registered widgets → we stick to core widgets
 *   - No access to the site's global style presets → no color/typography refs
 *   - Limited block coverage: wp:group and wp:columns are flattened, not converted
 *
 * Despite limitations, this produces content that opens cleanly in the
 * Elementor editor and can be further customised there manually.
 */

import { randomUUID } from "crypto";

// ─── Elementor types ─────────────────────────────────────────────────────
// These mirror Elementor's document schema. See:
// https://developers.elementor.com/docs/elementor-data-structure/

export interface ElementorElement {
  id: string;
  elType: "section" | "column" | "widget";
  settings: Record<string, any>;
  elements: ElementorElement[];
  widgetType?: string;
}

export interface ElementorDocument {
  elementorData: ElementorElement[];
}

// ─── Helpers ─────────────────────────────────────────────────────────────

function newId(): string {
  // Elementor IDs are typically 7-char hex. We use first 7 of a UUID.
  return randomUUID().replace(/-/g, "").slice(0, 7);
}

function widget(widgetType: string, settings: Record<string, any>): ElementorElement {
  return {
    id: newId(),
    elType: "widget",
    settings,
    elements: [],
    widgetType,
  };
}

function section(elements: ElementorElement[]): ElementorElement {
  return {
    id: newId(),
    elType: "section",
    settings: { structure: "100" }, // single-column section
    elements: [
      {
        id: newId(),
        elType: "column",
        settings: { _column_size: 100, _inline_size: null },
        elements,
      },
    ],
  };
}

// ─── Widget builders ─────────────────────────────────────────────────────

function makeHeadingWidget(text: string, level: "h1" | "h2" | "h3" | "h4" | "h5" | "h6"): ElementorElement {
  return widget("heading", {
    title: text,
    size: "default",
    header_size: level,
  });
}

function makeTextEditorWidget(html: string): ElementorElement {
  return widget("text-editor", {
    editor: html,
  });
}

function makeButtonWidget(text: string, href: string): ElementorElement {
  return widget("button", {
    text,
    link: { url: href, is_external: "", nofollow: "" },
    align: "left",
    size: "md",
  });
}

function makeDividerWidget(): ElementorElement {
  return widget("divider", {
    style: "solid",
    weight: { unit: "px", size: 1 },
  });
}

// ─── Parser ──────────────────────────────────────────────────────────────
//
// We use a simple block-by-block scan rather than a full HTML parser because
// Gutenberg content is already structured by <!-- wp:* --> comments: we can
// split on those and handle each block independently.

interface ParsedBlock {
  type: string;
  attrs: Record<string, any>;
  innerHtml: string;
}

function parseGutenbergBlocks(html: string): ParsedBlock[] {
  const blocks: ParsedBlock[] = [];
  // Match <!-- wp:TYPE ATTRS --> ... <!-- /wp:TYPE -->
  // ATTRS is optional JSON like {"level":2}
  const regex = /<!--\s*wp:([\w\-\/]+)(\s+(\{[^}]*\}))?\s*-->([\s\S]*?)<!--\s*\/wp:\1\s*-->/g;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(html)) !== null) {
    const [, type, , attrsJson, inner] = match;
    let attrs: Record<string, any> = {};
    if (attrsJson) {
      try { attrs = JSON.parse(attrsJson); } catch { /* ignore bad JSON */ }
    }
    blocks.push({ type, attrs, innerHtml: inner.trim() });
  }
  // Fallback: if there are no wp:* comments at all, treat whole HTML as one paragraph
  if (blocks.length === 0 && html.trim()) {
    blocks.push({ type: "paragraph", attrs: {}, innerHtml: html.trim() });
  }
  return blocks;
}

// ─── Block → widget mapping ──────────────────────────────────────────────

function blockToWidgets(block: ParsedBlock): ElementorElement[] {
  switch (block.type) {
    case "heading": {
      const level = `h${block.attrs.level ?? 2}` as "h2" | "h3" | "h4";
      const text = block.innerHtml.replace(/<[^>]+>/g, "").trim();
      return [makeHeadingWidget(text, level)];
    }
    case "paragraph": {
      return [makeTextEditorWidget(block.innerHtml)];
    }
    case "list": {
      // Keep list HTML as-is inside a text-editor widget
      return [makeTextEditorWidget(block.innerHtml)];
    }
    case "quote": {
      return [makeTextEditorWidget(`<blockquote>${block.innerHtml}</blockquote>`)];
    }
    case "separator": {
      return [makeDividerWidget()];
    }
    case "buttons": {
      // Extract <a> tags from inner HTML — may contain multiple button blocks
      const buttons: ElementorElement[] = [];
      const anchorRegex = /<a[^>]*href="([^"]*)"[^>]*>([^<]*)<\/a>/g;
      let m: RegExpExecArray | null;
      while ((m = anchorRegex.exec(block.innerHtml)) !== null) {
        buttons.push(makeButtonWidget(m[2], m[1]));
      }
      return buttons.length > 0 ? buttons : [makeTextEditorWidget(block.innerHtml)];
    }
    case "html": {
      // Raw HTML block (e.g. JSON-LD schema). Keep as text-editor so Elementor preserves it.
      return [makeTextEditorWidget(block.innerHtml)];
    }
    case "group":
    case "columns": {
      // v1: flatten groups/columns into their constituent blocks
      const innerBlocks = parseGutenbergBlocks(block.innerHtml);
      return innerBlocks.flatMap(blockToWidgets);
    }
    default: {
      // Unknown block — fall back to text-editor so content isn't lost
      return [makeTextEditorWidget(block.innerHtml)];
    }
  }
}

// ─── Public API ──────────────────────────────────────────────────────────

export function convertGutenbergToElementor(gutenbergHtml: string): ElementorDocument {
  const blocks = parseGutenbergBlocks(gutenbergHtml);
  const widgets = blocks.flatMap(blockToWidgets);

  // Group consecutive widgets into sections. v1 strategy: new section every
  // heading (h2 or h3), so each major content block becomes its own section.
  // This matches how humans typically build Elementor pages.
  const sections: ElementorElement[] = [];
  let currentSectionWidgets: ElementorElement[] = [];

  const flushSection = () => {
    if (currentSectionWidgets.length > 0) {
      sections.push(section(currentSectionWidgets));
      currentSectionWidgets = [];
    }
  };

  for (const w of widgets) {
    const isHeading = w.widgetType === "heading";
    const headerSize = w.settings.header_size;
    const isSectionStart = isHeading && (headerSize === "h2" || headerSize === "h3");

    if (isSectionStart && currentSectionWidgets.length > 0) {
      flushSection();
    }
    currentSectionWidgets.push(w);
  }
  flushSection();

  return { elementorData: sections };
}
