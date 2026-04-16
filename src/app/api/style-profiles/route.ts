import { NextRequest, NextResponse } from "next/server";
import { getBrand } from "@/lib/brand-store";
import { buildStyleProfileData } from "@/lib/style-profiler";
import { saveStyleProfile, getStyleProfiles } from "@/lib/style-profile-store";
import { StyleProfile } from "@/lib/types";
import { randomUUID } from "crypto";

export const maxDuration = 300;

export async function GET(req: NextRequest) {
  const brandId = req.nextUrl.searchParams.get("brandId");
  if (!brandId) {
    return NextResponse.json({ error: "brandId vereist" }, { status: 400 });
  }
  const profiles = await getStyleProfiles(brandId);
  return NextResponse.json(profiles);
}

export async function POST(req: NextRequest) {
  try {
    const { brandId, name, websiteContent } = await req.json();

    if (!brandId || !name || !websiteContent) {
      return NextResponse.json(
        { error: "brandId, name en websiteContent zijn vereist" },
        { status: 400 }
      );
    }

    const brand = await getBrand(brandId);
    if (!brand) {
      return NextResponse.json({ error: "Brand niet gevonden" }, { status: 404 });
    }

    const data = await buildStyleProfileData(websiteContent, brand);

    const profile: StyleProfile = {
      id: randomUUID(),
      brandId,
      name,
      websiteAnalyzed: brand.websiteUrl,
      createdAt: new Date().toISOString(),
      data,
    };

    await saveStyleProfile(profile);

    return NextResponse.json(profile, { status: 201 });
  } catch (error: any) {
    console.error("Style profile build error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
