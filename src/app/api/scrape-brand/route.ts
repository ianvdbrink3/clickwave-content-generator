import { NextRequest, NextResponse } from "next/server";
import { scrapeBrandFromUrl } from "@/lib/brand-scraper";

export const maxDuration = 60;

export async function POST(req: NextRequest) {
  try {
    const { url } = await req.json();
    if (!url) {
      return NextResponse.json({ error: "url is vereist" }, { status: 400 });
    }

    const result = await scrapeBrandFromUrl(url);
    return NextResponse.json(result);
  } catch (error: any) {
    console.error("Scrape error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
