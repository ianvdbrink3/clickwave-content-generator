import { NextRequest, NextResponse } from "next/server";
import { deleteContent } from "@/lib/content-store";

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const brandId = req.nextUrl.searchParams.get("brandId");
  if (!brandId)
    return NextResponse.json({ error: "brandId vereist" }, { status: 400 });
  await deleteContent(brandId, id);
  return NextResponse.json({ ok: true });
}
