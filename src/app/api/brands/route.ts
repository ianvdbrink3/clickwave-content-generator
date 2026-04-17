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
    const { name, websiteUrl, autoProfile } = body;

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

    // ─── QW-2: Auto-trigger style profile build ─────────────────────────
    // Fire-and-forget — the brand is saved; if the profile build fails, the
    // user can still use the app. They'll see "no style profile" in the UI
    // and can trigger one manually from the style-profiles page.
    //
    // We use `autoProfile !== false` so existing callers (the brand create
    // form) get auto-profiling by default, but tests/imports can opt out by
    // passing `autoProfile: false`.
    if (autoProfile !== false) {
      const origin = req.headers.get("origin") ?? req.nextUrl.origin;
      // Use void to explicitly not await — the fetch returns immediately
      // after the request is dispatched.
      void fetch(`${origin}/api/style-profiles/auto`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          // Forward the auth cookie so the downstream route sees the same
          // session as the user who triggered this.
          Cookie: req.headers.get("cookie") ?? "",
        },
        body: JSON.stringify({ brandId: id, name: `Auto — ${brand.name}` }),
      }).catch((err) => {
        console.error(`[brands/POST] auto-profile trigger failed for ${id}:`, err);
      });
    }

    return NextResponse.json(brand, { status: 201 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
