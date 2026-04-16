import { NextRequest, NextResponse } from "next/server";
import { getContentHistory } from "@/lib/content-store";

export async function GET(req: NextRequest) {
  const brandId = req.nextUrl.searchParams.get("brandId");
  if (!brandId)
    return NextResponse.json({ error: "brandId vereist" }, { status: 400 });
  const history = await getContentHistory(brandId);
  return NextResponse.json(history);
}
