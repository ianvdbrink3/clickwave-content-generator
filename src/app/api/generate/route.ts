import { NextRequest, NextResponse } from "next/server";
import { getBrand } from "@/lib/brand-store";
import { generateContent } from "@/lib/claude";
import { saveContent } from "@/lib/content-store";
import { ContentBriefing, SavedContent } from "@/lib/types";
import { randomUUID } from "crypto";

export const maxDuration = 300;

export async function POST(req: NextRequest) {
  try {
    const briefing: ContentBriefing = await req.json();

    if (!briefing.brandId || !briefing.topic) {
      return NextResponse.json(
        { error: "brandId en topic zijn vereist" },
        { status: 400 }
      );
    }

    const brand = await getBrand(briefing.brandId);
    if (!brand) {
      return NextResponse.json(
        { error: "Brand niet gevonden" },
        { status: 404 }
      );
    }

    const content = await generateContent(brand, briefing);

    const saved: SavedContent = {
      id: randomUUID(),
      brandId: briefing.brandId,
      briefing,
      content,
      createdAt: new Date().toISOString(),
    };
    await saveContent(saved);

    return NextResponse.json({ ...content, _savedId: saved.id });
  } catch (error: any) {
    console.error("Generate error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
