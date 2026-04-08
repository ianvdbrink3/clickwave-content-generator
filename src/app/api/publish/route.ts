import { NextRequest, NextResponse } from "next/server";
import { getBrand } from "@/lib/brand-store";
import { publishToWordPress } from "@/lib/wordpress";

export async function POST(req: NextRequest) {
  try {
    const { brandId, content, type } = await req.json();

    if (!brandId || !content) {
      return NextResponse.json(
        { error: "brandId en content zijn vereist" },
        { status: 400 }
      );
    }

    const brand = await getBrand(brandId);
    if (!brand) {
      return NextResponse.json({ error: "Brand niet gevonden" }, { status: 404 });
    }

    const result = await publishToWordPress(brand, content, type || "post");
    return NextResponse.json(result);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
