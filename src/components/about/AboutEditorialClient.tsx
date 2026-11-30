"use client";

import { m, useReducedMotion, useScroll, useTransform } from "motion/react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { withBasePath } from "@/lib/assets";
import type { AboutPageContent } from "@/lib/db/types";
import {
  getStaticPublicAbout,
  IS_STATIC_EXPORT,
  STATIC_CMS_EVENT,
} from "@/lib/staticCmsStore";

interface AboutEditorialClientProps {
  content: AboutPageContent;
}

/**
 * Страница «О нас и пространство кофейни» (/about).
 */
export function AboutEditorialClient({ content: initialContent }: AboutEditorialClientProps) {
  const [content, setContent] = useState(initialContent);
  const [selectedMaterial, setSelectedMaterial] = useState<string | null>(null);
  const reduceMotion = useReducedMotion();
  const heroPhotoRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!IS_STATIC_EXPORT) return;
    const sync = () => setContent(getStaticPublicAbout().about);
    sync();
    window.addEventListener(STATIC_CMS_EVENT, sync);
    return () => window.removeEventListener(STATIC_CMS_EVENT, sync);
  }, []);

  const { scrollYProgress } = useScroll({
    target: heroPhotoRef,
    offset: ["start end", "end start"],
  });
  const photoY = useTransform(scrollYProgress, [0, 1], [-18, 18]);

  return (
    <main className="min-h-svh bg-ivory pt-[calc(56px+env(safe-area-inset-top,0px))] text-noir lg:pt-[76px]">
      {/* Вводная журнальная композиция */}
      <section className="px-5 pt-10 pb-16 sm:px-8 md:px-12 lg:px-14 lg:pt-16 lg:pb-24 xl:px-20">
        <div className="mx-auto grid max-w-[1440px] grid-cols-1 gap-10 lg:grid-cols-12 lg:items-end lg:gap-12">
          <div className="lg:col-span-7">
            <div className="mb-4 flex items-center gap-2.5">
              <span className="h-1.5 w-1.5 rounded-full bg-mocha" aria-hidden="true" />
              <span className="h-px w-6 bg-mocha/65" aria-hidden="true" />
              <span className="text-[10.5px] font-medium uppercase tracking-[0.26em] text-mocha-ink">
                {content.eyebrow}
              </span>
            </div>

            <h1 className="font-serif text-[clamp(2.7rem,8vw,5.6rem)] font-normal leading-[0.96] tracking-[-0.025em] text-noir">
              <span className="block">{content.titleLine1}</span>
              <span className="block italic text-espresso">{content.titleLine2}</span>
            </h1>
          </div>

          <div className="border-l border-espresso/14 pl-5 lg:col-span-5 lg:pb-2">
            <p className="max-w-[42ch] text-[15.5px] leading-[1.68] text-espresso/85">
              {content.lead}
            </p>
          </div>
        </div>

        {/* Асимметричная связка фотографий процесса приготовления и бариста */}
        <div className="mx-auto mt-12 grid max-w-[1440px] grid-cols-1 gap-8 lg:mt-16 lg:grid-cols-12 lg:items-center">
          <div
            ref={heroPhotoRef}
            className="overflow-hidden border border-espresso/12 bg-sand/45 lg:col-span-7"
          >
            <m.div
              style={reduceMotion ? undefined : { y: photoY }}
              className="aspect-[4/3] w-full"
            >
              <img
                src={withBasePath(content.extractionImageUrl)}
                alt="Экстракция эспрессо NOIR COFFEE"
                width={1280}
                height={956}
                className="h-full w-full scale-[1.06] object-cover"
              />
            </m.div>
          </div>

          <m.div
            initial={reduceMotion ? false : { opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
            className="lg:col-span-5 lg:pl-6"
          >
            <div className="aspect-[3/4] w-[84%] overflow-hidden border border-espresso/12 bg-sand/45 sm:w-[70%] lg:w-full">
              <img
                src={withBasePath(content.baristaImageUrl)}
                alt="Бариста NOIR за ручным проливом"
                width={1080}
                height={1446}
                loading="lazy"
                decoding="async"
                className="h-full w-full object-cover"
              />
            </div>
            <p className="mt-3 text-[11px] uppercase tracking-[0.2em] text-mocha-ink">
              Ручной пролив и контроль температуры 93 °C
            </p>
          </m.div>
        </div>
      </section>

      {/* Философия и история бренда (тёплый переход на Espresso) */}
      <section className="border-y border-espresso/15 bg-espresso px-5 py-20 text-ivory sm:px-8 md:px-12 lg:px-14 lg:py-28 xl:px-20">
        <div className="mx-auto grid max-w-[1440px] grid-cols-1 gap-12 lg:grid-cols-2 lg:gap-16">
          <m.div
            initial={reduceMotion ? false : { opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.45 }}
            className="border-t border-ivory/16 pt-6"
          >
            <p className="text-[10.5px] font-medium uppercase tracking-[0.26em] text-sand/85">
              01 · Философия
            </p>
            <h2 className="mt-3 font-serif text-[clamp(2rem,4vw,3.1rem)] font-normal leading-tight">
              {content.philosophyTitle}
            </h2>
            <p className="mt-4 max-w-[46ch] text-[15px] leading-[1.7] text-ivory/84">
              {content.philosophyText}
            </p>
          </m.div>

          <m.div
            initial={reduceMotion ? false : { opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.45, delay: 0.08 }}
            className="border-t border-ivory/16 pt-6"
          >
            <p className="text-[10.5px] font-medium uppercase tracking-[0.26em] text-sand/85">
              02 · История
            </p>
            <h2 className="mt-3 font-serif text-[clamp(2rem,4vw,3.1rem)] font-normal leading-tight">
              {content.storyTitle}
            </h2>
            <p className="mt-4 max-w-[46ch] text-[15px] leading-[1.7] text-ivory/84">
              {content.storyText}
            </p>
          </m.div>
        </div>
      </section>

      {/* Галерея интерьера и натуральных материалов */}
      <section className="bg-ivory px-5 py-20 sm:px-8 md:px-12 lg:px-14 lg:py-28 xl:px-20">
        <div className="mx-auto max-w-[1440px]">
          <div className="flex flex-col justify-between gap-6 border-b border-espresso/12 pb-10 lg:flex-row lg:items-end">
            <div>
              <p className="text-[10.5px] font-medium uppercase tracking-[0.26em] text-mocha-ink">
                Пространство NOIR
              </p>
              <h2 className="mt-3 font-serif text-[clamp(2.2rem,5vw,3.8rem)] font-normal leading-[1.03] text-noir">
                {content.interiorTitle}
              </h2>
            </div>

            <p className="max-w-[40ch] text-[15px] leading-[1.64] text-espresso/82">
              {content.interiorLead}
            </p>
          </div>

          {/* Натуральные материалы (интерактивный фильтр галереи) */}
          <div className="mt-6 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setSelectedMaterial(null)}
              className={`cursor-pointer border px-3.5 py-1.5 text-[11px] uppercase tracking-[0.16em] transition-colors ${
                selectedMaterial === null
                  ? "border-noir bg-noir text-ivory"
                  : "border-espresso/14 bg-sand/35 text-espresso hover:border-espresso/45"
              }`}
            >
              Все фактуры
            </button>
            {content.materials.map((mat) => {
              const active = selectedMaterial === mat;
              return (
                <button
                  key={mat}
                  type="button"
                  onClick={() => setSelectedMaterial(active ? null : mat)}
                  className={`cursor-pointer border px-3.5 py-1.5 text-[11px] uppercase tracking-[0.16em] transition-colors ${
                    active
                      ? "border-noir bg-noir text-ivory"
                      : "border-espresso/14 bg-sand/35 text-espresso hover:border-espresso/45"
                  }`}
                >
                  {mat}
                </button>
              );
            })}
          </div>

          {/* Асимметричная журнальная галерея зала */}
          <div className="mt-10 grid grid-cols-1 gap-8 md:grid-cols-12">
            {content.galleryImages.map((item, idx) => {
              const spanClass =
                idx === 0 || idx === 3 ? "md:col-span-7" : "md:col-span-5";
              const dimmed =
                selectedMaterial !== null &&
                !item.material.toLowerCase().includes(selectedMaterial.split(" ")[0].toLowerCase()) &&
                !selectedMaterial.toLowerCase().includes(item.material.split(" ")[0].toLowerCase());

              return (
                <m.figure
                  key={`${item.url}-${idx}`}
                  initial={reduceMotion ? false : { opacity: 0.9, y: 16 }}
                  whileInView={{ opacity: dimmed ? 0.35 : 1, y: 0 }}
                  animate={{ opacity: dimmed ? 0.35 : 1 }}
                  viewport={{ once: true, amount: 0.15 }}
                  transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                  className={spanClass}
                >
                  <div className="aspect-[16/10] w-full overflow-hidden border border-espresso/12 bg-sand/45">
                    <img
                      src={withBasePath(item.url)}
                      alt={item.caption}
                      width={1200}
                      height={750}
                      loading="lazy"
                      decoding="async"
                      className="h-full w-full object-cover transition-transform duration-700 hover:scale-[1.03]"
                    />
                  </div>
                  <figcaption className="mt-3 flex items-baseline justify-between gap-4 border-b border-espresso/10 pb-2.5">
                    <span className="text-[13.5px] text-espresso/85">
                      {item.caption}
                    </span>
                    <span className="shrink-0 text-[10px] uppercase tracking-[0.18em] text-mocha-ink">
                      {item.material}
                    </span>
                  </figcaption>
                </m.figure>
              );
            })}
          </div>

          <div className="mt-14 flex flex-wrap gap-4">
            <Link
              href="/menu"
              className="noir-cta inline-flex min-h-[50px] items-center gap-4 bg-noir px-8 text-[11px] font-medium uppercase tracking-[0.2em] text-ivory"
            >
              <span>Перейти в меню</span>
              <span aria-hidden="true">→</span>
            </Link>
            <Link
              href="/contacts"
              className="inline-flex min-h-[50px] items-center border border-espresso/22 px-7 text-[11px] font-medium uppercase tracking-[0.2em] text-noir transition-colors hover:border-noir"
            >
              Как нас найти
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}
