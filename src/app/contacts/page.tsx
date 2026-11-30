import type { Metadata } from "next";
import { ContactsClient } from "@/components/contacts/ContactsClient";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { getPublicContactsBundle } from "@/lib/db";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Контакты — Твой момент начинается здесь",
  description:
    "Адрес, режим работы, телефон и маршрут до спешелти-кофейни NOIR COFFEE.",
};

export default async function ContactsPage() {
  const { contacts, settings } = await getPublicContactsBundle();

  return (
    <>
      <SiteHeader brandName={settings.brandName} />
      <ContactsClient content={contacts} settings={settings} />
      <SiteFooter settings={settings} />
    </>
  );
}
