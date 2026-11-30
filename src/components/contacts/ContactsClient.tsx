"use client";

import { ArrowUpRight, Check, Clock, Copy, MapPin, Phone } from "lucide-react";
import { m, useReducedMotion } from "motion/react";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { withBasePath } from "@/lib/assets";
import type { ContactsPageContent, SiteSettingsRecord } from "@/lib/db/types";
import {
  getStaticPublicContacts,
  IS_STATIC_EXPORT,
  STATIC_CMS_EVENT,
} from "@/lib/staticCmsStore";

interface ContactsClientProps {
  content: ContactsPageContent;
  settings: SiteSettingsRecord;
}

function computeVenueOpenStatus(timezone: string, hoursStr: string): {
  isOpen: boolean;
  label: string;
} {
  try {
    const match = hoursStr.match(/(\d{1,2}):(\d{2})\s*[–-]\s*(\d{1,2}):(\d{2})/);
    const openMins = match ? Number(match[1]) * 60 + Number(match[2]) : 8 * 60;
    const closeMins = match ? Number(match[3]) * 60 + Number(match[4]) : 22 * 60;

    const parts = new Intl.DateTimeFormat("en-GB", {
      timeZone: timezone || "Europe/Moscow",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    }).formatToParts(new Date());
    const hh = Number(parts.find((p) => p.type === "hour")?.value ?? 12);
    const mm = Number(parts.find((p) => p.type === "minute")?.value ?? 0);
    const nowMins = hh * 60 + mm;

    const open = nowMins >= openMins && nowMins < closeMins;
    if (open) {
      const closeLabel = match ? `${match[3]}:${match[4]}` : "22:00";
      return { isOpen: true, label: `Открыто сейчас · до ${closeLabel}` };
    }
    const openLabel = match ? `${match[1]}:${match[2]}` : "08:00";
    return { isOpen: false, label: `Закрыто · откроется в ${openLabel}` };
  } catch {
    return { isOpen: true, label: hoursStr };
  }
}

