import { NextRequest, NextResponse } from "next/server";
import { deleteStyleProfile } from "@/lib/style-profile-store";

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const brandId = req.nextUrl.searchParams.get("brandId");
  if (!brandId) {
    return NextResponse.json({ error: "brandId vereist" }, { status: 400 });
  }
  await deleteStyleProfile(brandId, id);
  return NextResponse.json({ ok: true });
}
