import { NextRequest, NextResponse } from "next/server";
import { getBrand } from "@/lib/brand-store";
import { getCategories } from "@/lib/wordpress";

export async function POST(req: NextRequest) {
  try {
    const { brandId } = await req.json();
    const brand = await getBrand(brandId);
    if (!brand) {
      return NextResponse.json({ error: "Brand niet gevonden" }, { status: 404 });
    }
    const categories = await getCategories(brand);
    return NextResponse.json(categories);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
