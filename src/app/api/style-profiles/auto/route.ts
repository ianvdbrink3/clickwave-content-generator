import { NextRequest, NextResponse } from "next/server";
import { getBrand } from "@/lib/brand-store";
import { buildStyleProfileData } from "@/lib/style-profiler";
import { saveStyleProfile } from "@/lib/style-profile-store";
import { crawlSite } from "@/lib/site-crawler";
import { StyleProfile } from "@/lib/types";
import { randomUUID } from "crypto";

export const maxDuration = 300;

/**
 * POST /api/style-profiles/auto — QW-2
 *
 * Server-side style profile creation. The client only sends a brandId;
 * the server crawls the site itself (no need for the client to pre-fetch
 * websiteContent like the old /api/style-profiles POST does).
 *
 * This is what gets called automatically after a new brand is created,
 * so every brand has a default style profile out of the box instead of
 * requiring manual setup before content generation works well.
 */
export async function POST(req: NextRequest) {
  try {
    const { brandId, name } = await req.json();

    if (!brandId) {
      return NextResponse.json({ error: "brandId is vereist" }, { status: 400 });
    }

    const brand = await getBrand(brandId);
    if (!brand) {
      return NextResponse.json({ error: "Brand niet gevonden" }, { status: 404 });
    }

    // Crawl site using the page-type-aware crawler.
    const crawl = await crawlSite(brand.websiteUrl, {
      samplesPerType: 3,
      maxTotalSamples: 12,
    });

    // Build a combined content string for the existing buildStyleProfileData.
    // We prefix each sample with its detected page type so Claude can
    // correlate snippets to types during extraction.
    const contentParts: string[] = [];
    contentParts.push(`HOMEPAGE (${crawl.homepage.url}):\n${crawl.homepage.plainText}`);
    contentParts.push(`\nCSS SAMPLES:\n${crawl.cssContent.slice(0, 8000)}`);
    contentParts.push(`\nNAVIGATION: ${crawl.navigationLinks.join(" | ")}`);
    if (crawl.wpCategories.length > 0) {
      contentParts.push(`\nBLOG CATEGORIES: ${crawl.wpCategories.join(", ")}`);
    }

    for (const [type, samples] of Object.entries(crawl.samplesByType)) {
      if (!samples || samples.length === 0) continue;
      contentParts.push(`\n\n═══ PAGE TYPE: ${type.toUpperCase()} ═══`);
      for (const sample of samples) {
        contentParts.push(`\nURL: ${sample.url}\nTITLE: ${sample.title}\nCONFIDENCE: ${sample.classificationConfidence.toFixed(2)}\n`);
        // Give Claude the first ~2500 chars of plain text per sample
        contentParts.push(sample.plainText.slice(0, 2500));
      }
    }

    const websiteContent = contentParts.join("\n");

    const data = await buildStyleProfileData(websiteContent, brand);

    // Enrich the profile meta with crawl metadata for debuggability
    data.customer_profile_meta = {
      ...data.customer_profile_meta,
      site_url: brand.websiteUrl,
      notes: [
        ...(data.customer_profile_meta.notes ?? []),
        `Auto-generated from crawl: ${crawl.meta.totalUrlsSampled} pages sampled across ${Object.keys(crawl.samplesByType).length} page types`,
        crawl.meta.sitemapUsed ? "Sitemap was discovered and used" : "No sitemap found — fell back to WP REST API / homepage nav",
      ],
    };

    const profile: StyleProfile = {
      id: randomUUID(),
      brandId,
      name: name ?? `Auto — ${new Date().toISOString().slice(0, 10)}`,
      websiteAnalyzed: brand.websiteUrl,
      createdAt: new Date().toISOString(),
      data,
    };

    await saveStyleProfile(profile);

    return NextResponse.json(
      {
        profile,
        crawlMeta: crawl.meta,
      },
      { status: 201 }
    );
  } catch (error: any) {
    console.error("Auto style profile error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
