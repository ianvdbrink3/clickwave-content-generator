import { NextRequest, NextResponse } from "next/server";
import { getAllBrands, saveBrand, brandExists } from "@/lib/brand-store";
import { BrandProfile, createEmptyBrand, slugify } from "@/lib/types";

export async function GET() {
  try {
    const brands = await getAllBrands();
    return NextResponse.json(brands);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { name, websiteUrl } = body;

    if (!name || !websiteUrl) {
      return NextResponse.json(
        { error: "name en websiteUrl zijn vereist" },
        { status: 400 }
      );
    }

    const id = slugify(name);
    if (await brandExists(id)) {
      return NextResponse.json(
        { error: `Brand met id "${id}" bestaat al` },
        { status: 409 }
      );
    }

    const brand: BrandProfile = {
      ...createEmptyBrand(id, name, websiteUrl),
      ...body,
      id,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    await saveBrand(brand);
    return NextResponse.json(brand, { status: 201 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
