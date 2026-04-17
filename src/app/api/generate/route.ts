import { NextRequest, NextResponse } from "next/server";
import { getBrand } from "@/lib/brand-store";
import { generateContent } from "@/lib/claude";
import {
  generateFromStyleProfile,
  generateFromStyleProfileWithRetry,
  validateGeneratedContent,
} from "@/lib/style-profiler";
import { getStyleProfile, getStyleProfiles } from "@/lib/style-profile-store";
import { saveContent } from "@/lib/content-store";
import { ContentBriefing, SavedContent } from "@/lib/types";
import { randomUUID } from "crypto";

export const maxDuration = 300;

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { styleProfileId, useRetry, maxAttempts, ...briefing } = body as ContentBriefing & {
      styleProfileId?: string;
      /** Whether to use HIR-2 validation retry-loop. Default: true when a profile is provided. */
      useRetry?: boolean;
      /** Max retry attempts (default 2). */
      maxAttempts?: number;
    };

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
    let attempts = 1;
    let attemptHistory: any[] | undefined;
    let resolvedProfileId: string | null = null;

    // ─── Auto-resolve style profile ─────────────────────────────────────
    // QW-2: If no styleProfileId was provided but one exists for this brand,
    // use the most recent one automatically. This makes the "rich" generation
    // path the default instead of the fallback.
    let effectiveProfileId = styleProfileId;
    if (!effectiveProfileId) {
      const profiles = await getStyleProfiles(briefing.brandId);
      if (profiles.length > 0) {
        // Profiles come back sorted by recency (rev=true on zrange)
        effectiveProfileId = profiles[0].id;
      }
    }

    if (effectiveProfileId) {
      const profile = await getStyleProfile(briefing.brandId, effectiveProfileId);
      if (!profile) {
        return NextResponse.json({ error: "Stijlprofiel niet gevonden" }, { status: 404 });
      }

      // HIR-2: Use retry-loop by default when a profile is available.
      // Caller can opt-out with `useRetry: false`.
      const shouldRetry = useRetry !== false;

      if (shouldRetry) {
        const result = await generateFromStyleProfileWithRetry(
          profile,
          briefing as ContentBriefing,
          brand,
          { maxAttempts: maxAttempts ?? 2 }
        );
        content = result.content;
        validationResult = result.validation;
        attempts = result.attempts;
        attemptHistory = result.attemptHistory;
      } else {
        content = await generateFromStyleProfile(profile, briefing as ContentBriefing, brand);
        validationResult = validateGeneratedContent(content, profile, briefing as ContentBriefing);
      }
      resolvedProfileId = effectiveProfileId;
    } else {
      // Legacy fallback — brand has no profile at all. Should become rare
      // after QW-2 since all new brands auto-create a profile.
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
      _usedStyleProfile: resolvedProfileId,
      _validation: validationResult,
      _attempts: attempts,
      _attemptHistory: attemptHistory,
    });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : "Onbekende fout";
    console.error("Generate error:", error);
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
