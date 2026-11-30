"use client";

import { m, useReducedMotion, useScroll, useTransform } from "motion/react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { withBasePath, withBasePathSrcSet } from "@/lib/assets";
import type {
  HomePageContent,
  PromotionRecord,
  SiteSettingsRecord,
} from "@/lib/db/types";

interface HomeExperienceProps {
  content: HomePageContent;
  homePromotion: PromotionRecord | null;
  settings: SiteSettingsRecord;
}

/**
 * Главная страница NOIR COFFEE — Signature Edition.
 * Реализована полностью на Motion for React (useScroll + useTransform + whileInView):
 * - Первый экран 100% сохраняет утверждённую композицию, типографику, палитру и фото капучино.
 * - Desktop: плавное расширение фото из правого слота на весь экран, короткое «дыхание» полного
 *   кадра, трансформация в левую рамку асимметричного editorial-диптиха, раскрытие второй
 *   фотографии справа, фраза «Обычный день. Необыкновенный вкус.» между кадрами и переход
 *   палитры Ivory → Espresso → Ivory.
 * - Mobile: нативный скролл БЕЗ принудительной фиксации секций — утверждённый первый экран +
 *   вертикальный журнальный диптих с фразой между фотографиями и прямым доступом к /menu.
 */
export function HomeExperience({
  content,
  homePromotion,
}: HomeExperienceProps) {
  const reduceMotion = useReducedMotion();
  const desktopStageRef = useRef<HTMLDivElement | null>(null);
  const [secondaryLoaded, setSecondaryLoaded] = useState(false);

  // Отложенная загрузка второго фото (ручной пролив бариста) строго по первому скроллу/жесту
  useEffect(() => {
    let done = false;
    const unlock = () => {
      if (done) return;
      done = true;
      setSecondaryLoaded(true);
    };
    const opts = { passive: true, once: true } as const;
    window.addEventListener("scroll", unlock, opts);
    window.addEventListener("wheel", unlock, opts);
    window.addEventListener("touchstart", unlock, opts);
    return () => {
      window.removeEventListener("scroll", unlock);
      window.removeEventListener("wheel", unlock);
      window.removeEventListener("touchstart", unlock);
    };
  }, []);

  // Scroll-driven прогресс для Desktop sticky-сцены (235svh -> ~135svh чистого хода)
  const { scrollYProgress } = useScroll({
    target: desktopStageRef,
    offset: ["start start", "end end"],
  });

  // 1. Растворение левой колонки Hero и границ при начале прокрутки
  const heroTextOpacity = useTransform(scrollYProgress, [0, 0.14], [1, 0]);
  const heroTextY = useTransform(scrollYProgress, [0, 0.14], [0, -22]);
  const heroFooterOpacity = useTransform(scrollYProgress, [0, 0.11], [1, 0]);

  // 2. Морфинг фото-слота чашки:
  //    0.00 -> правый слот 55% (80px сверху, 45% слева)
  //    0.30 -> полный экран (0% по всем сторонам)
  //    0.42 -> сохранение полного экрана + лёгкое «дыхание»
  //    0.66 -> левая асимметричная рамка editorial-диптиха
  const cupClipPath = useTransform(
    scrollYProgress,
    [0, 0.28, 0.42, 0.68],
    [
      "inset(76px 0% 0% 45%)",
      "inset(0px 0% 0% 0%)",
      "inset(0px 0% 0% 0%)",
      "inset(13% 56% 13% 5%)",
    ]
  );

  const cupTransform = useTransform(
    scrollYProgress,
    [0, 0.28, 0.42, 0.68],
    [
      "translate3d(22.5%, 36px, 0px) scale(0.94)",
      "translate3d(0%, 0px, 0px) scale(1)",
      "translate3d(0%, -4px, 0px) scale(1.035)",
      "translate3d(-25.5%, 0px, 0px) scale(0.76)",
    ]
  );

  // 3. Переход палитры Ivory -> Espresso + виньетка полного кадра
  const espressoLayerOpacity = useTransform(scrollYProgress, [0.4, 0.64], [0, 1]);
  const fullVignetteOpacity = useTransform(
    scrollYProgress,
    [0.24, 0.34, 0.44, 0.56],
    [0, 1, 1, 0]
  );

  // 4. Правая фотография бариста (маска раскрытия снизу вверх + тонкий зум)
  const rightFrameOpacity = useTransform(scrollYProgress, [0.46, 0.54], [0, 1]);
  const rightFrameClip = useTransform(
    scrollYProgress,
    [0.46, 0.72],
    ["inset(100% 0% 0% 0%)", "inset(0% 0% 0% 0%)"]
  );
  const rightImgScale = useTransform(scrollYProgress, [0.46, 0.92], [1.08, 1]);

  // 5. Центральный scrim и типографика между двумя изображениями
  const bridgeOpacity = useTransform(scrollYProgress, [0.58, 0.74], [0, 1]);
  const bridgeY = useTransform(scrollYProgress, [0.58, 0.76], [24, 0]);
  const ruleScaleX = useTransform(scrollYProgress, [0.68, 0.84], [0, 1]);
  const captionsOpacity = useTransform(scrollYProgress, [0.66, 0.8], [0, 1]);

  const activeAccentClass =
    homePromotion?.accentTone === "mocha"
      ? "bg-sand/55 border-espresso/16 text-noir"
      : homePromotion?.accentTone === "noir"
        ? "bg-noir border-noir text-ivory"
        : "bg-espresso border-espresso text-ivory";

  return (
    <main id="hero" className="relative bg-ivory text-noir">
      {/* =====================================================================
          DESKTOP (>= 1024px): Sticky-повествование C × A на motion/react
         ===================================================================== */}
      <div
        ref={desktopStageRef}
        className={
          reduceMotion
            ? "hidden lg:block"
            : "relative hidden h-[235svh] lg:block"
        }
      >
        <section
          aria-label="Первый экран NOIR COFFEE и кинематографический переход"
          className={
            reduceMotion
              ? "hero-shell relative flex w-full flex-col overflow-hidden bg-ivory pt-[76px]"
              : "hero-shell sticky top-0 flex w-full flex-col overflow-hidden bg-ivory pt-[76px]"
          }
        >
          {/* Слой перехода палитры Ivory → Espresso */}
          {!reduceMotion && (
            <m.div
              aria-hidden="true"
              style={{ opacity: espressoLayerOpacity }}
              className="pointer-events-none absolute inset-0 z-[5] bg-espresso"
            />
          )}

          {/* Главная фотография чашки (морфится из правого слота в полный экран -> левую рамку диптиха) */}
          <m.div
            style={
              reduceMotion
                ? { clipPath: "inset(76px 0% 0% 45%)" }
                : { clipPath: cupClipPath }
            }
            className="pointer-events-none absolute inset-0 z-10 overflow-hidden bg-sand"
          >
            <m.div
              style={
                reduceMotion
                  ? { transform: "translate3d(22.5%, 36px, 0px) scale(0.94)" }
                  : { transform: cupTransform }
              }
              className="h-full w-full will-change-transform"
            >
              <picture className="block h-full w-full">
                <source
                  type="image/avif"
                  srcSet={withBasePathSrcSet(
                    "/images/hero/hero-cappuccino-desktop-1024.avif 1024w, /images/hero/hero-cappuccino-desktop-1680.avif 1680w"
                  )}
                  sizes="100vw"
                />
                <source
                  type="image/webp"
                  srcSet={withBasePathSrcSet(
                    "/images/hero/hero-cappuccino-desktop-1024.webp 1024w, /images/hero/hero-cappuccino-desktop.webp 1680w"
                  )}
                  sizes="100vw"
                />
                <img
                  src={withBasePath("/images/hero/hero-cappuccino-desktop.webp")}
                  width={1680}
                  height={1120}
                  alt="Капучино с латте-артом в керамической чашке на блюдце в направленном утреннем свете"
                  fetchPriority="high"
                  decoding="async"
                  className="h-full w-full object-cover object-center"
                />
              </picture>
            </m.div>

            {!reduceMotion && (
              <m.div
                aria-hidden="true"
                style={{ opacity: fullVignetteOpacity }}
                className="pointer-events-none absolute inset-0"
                initial={false}
              >
                <div
                  className="h-full w-full"
                  style={{
                    background:
                      "radial-gradient(ellipse 85% 80% at 50% 50%, rgba(20,19,17,0) 52%, rgba(20,19,17,0.28) 100%)",
                  }}
                />
              </m.div>
            )}
          </m.div>

          {/* Вторая крупная фотография справа в диптихе (ручной пролив бариста) */}
          {!reduceMotion && (
            <m.div
              aria-hidden="true"
              style={{
                opacity: rightFrameOpacity,
                clipPath: rightFrameClip,
              }}
              className="pointer-events-none absolute top-[10%] right-[5%] bottom-[15%] left-[53%] z-[14] overflow-hidden border border-ivory/16 bg-noir/35"
            >
              <m.div style={{ scale: rightImgScale }} className="h-full w-full">
                {secondaryLoaded && (
                  <picture className="block h-full w-full">
                    <source
                      type="image/avif"
                      srcSet={withBasePathSrcSet("/images/editorial/barista-desktop.avif")}
                    />
                    <img
                      src={withBasePath(content.storyImageUrl)}
                      alt=""
                      width={1080}
                      height={1446}
                      loading="lazy"
                      decoding="async"
                      className="h-full w-full object-cover object-center"
                    />
                  </picture>
                )}
              </m.div>
            </m.div>
          )}

          {/* Подпись под левым трансформированным кадром */}
          {!reduceMotion && (
            <m.div
              aria-hidden="true"
              style={{ opacity: captionsOpacity }}
              className="pointer-events-none absolute bottom-[6.5%] left-[5%] z-[18] flex w-[39%] items-center justify-between border-t border-ivory/16 pt-3 text-[10.5px] uppercase tracking-[0.22em] text-sand/82"
            >
              <span>{content.storyCaptionLeft}</span>
              <span>{content.storyCaptionRight}</span>
            </m.div>
          )}

          {/* Мягкий радиальный scrim для идеального контраста типографики между кадрами */}
          {!reduceMotion && (
            <m.div
              aria-hidden="true"
              style={{ opacity: bridgeOpacity }}
              className="pointer-events-none absolute inset-0 z-[22]"
            >
              <div
                className="h-full w-full"
                style={{
                  background:
                    "radial-gradient(ellipse 46% 52% at 50% 50%, rgba(24,16,13,0.84) 0%, rgba(24,16,13,0.46) 56%, rgba(24,16,13,0) 100%)",
                }}
              />
            </m.div>
          )}

          {/* Утверждённая сетка первого экрана (45fr / 55fr) */}
          <div className="relative z-20 grid w-full flex-1 grid-cols-[45fr_55fr] grid-rows-[minmax(0,1fr)_minmax(0,1fr)_auto]">
            <m.div
              style={
                reduceMotion
                  ? undefined
                  : { opacity: heroTextOpacity, y: heroTextY }
              }
              className="col-start-1 row-start-1 flex flex-col justify-end border-r border-espresso/12 px-10 pt-10 xl:px-14 2xl:px-20"
            >
              <div className="mb-6 flex items-center gap-2.5">
                <span className="h-1.5 w-1.5 rounded-full bg-mocha" aria-hidden="true" />
                <span className="h-px w-7 bg-mocha/65" aria-hidden="true" />
                <p className="text-[11px] font-medium uppercase tracking-[0.26em] text-mocha-ink">
                  {content.heroEyebrow}
                </p>
              </div>

              <h1 className="font-serif text-[clamp(3rem,4.42vw,5.75rem)] font-normal leading-[0.96] tracking-[-0.024em] text-noir">
                <span className="block whitespace-nowrap">{content.heroTitleLine1}</span>
                <span className="block italic text-espresso">
                  {content.heroTitleLine2}
                </span>
              </h1>
            </m.div>

            {/* Правый слот */}
            <div
              aria-hidden="true"
              className="pointer-events-none col-start-2 row-span-3 row-start-1 h-full w-full"
            />

            {/* Описание и прямая кнопка «Смотреть меню» -> /menu */}
            <m.div
              style={
                reduceMotion
                  ? undefined
                  : { opacity: heroTextOpacity, y: heroTextY }
              }
              className="col-start-1 row-start-2 flex flex-col justify-start border-r border-espresso/12 px-10 pt-7 xl:px-14 xl:pt-8 2xl:px-20"
            >
              <p className="max-w-[32ch] text-[15.5px] leading-[1.64] text-espresso/88 xl:text-[16px]">
                {content.heroSubtitle}
              </p>

              <div className="mt-9 xl:mt-10">
                <Link
                  href="/menu"
                  className="noir-cta group inline-flex min-h-[56px] items-center justify-center gap-8 bg-noir px-9 text-[11.5px] font-medium uppercase tracking-[0.2em] text-ivory focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-espresso focus-visible:ring-offset-2 focus-visible:ring-offset-ivory"
                >
                  <span>{content.heroCtaLabel}</span>
                  <svg
                    width="28"
                    height="12"
                    viewBox="0 0 28 12"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                    className="transition-transform duration-500 [transition-timing-function:var(--ease-noir)] group-hover:translate-x-1.5"
                  >
                    <circle cx="2" cy="6" r="1.2" fill="currentColor" stroke="none" />
                    <path d="M5.5 6h20.5" />
                    <path d="m21.5 1.75 4.75 4.25-4.75 4.25" />
                  </svg>
                </Link>
              </div>
            </m.div>

            {/* Нижний архитектурный регистр */}
            <m.div
              style={reduceMotion ? undefined : { opacity: heroFooterOpacity }}
              className="col-start-1 row-start-3 border-t border-r border-espresso/12 px-10 py-6 xl:px-14 2xl:px-20"
            >
              <div className="flex items-center justify-between gap-4">
                <p className="whitespace-nowrap text-[10px] font-medium uppercase tracking-[0.14em] text-mocha-ink xl:text-[11px] xl:tracking-[0.18em]">
                  {content.heroFootnoteLeft}
                </p>
                <p className="whitespace-nowrap text-[10.5px] tracking-[0.12em] text-espresso/75 xl:text-[11px]">
                  {content.heroFootnoteRight}
                </p>
              </div>
            </m.div>
          </div>

          {/* Центральная фраза между изображениями диптиха */}
          {!reduceMotion && (
            <m.div
              style={{ opacity: bridgeOpacity, y: bridgeY }}
              className="pointer-events-none absolute inset-0 z-30 flex items-center justify-center px-12 pb-6"
            >
              <div className="flex max-w-[780px] flex-col items-center text-center">
                <div className="mb-4 inline-flex items-center gap-3 text-[10.5px] font-medium uppercase tracking-[0.28em] text-sand/92">
                  <span className="h-px w-7 bg-sand/55" aria-hidden="true" />
                  <span>{content.storyEyebrow}</span>
                  <span className="h-px w-7 bg-sand/55" aria-hidden="true" />
                </div>

                <p className="font-serif text-[clamp(3.4rem,4.9vw,5.4rem)] font-normal leading-[1.0] tracking-[-0.022em] text-ivory drop-shadow-[0_6px_28px_rgba(20,19,17,0.58)]">
                  <span className="block">{content.storyTitleLine1}</span>
                  <span className="block italic text-sand">
                    {content.storyTitleLine2}
                  </span>
                </p>

                <m.span
                  style={{ scaleX: ruleScaleX }}
                  aria-hidden="true"
                  className="mt-6 block h-px w-[180px] origin-center bg-ivory/40"
                />
              </div>
            </m.div>
          )}
        </section>
      </div>

      {/* =====================================================================
          MOBILE & TABLET (< 1024px): Нативный скролл без фиксации секций
         ===================================================================== */}
      <section
        aria-label="Первый экран NOIR COFFEE — мобильная версия"
        className="hero-shell flex w-full flex-col bg-ivory pt-[calc(56px+env(safe-area-inset-top,0px))] lg:hidden"
      >
        <div className="px-5 pt-4 pb-3.5 sm:px-8 md:px-12 md:pt-7 md:pb-5">
          <div className="mb-2.5 flex items-center gap-2.5">
            <span className="h-1.5 w-1.5 rounded-full bg-mocha" aria-hidden="true" />
            <span className="h-px w-5 bg-mocha/65" aria-hidden="true" />
            <p className="text-[10.5px] font-medium uppercase tracking-[0.26em] text-mocha-ink">
              {content.heroEyebrow}
            </p>
          </div>
          <h1 className="font-serif text-[clamp(2.2rem,9.2vw,3.15rem)] font-normal leading-[0.98] tracking-[-0.024em] text-noir md:text-[clamp(3.2rem,6.4vw,4.1rem)]">
            <span className="block whitespace-nowrap">{content.heroTitleLine1}</span>
            <span className="block italic text-espresso">
              {content.heroTitleLine2}
            </span>
          </h1>
        </div>

        <div className="relative min-h-[240px] flex-1 overflow-hidden border-y border-espresso/12 bg-sand md:mx-12 md:border">
          <picture className="absolute inset-0 block h-full w-full">
            <source
              type="image/avif"
              srcSet={withBasePathSrcSet(
                "/images/hero/hero-cappuccino-mobile-640.avif 640w, /images/hero/hero-cappuccino-mobile-828.avif 828w"
              )}
              sizes="100vw"
            />
            <img
              src={withBasePath("/images/hero/hero-cappuccino-mobile.webp")}
              width={1080}
              height={1860}
              alt="Капучино с латте-артом в керамической чашке на блюдце в направленном утреннем свете"
              fetchPriority="high"
              decoding="sync"
              className="h-full w-full object-cover object-center"
            />
          </picture>
        </div>

        <div className="px-5 pt-4 pb-7 sm:px-8 md:px-12 md:pt-6 md:pb-9">
          <p className="max-w-[34ch] text-[14.5px] leading-[1.52] text-espresso/88 sm:text-[15px]">
            {content.heroSubtitle}
          </p>

          <div className="mt-4 sm:mt-5">
            <Link
              href="/menu"
              className="noir-cta group inline-flex min-h-[50px] w-full items-center justify-between gap-6 bg-noir px-6 text-[11.5px] font-medium uppercase tracking-[0.2em] text-ivory sm:w-auto sm:min-w-[260px]"
            >
              <span>{content.heroCtaLabel}</span>
              <svg
                width="26"
                height="11"
                viewBox="0 0 28 12"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
                className="transition-transform duration-500 [transition-timing-function:var(--ease-noir)] group-hover:translate-x-1.5"
              >
                <circle cx="2" cy="6" r="1.2" fill="currentColor" stroke="none" />
                <path d="M5.5 6h20.5" />
                <path d="m21.5 1.75 4.75 4.25-4.75 4.25" />
              </svg>
            </Link>
          </div>
        </div>
      </section>

      {/* Мобильный вертикальный editorial-диптих на глубоком Espresso */}
      <section
        aria-label="Ритуал тишины — мобильная композиция"
        className="border-t border-espresso/12 bg-espresso px-5 py-16 text-ivory sm:px-8 lg:hidden"
      >
        <div className="mx-auto max-w-[580px]">
          <m.div
            initial={reduceMotion ? false : { opacity: 0.94, y: 14 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
            className="w-[84%] overflow-hidden border border-ivory/16 bg-sand/20"
          >
            <img
              src={withBasePath("/images/hero/hero-cappuccino-mobile-640.webp")}
              alt="Керамическая чашка капучино NOIR"
              width={640}
              height={480}
              loading="lazy"
              decoding="async"
              className="aspect-[4/3] h-full w-full object-cover object-center"
            />
          </m.div>

          <m.div
            initial={reduceMotion ? false : { opacity: 0.96, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
            className="my-10 border-l border-sand/38 pl-5"
          >
            <p className="text-[10px] font-medium uppercase tracking-[0.26em] text-sand/88">
              {content.storyEyebrow}
            </p>
            <p className="mt-3 font-serif text-[clamp(2.25rem,8.8vw,3.25rem)] font-normal leading-[1.02] tracking-[-0.02em]">
              {content.storyTitleLine1}
              <span className="block italic text-sand">
                {content.storyTitleLine2}
              </span>
            </p>
            <div className="mt-5 h-px w-20 bg-ivory/35" aria-hidden="true" />
          </m.div>

          <m.div
            initial={reduceMotion ? false : { opacity: 0.25, y: 22 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
            className="ml-auto w-[86%] overflow-hidden border border-ivory/16 bg-noir/30"
          >
            <picture className="block aspect-[4/5] w-full">
              <source
                type="image/avif"
                srcSet={withBasePathSrcSet("/images/editorial/barista-mobile.avif")}
              />
              <img
                src={withBasePath("/images/editorial/barista-mobile.webp")}
                alt="Бариста NOIR выполняет ручной пролив воронки"
                width={640}
                height={857}
                loading="lazy"
                decoding="async"
                className="h-full w-full object-cover object-center"
              />
            </picture>
          </m.div>
        </div>
      </section>

      {/* =====================================================================
          АКТУАЛЬНОЕ ПРЕДЛОЖЕНИЕ (показывается ТОЛЬКО если есть активная акция)
         ===================================================================== */}
      {homePromotion && (
        <section
          aria-label="Актуальное предложение сезона"
          className="border-t border-espresso/12 bg-ivory px-5 pt-16 sm:px-8 md:px-12 lg:px-14 lg:pt-24 xl:px-20"
        >
          <m.div
            initial={reduceMotion ? false : { opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
            className={`mx-auto grid max-w-[1440px] grid-cols-1 overflow-hidden border lg:grid-cols-[1.15fr_0.85fr] ${activeAccentClass}`}
          >
            <div className="flex flex-col justify-between p-7 sm:p-10 lg:p-14">
              <div>
                <div className="flex items-center gap-2.5 text-[10.5px] font-medium uppercase tracking-[0.26em] opacity-80">
                  <span className="h-1.5 w-1.5 rounded-full bg-mocha" aria-hidden="true" />
                  <span>Актуальное предложение</span>
                </div>
                <h2 className="mt-4 font-serif text-[clamp(2rem,4.5vw,3.4rem)] font-normal leading-[1.03] tracking-[-0.02em]">
                  {homePromotion.title}
                </h2>
                {homePromotion.subtitle && (
                  <p className="mt-3 max-w-[44ch] text-[15px] leading-[1.6] opacity-88">
                    {homePromotion.subtitle}
                  </p>
                )}
              </div>

              <div className="mt-8">
                <Link
                  href="/menu?category=seasonal"
                  className="inline-flex min-h-[44px] items-center gap-3 border-b border-current/45 pb-1 text-[11px] font-medium uppercase tracking-[0.22em] transition-opacity hover:opacity-75"
                >
                  <span>Смотреть сезонную карту</span>
                  <span aria-hidden="true">→</span>
                </Link>
              </div>
            </div>

            {homePromotion.coverImageUrl && (
              <div className="relative aspect-[16/10] w-full overflow-hidden lg:aspect-auto lg:min-h-[300px]">
                <img
                  src={withBasePath(homePromotion.coverImageUrl)}
                  alt={homePromotion.title}
                  width={720}
                  height={540}
                  loading="lazy"
                  decoding="async"
                  className="h-full w-full object-cover object-center"
                />
              </div>
            )}
          </m.div>
        </section>
      )}

      {/* =====================================================================
          ЛАКОНИЧНОЕ ПРИГЛАШЕНИЕ В РАЗДЕЛЫ (без каталога и длинных текстов)
         ===================================================================== */}
      <section
        aria-label="Переход к карте напитков и пространству"
        className="bg-ivory px-5 py-20 sm:px-8 md:px-12 lg:px-14 lg:py-28 xl:px-20"
      >
        <div className="mx-auto grid max-w-[1440px] grid-cols-1 gap-10 border-t border-espresso/12 pt-12 lg:grid-cols-[1.1fr_0.9fr] lg:items-end">
          <div>
            <p className="text-[10.5px] font-medium uppercase tracking-[0.26em] text-mocha-ink">
              {content.invitationEyebrow}
            </p>
            <h2 className="mt-3 max-w-[18ch] font-serif text-[clamp(2.2rem,4.8vw,3.9rem)] font-normal leading-[1.03] tracking-[-0.022em] text-noir">
              {content.invitationTitle}
            </h2>
            <p className="mt-4 max-w-[46ch] text-[15px] leading-[1.66] text-espresso/82">
              {content.invitationDescription}
            </p>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row lg:justify-end">
            <Link
              href="/menu"
              className="noir-cta inline-flex min-h-[52px] items-center justify-center gap-4 bg-noir px-8 text-[11px] font-medium uppercase tracking-[0.2em] text-ivory"
            >
              <span>Открыть меню</span>
              <span aria-hidden="true">→</span>
            </Link>
            <Link
              href="/about"
              className="inline-flex min-h-[52px] items-center justify-center border border-espresso/22 px-7 text-[11px] font-medium uppercase tracking-[0.2em] text-noir transition-colors hover:border-noir hover:bg-sand/30"
            >
              О нас и зале
            </Link>
            <Link
              href="/contacts"
              className="inline-flex min-h-[52px] items-center justify-center border border-espresso/22 px-7 text-[11px] font-medium uppercase tracking-[0.2em] text-noir transition-colors hover:border-noir hover:bg-sand/30"
            >
              Как найти
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}
