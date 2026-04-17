"use client";

import { useMemo } from "react";
import type { GeneratedContent, StyleProfile, BrandProfile } from "@/lib/types";
import { buildPreviewDocument } from "@/lib/preview-css";

interface Props {
  content: GeneratedContent;
  brand: BrandProfile;
  activeProfile?: StyleProfile | null;
  /** Explicit height. Default 800px. */
  height?: number | string;
}

/**
 * ContentPreview — QW-3
 *
 * Renders the generated content inside a sandboxed iframe with CSS derived
 * from the brand's VisualStyleProfile. Previously this rendered inline via
 * dangerouslySetInnerHTML, which meant:
 *   - Tailwind base reset leaked into the preview
 *   - Dashboard CSS variables (--gold, --text, etc.) could be referenced
 *     from content, which is fragile
 *   - No isolation from the surrounding page's stylesheets
 *
 * The iframe approach isolates preview styling completely and lets us later
 * load custom fonts via <link> in the iframe head.
 */
export default function ContentPreview({ content, brand, activeProfile, height = 800 }: Props) {
  const visual = activeProfile?.data?.visual_style_profile;
  const fallbackAccent = brand.style.primaryColor;

  const srcDoc = useMemo(() => {
    return buildPreviewDocument({
      contentHtml: content.content,
      title: content.title,
      authorName: brand.name,
      categoryLabel: content.suggestedCategories?.[0],
      readingTimeMinutes: content.estimatedReadingTime,
      shortDescription: content.shortDescription,
      tags: content.suggestedTags,
      visual,
      fallbackAccent,
      chromeUrl: `${brand.websiteUrl.replace(/\/$/, "")}/${content.slug}`,
      locale: brand.language === "en" ? "en-US" : brand.language === "de" ? "de-DE" : brand.language === "fr" ? "fr-FR" : "nl-NL",
    });
  }, [content, brand, visual, fallbackAccent]);

  return (
    <iframe
      title="Content preview"
      srcDoc={srcDoc}
      // sandbox=allow-same-origin is intentionally OMITTED — we want full
      // isolation. allow-scripts is also omitted because the generated
      // content should not execute JS in the preview.
      sandbox=""
      style={{
        width: "100%",
        height: typeof height === "number" ? `${height}px` : height,
        border: "none",
        display: "block",
        background: visual?.colors.page_background || "#ffffff",
      }}
    />
  );
}
