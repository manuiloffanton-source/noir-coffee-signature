import { NextResponse } from "next/server";
import { getPublicMenuBundle } from "@/lib/db";

export const runtime = "nodejs";

export async function GET() {
  const bundle = await getPublicMenuBundle();
  return NextResponse.json(bundle);
}
