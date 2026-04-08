import { NextRequest, NextResponse } from "next/server";
import { getBrand } from "@/lib/brand-store";
import { generateContent } from "@/lib/claude";
import { ContentBriefing } from "@/lib/types";

export const maxDuration = 60;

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
    return NextResponse.json(content);
  } catch (error: any) {
    console.error("Generate error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
