"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { SiteSettingsRecord } from "@/lib/db/types";
import {
  getStaticPublicHome,
  IS_STATIC_EXPORT,
  STATIC_CMS_EVENT,
} from "@/lib/staticCmsStore";

interface SiteFooterProps {
  settings: SiteSettingsRecord;
}

export function SiteFooter({ settings: initialSettings }: SiteFooterProps) {
  const [settings, setSettings] = useState(initialSettings);

  useEffect(() => {
    if (!IS_STATIC_EXPORT) return;
    const sync = () => setSettings(getStaticPublicHome().settings);
    sync();
    window.addEventListener(STATIC_CMS_EVENT, sync);
    return () => window.removeEventListener(STATIC_CMS_EVENT, sync);
  }, []);

  const brand = settings.brandName.endsWith(".")
    ? settings.brandName.slice(0, -1)
    : settings.brandName;

  return (
    <footer className="relative z-20 border-t border-espresso/14 bg-ivory px-5 py-12 sm:px-8 md:px-12 lg:px-14 lg:py-16 xl:px-20">
      <div className="mx-auto flex max-w-[1440px] flex-col justify-between gap-8 md:flex-row md:items-end">
        <div>
          <Link
            href="/"
            className="font-serif text-[32px] font-medium leading-none tracking-[-0.03em] text-noir"
          >
            {brand}
            <span className="text-mocha">.</span>
          </Link>
          <p className="mt-3 max-w-[40ch] text-[13.5px] leading-[1.6] text-espresso/78">
            Кофе с характером. Пространство, где можно замедлиться.
          </p>
        </div>

        <nav
          aria-label="Разделы в подвале"
          className="flex flex-wrap items-center gap-6 text-[11.5px] font-medium uppercase tracking-[0.16em] text-espresso/82"
        >
          <Link href="/menu" className="transition-colors hover:text-noir">
            Меню
          </Link>
          <Link href="/about" className="transition-colors hover:text-noir">
            О нас
          </Link>
          <Link href="/contacts" className="transition-colors hover:text-noir">
            Контакты
          </Link>
        </nav>

        <div className="flex flex-col gap-1.5 text-[11px] uppercase tracking-[0.14em] text-espresso/66 md:text-right">
          <span>{settings.hours}</span>
          <span>Свежая обжарка · Ручная экстракция</span>
        </div>
      </div>
    </footer>
  );
}
