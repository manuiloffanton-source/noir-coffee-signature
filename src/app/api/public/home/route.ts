import { NextResponse } from "next/server";
import { getPublicHomeBundle, getPublicMenuBundle } from "@/lib/db";

export const runtime = "nodejs";

export async function GET() {
  const [home, menu] = await Promise.all([
    getPublicHomeBundle(),
    getPublicMenuBundle(),
  ]);
  return NextResponse.json({
    home: home.home,
    homePromotion: home.homePromotion,
    categories: menu.categories,
    productsCount: menu.products.length,
    settings: menu.settings,
  });
}
