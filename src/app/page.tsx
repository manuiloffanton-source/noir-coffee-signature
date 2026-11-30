import type { Metadata } from "next";
import { HomeExperience } from "@/components/home/HomeExperience";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { getPublicHomeBundle, getPublicMenuBundle } from "@/lib/db";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "noir. — Specialty Coffee · Искусство быть в моменте",
  description:
    "Кофе с характером. Пространство, где можно замедлиться. Фирменная визитка кофейни NOIR COFFEE.",
};

export default async function HomePage() {
  const [{ home, homePromotion, settings }, { products }] = await Promise.all([
    getPublicHomeBundle(),
    getPublicMenuBundle(),
  ]);

  return (
    <>
      <SiteHeader brandName={settings.brandName} />
      <HomeExperience
        content={home}
        homePromotion={homePromotion}
        products={products}
        settings={settings}
      />
      <SiteFooter settings={settings} />
    </>
  );
}
