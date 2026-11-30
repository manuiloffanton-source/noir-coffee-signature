import { NextResponse } from "next/server";
import { getPublicProductBySlug } from "@/lib/db";

export const runtime = "nodejs";

export async function GET(
  _req: Request,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const product = await getPublicProductBySlug(slug);
  if (!product) {
    return NextResponse.json({ error: "Продукт не найден." }, { status: 404 });
  }
  return NextResponse.json({ product });
}
