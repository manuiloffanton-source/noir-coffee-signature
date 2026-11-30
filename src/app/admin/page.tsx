import { redirect } from "next/navigation";
import { getCurrentAdminSession } from "@/lib/auth/session";
import { getActiveDbDriverName } from "@/lib/db";
import { sqliteRepo } from "@/lib/db/sqliteAdapter";
import { isPromotionCurrentlyActive } from "@/lib/promotions";
import { AdminDashboardShell } from "@/components/admin/AdminDashboardShell";
import type { AdminDashboardBootstrap } from "@/components/admin/types";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const session = await getCurrentAdminSession();
  if (!session) {
    redirect("/admin/login");
  }

  const categories = sqliteRepo.listCategories(true);
  const products = sqliteRepo.listProducts(true);
  const promotions = sqliteRepo.listPromotions();
  const media = sqliteRepo.listMediaAssets().map((m) => ({
    ...m,
    usageCount: sqliteRepo.findMediaUsageCount(m.url),
  }));
  const settings = sqliteRepo.getSettings();
  const auditLogs = sqliteRepo.listAuditLogs(25);
  const nowMs = Date.now();

  const counts = new Map<string, number>();
  for (const p of products) {
    if (!p.isArchived) {
      counts.set(p.categoryId, (counts.get(p.categoryId) ?? 0) + 1);
    }
  }

  const bootstrap: AdminDashboardBootstrap = {
    dbDriver: getActiveDbDriverName(),
    adminUser: session,
    stats: {
      totalProducts: products.filter((p) => !p.isArchived).length,
      availableProducts: products.filter((p) => !p.isArchived && p.isAvailable).length,
      archivedProducts: products.filter((p) => p.isArchived).length,
      categoriesCount: categories.length,
      visibleCategoriesCount: categories.filter((c) => c.isVisible).length,
      activePromotionsCount: promotions.filter((pr) =>
        isPromotionCurrentlyActive(pr, nowMs)
      ).length,
      mediaCount: media.length,
      isDemoContacts: settings.isDemoContacts,
    },
    auditLogs,
    categories: categories.map((c) => ({
      ...c,
      productsCount: counts.get(c.id) ?? 0,
    })),
    products,
    promotions,
    media,
    content: {
      home: sqliteRepo.getPageContent("home"),
      about: sqliteRepo.getPageContent("about"),
      contacts: sqliteRepo.getPageContent("contacts"),
    },
    settings,
  };

  return <AdminDashboardShell initialData={bootstrap} />;
}
