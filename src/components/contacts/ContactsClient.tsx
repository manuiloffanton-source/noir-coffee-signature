"use client";

import { ArrowUpRight, Clock, MapPin, Phone } from "lucide-react";
import { m, useReducedMotion } from "motion/react";
import Link from "next/link";
import { withBasePath } from "@/lib/assets";
import type { ContactsPageContent, SiteSettingsRecord } from "@/lib/db/types";

interface ContactsClientProps {
  content: ContactsPageContent;
  settings: SiteSettingsRecord;
}

export function ContactsClient({ content, settings }: ContactsClientProps) {
  const reduceMotion = useReducedMotion();

  const telHref = `tel:${settings.phone.replace(/[^+\d]/g, "")}`;

  return (
    <main className="min-h-svh bg-ivory pt-[calc(56px+env(safe-area-inset-top,0px))] pb-24 text-noir lg:pt-[76px]">
      <div className="mx-auto max-w-[1440px] px-5 pt-10 sm:px-8 md:px-12 lg:px-14 lg:pt-16 xl:px-20">
        {/* Заголовок */}
        <div className="border-b border-espresso/12 pb-10">
          <div className="mb-4 flex items-center gap-2.5">
            <span className="h-1.5 w-1.5 rounded-full bg-mocha" aria-hidden="true" />
            <span className="h-px w-6 bg-mocha/65" aria-hidden="true" />
            <span className="text-[10.5px] font-medium uppercase tracking-[0.26em] text-mocha-ink">
              {content.eyebrow}
            </span>
          </div>

          <h1 className="font-serif text-[clamp(2.5rem,7.5vw,5rem)] font-normal leading-[0.98] tracking-[-0.025em] text-noir">
            <span className="block">{content.titleLine1}</span>
            <span className="block italic text-espresso">{content.titleLine2}</span>
          </h1>

          <p className="mt-5 max-w-[44ch] text-[15.5px] leading-[1.65] text-espresso/85">
            {content.lead}
          </p>

          {/* Честное уведомление о демонстрационном состоянии контактов, пока не введены реальные */}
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

        {/* Основная двухколоночная сетка (на Mobile информация о визите идёт первой!) */}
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
              {settings.routeUrl && (
                <a
                  href={settings.routeUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-4 inline-flex min-h-[44px] items-center gap-2 border border-espresso/25 px-5 text-[11px] font-medium uppercase tracking-[0.18em] text-noir transition-colors hover:border-noir hover:bg-sand/35"
                >
                  <span>Построить маршрут</span>
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              )}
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
              <div className="mt-2.5 flex flex-col gap-2">
                <a
                  href={telHref}
                  className="font-serif text-[24px] text-noir transition-opacity hover:opacity-70"
                >
                  {settings.phone}
                </a>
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

          {/* Фотография интерьера/фасада */}
          <m.div
            initial={reduceMotion ? false : { opacity: 0.35, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
            className="overflow-hidden border border-espresso/12 bg-sand/45"
          >
            <img
              src={withBasePath(content.interiorImageUrl)}
              alt="Пространство кофейни NOIR COFFEE"
              width={1360}
              height={765}
              className="aspect-[16/10] h-full w-full object-cover"
            />
          </m.div>
        </div>
      </div>
    </main>
  );
}