export function ContactsClient({
  content: initialContent,
  settings: initialSettings,
}: ContactsClientProps) {
  const [content, setContent] = useState(initialContent);
  const [settings, setSettings] = useState(initialSettings);
  const [copiedField, setCopiedField] = useState<"address" | "phone" | null>(null);
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    if (!IS_STATIC_EXPORT) return;
    const sync = () => {
      const next = getStaticPublicContacts();
      setContent(next.contacts);
      setSettings(next.settings);
    };
    sync();
    window.addEventListener(STATIC_CMS_EVENT, sync);
    return () => window.removeEventListener(STATIC_CMS_EVENT, sync);
  }, []);

  const openStatus = useMemo(
    () => computeVenueOpenStatus(settings.timezone, settings.hours),
    [settings.timezone, settings.hours]
  );

  const telHref = `tel:${settings.phone.replace(/[^+\d]/g, "")}`;

  async function handleCopy(field: "address" | "phone", value: string) {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedField(field);
      setTimeout(() => {
        setCopiedField((curr) => (curr === field ? null : curr));
      }, 2200);
    } catch {
      // Игнорируем отказ clipboard в старых браузерах
    }
  }

  return (
    <main className="min-h-svh bg-ivory pt-[calc(56px+env(safe-area-inset-top,0px))] pb-24 text-noir lg:pt-[76px]">
      <div className="mx-auto max-w-[1440px] px-5 pt-10 sm:px-8 md:px-12 lg:px-14 lg:pt-16 xl:px-20">
        {/* Заголовок */}
        <div className="border-b border-espresso/12 pb-10">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span className="h-1.5 w-1.5 rounded-full bg-mocha" aria-hidden="true" />
              <span className="h-px w-6 bg-mocha/65" aria-hidden="true" />
              <span className="text-[10.5px] font-medium uppercase tracking-[0.26em] text-mocha-ink">
                {content.eyebrow}
              </span>
            </div>

            <div className="inline-flex items-center gap-2 border border-espresso/16 bg-white/75 px-3.5 py-1.5 text-[11px] font-medium uppercase tracking-[0.14em] text-noir">
              <span
                className={`h-2 w-2 rounded-full ${
                  openStatus.isOpen ? "bg-[#3F6B4B]" : "bg-[#8E4A3B]"
                }`}
              />
              <span>{openStatus.label}</span>
            </div>
          </div>

          <h1 className="font-serif text-[clamp(2.5rem,7.5vw,5rem)] font-normal leading-[0.98] tracking-[-0.025em] text-noir">
            <span className="block">{content.titleLine1}</span>
            <span className="block italic text-espresso">{content.titleLine2}</span>
          </h1>

          <p className="mt-5 max-w-[44ch] text-[15.5px] leading-[1.65] text-espresso/85">
            {content.lead}
          </p>

          {settings.isDemoContacts && (
            <div
              role="note"
              className="mt-6 max-w-[68ch] border border-mocha/35 bg-sand/45 px-4 py-3 text-[13px] leading-[1.55] text-espresso"
            >
              <strong className="font-medium uppercase tracking-[0.14em] text-mocha-ink">
                Демо-контакты:{" "}
              </strong>
              <span>{content.demoNotice}</span>
            </div>
          )}
        </div>

        <div className="mt-10 grid grid-cols-1 gap-10 lg:mt-14 lg:grid-cols-[0.95fr_1.05fr] lg:items-start lg:gap-14">
          <div className="space-y-7">
            <div className="border-b border-espresso/12 pb-6">
              <div className="flex items-center gap-2 text-[10.5px] font-medium uppercase tracking-[0.22em] text-mocha-ink">
                <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Адрес</span>
              </div>
              <p className="mt-2 font-serif text-[26px] leading-snug text-noir">
                {settings.address}
              </p>
              <div className="mt-4 flex flex-wrap gap-2.5">
                {settings.routeUrl && (
                  <a
                    href={settings.routeUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[44px] items-center gap-2 border border-espresso/25 px-5 text-[11px] font-medium uppercase tracking-[0.18em] text-noir transition-colors hover:border-noir hover:bg-sand/35"
                  >
                    <span>Построить маршрут</span>
                    <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                )}
                <button
                  type="button"
                  onClick={() => handleCopy("address", settings.address)}
                  className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 border border-espresso/18 bg-white/70 px-4 text-[11px] font-medium uppercase tracking-[0.16em] text-espresso transition-colors hover:border-noir hover:text-noir"
                >
                  {copiedField === "address" ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-[#3F6B4B]" />
                      <span>Скопировано</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      <span>Скопировать адрес</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            <div className="border-b border-espresso/12 pb-6">
              <div className="flex items-center gap-2 text-[10.5px] font-medium uppercase tracking-[0.22em] text-mocha-ink">
                <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Режим работы</span>
              </div>
              <p className="mt-2 text-[17px] font-medium text-noir">
                {settings.hours}
              </p>
              <p className="mt-1 text-[12.5px] text-espresso/65">
                Часовой пояс: {settings.timezone}
              </p>
            </div>

            <div className="border-b border-espresso/12 pb-6">
              <div className="flex items-center gap-2 text-[10.5px] font-medium uppercase tracking-[0.22em] text-mocha-ink">
                <Phone className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Связь и соцсети</span>
              </div>
              <div className="mt-2.5 flex flex-wrap items-center gap-3">
                <a
                  href={telHref}
                  className="font-serif text-[24px] text-noir transition-opacity hover:opacity-70"
                >
                  {settings.phone}
                </a>
                <button
                  type="button"
                  onClick={() => handleCopy("phone", settings.phone)}
                  aria-label="Скопировать номер телефона"
                  className="inline-flex h-8 cursor-pointer items-center gap-1.5 border border-espresso/16 bg-white/70 px-2.5 text-[10px] uppercase tracking-[0.14em] text-espresso hover:border-noir"
                >
                  {copiedField === "phone" ? (
                    <>
                      <Check className="h-3 w-3 text-[#3F6B4B]" />
                      <span>Скопировано</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3 w-3" />
                      <span>Копировать</span>
                    </>
                  )}
                </button>
              </div>
              <div className="mt-1.5">
                <a
                  href={`mailto:${settings.email}`}
                  className="text-[14.5px] text-espresso/82 underline decoration-espresso/30 underline-offset-4 hover:text-noir"
                >
                  {settings.email}
                </a>
              </div>

              {(settings.telegramUrl || settings.instagramUrl) && (
                <div className="mt-4 flex flex-wrap gap-3">
                  {settings.telegramUrl && (
                    <a
                      href={settings.telegramUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-[40px] items-center gap-1.5 border border-espresso/18 px-4 text-[11px] font-medium uppercase tracking-[0.18em] text-noir hover:border-noir"
                    >
                      <span>Telegram</span>
                      <ArrowUpRight className="h-3 w-3" />
                    </a>
                  )}
                  {settings.instagramUrl && (
                    <a
                      href={settings.instagramUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-[40px] items-center gap-1.5 border border-espresso/18 px-4 text-[11px] font-medium uppercase tracking-[0.18em] text-noir hover:border-noir"
                    >
                      <span>Instagram</span>
                      <ArrowUpRight className="h-3 w-3" />
                    </a>
                  )}
                </div>
              )}
            </div>

            <div className="pt-1">
              <Link
                href="/menu"
                className="noir-cta inline-flex min-h-[52px] w-full items-center justify-between bg-noir px-7 text-[11.5px] font-medium uppercase tracking-[0.2em] text-ivory sm:w-auto sm:gap-6"
              >
                <span>Посмотреть меню перед визитом</span>
                <span aria-hidden="true">→</span>
              </Link>
            </div>
          </div>

          <m.div
            initial={reduceMotion ? false : { opacity: 0.9, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
            className="overflow-hidden border border-espresso/12 bg-sand/45"
          >
            <img
              src={withBasePath(content.interiorImageUrl)}
              alt="Пространство кофейни NOIR COFFEE"
              width={1360}
              height={1020}
              className="aspect-[4/3] h-full w-full object-cover"
            />
          </m.div>
        </div>
      </div>
    </main>
  );
}
