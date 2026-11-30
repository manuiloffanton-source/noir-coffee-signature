import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth/guard";
import { getActiveDbDriverName } from "@/lib/db";
import { sqliteRepo } from "@/lib/db/sqliteAdapter";
import { isPromotionCurrentlyActive } from "@/lib/promotions";

export const runtime = "nodejs";

export async function GET() {
  const guard = await requireAdmin();
  if (!guard.ok) return guard.response;

  const categories = sqliteRepo.listCategories(true);
  const products = sqliteRepo.listProducts(true);
  const promotions = sqliteRepo.listPromotions();
  const media = sqliteRepo.listMediaAssets();
  const settings = sqliteRepo.getSettings();
  const auditLogs = sqliteRepo.listAuditLogs(25);
  const nowMs = Date.now();

  return NextResponse.json({
    dbDriver: getActiveDbDriverName(),
    stats: {
      totalProducts: products.filter((p) => !p.isArchived).length,
      availableProducts: products.filter((p) => !p.isArchived && p.isAvailable).length,
      archivedProducts: products.filter((p) => p.isArchived).length,
      categoriesCount: categories.length,
      visibleCategoriesCount: categories.filter((c) => c.isVisible).length,
      activePromotionsCount: promotions.filter((pr) => isPromotionCurrentlyActive(pr, nowMs)).length,
      mediaCount: media.length,
      isDemoContacts: settings.isDemoContacts,
    },
    auditLogs,
    adminUser: guard.session,
  });
}
