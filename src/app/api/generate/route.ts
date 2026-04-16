import { NextRequest, NextResponse } from "next/server";
import { getBrand } from "@/lib/brand-store";
import { generateContent } from "@/lib/claude";
import { generateFromStyleProfile, validateGeneratedContent } from "@/lib/style-profiler";
import { getStyleProfile } from "@/lib/style-profile-store";
import { saveContent } from "@/lib/content-store";
import { ContentBriefing, SavedContent } from "@/lib/types";
import { randomUUID } from "crypto";

export const maxDuration = 300;

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { styleProfileId, ...briefing } = body as ContentBriefing & { styleProfileId?: string };

    if (!briefing.brandId || !briefing.topic) {
      return NextResponse.json(
        { error: "brandId en topic zijn vereist" },
        { status: 400 }
      );
    }

    const brand = await getBrand(briefing.brandId);
    if (!brand) {
      return NextResponse.json({ error: "Brand niet gevonden" }, { status: 404 });
    }

    let content;
    let validationResult = null;

    if (styleProfileId) {
      const profile = await getStyleProfile(briefing.brandId, styleProfileId);
      if (!profile) {
        return NextResponse.json({ error: "Stijlprofiel niet gevonden" }, { status: 404 });
      }
      content = await generateFromStyleProfile(profile, briefing as ContentBriefing, brand);

      // Run post-generation validation
      validationResult = validateGeneratedContent(content, profile, briefing as ContentBriefing);
    } else {
      content = await generateContent(brand, briefing as ContentBriefing);
    }

    const saved: SavedContent = {
      id: randomUUID(),
      brandId: briefing.brandId,
      briefing: briefing as ContentBriefing,
      content,
      createdAt: new Date().toISOString(),
    };
    await saveContent(saved);

    return NextResponse.json({
      ...content,
      _savedId: saved.id,
      _usedStyleProfile: styleProfileId ?? null,
      _validation: validationResult,
    });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : "Onbekende fout";
    console.error("Generate error:", error);
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
