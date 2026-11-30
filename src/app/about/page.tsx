import type { Metadata } from "next";
import { AboutEditorialClient } from "@/components/about/AboutEditorialClient";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { getPublicAboutBundle } from "@/lib/db";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "О нас — Больше, чем кофе",
  description:
    "Философия NOIR COFFEE, ручная экстракция, натуральные материалы и галерея интерьера.",
};

export default async function AboutPage() {
  const { about, settings } = await getPublicAboutBundle();

  return (
    <>
      <SiteHeader brandName={settings.brandName} />
      <AboutEditorialClient content={about} />
      <SiteFooter settings={settings} />
    </>
  );
}
