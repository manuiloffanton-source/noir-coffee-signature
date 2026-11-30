import type { Metadata } from "next";
import { Suspense } from "react";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { MenuCatalogClient } from "@/components/menu/MenuCatalogClient";
import { getPublicMenuBundle } from "@/lib/db";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Меню — Найди свой вкус",
  description:
    "Интерактивная карта напитков, авторского кофе, чая, лимонадов, завтраков и выпечки NOIR COFFEE.",
};

export default async function MenuPage() {
  const { categories, products, promotions, settings } = await getPublicMenuBundle();

  return (
    <>
      <SiteHeader brandName={settings.brandName} />
      <Suspense fallback={<div className="min-h-svh bg-ivory" />}>
        <MenuCatalogClient
          categories={categories}
          products={products}
          promotions={promotions}
        />
      </Suspense>
      <SiteFooter settings={settings} />
    </>
  );
}
