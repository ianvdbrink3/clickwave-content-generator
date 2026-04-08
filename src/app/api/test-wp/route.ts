import { NextRequest, NextResponse } from "next/server";
import { getBrand } from "@/lib/brand-store";
import { testConnection } from "@/lib/wordpress";
import { BrandProfile, createEmptyBrand } from "@/lib/types";

export async function POST(req: NextRequest) {
  try {
    const { brandId, wpCredentials } = await req.json();

    let brand: BrandProfile | null = null;

    if (wpCredentials) {
      // Inline test voor nieuwe brands (nog niet opgeslagen)
      brand = createEmptyBrand("__test__", "__test__", wpCredentials.apiUrl);
      brand.wp.apiUrl = wpCredentials.apiUrl;
      brand.wp.username = wpCredentials.username;
      brand.wp.applicationPassword = wpCredentials.applicationPassword;
    } else {
      brand = await getBrand(brandId);
    }

    if (!brand) {
      return NextResponse.json({ error: "Brand niet gevonden" }, { status: 404 });
    }

    const result = await testConnection(brand);
    return NextResponse.json(result);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
