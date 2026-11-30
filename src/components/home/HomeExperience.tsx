"use client";

import {
  AnimatePresence,
  m,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from "motion/react";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { withBasePath, withBasePathSrcSet } from "@/lib/assets";
import type {
  HomePageContent,
  PromotionRecord,
  PublicProductDTO,
  SiteSettingsRecord,
} from "@/lib/db/types";
import {
  getStaticPublicHome,
  IS_STATIC_EXPORT,
  STATIC_CMS_EVENT,
} from "@/lib/staticCmsStore";

interface HomeExperienceProps {
  content: HomePageContent;
  homePromotion: PromotionRecord | null;
  products: PublicProductDTO[];
  settings: SiteSettingsRecord;
}

const EASE_NOIR: [number, number, number, number] = [0.22, 1, 0.36, 1];

const RITUAL_STEPS = [
  {
    id: "roast",
    number: "01",
    label: "Зерно и обжарка",
    title: "Собственный профиль светлой обжарки",
    description:
      "Отборные лоты Эфиопии и Колумбии обжариваются еженедельно небольшими батчами. Чистая сладость косточковых фруктов, тёмного какао и бергамота.",
    meta: "OMNI ROAST · 100% ARABICA",
    imageDesktop: "/images/editorial/beans-desktop.webp",
    imageMobile: "/images/editorial/beans-mobile.webp",
  },
  {
    id: "extraction",
    number: "02",
    label: "Ручная экстракция",
    title: "Точность до секунды и грамма",
    description:
      "Вода с выверенной минерализацией, температура 93 °C и ручной контроль пролива. Каждый эспрессо и фильтр V60 настраивается утром под влажность дня.",
    meta: "93 °C · 28 SEC · TDS 1.38%",
    imageDesktop: "/images/editorial/extraction-desktop.webp",
    imageMobile: "/images/editorial/extraction-mobile.webp",
  },
  {
    id: "space",
    number: "03",
    label: "Архитектура тишины",
    title: "Травертин, тёплый дуб и утренний свет",
    description:
      "Пространство создано для неспешного начала дня: тактильная ручная керамика, мягкая акустика и свет, который скользит по стенам без визуального шума.",
    meta: "08:00 – 22:00 · SLOW MORNING",
    imageDesktop: "/images/editorial/architecture-desktop.webp",
    imageMobile: "/images/editorial/architecture-mobile.webp",
  },
] as const;

type MoodId = "creamy" | "bright" | "spiced" | "fresh" | "food";

const MOOD_PROFILES: Array<{
  id: MoodId;
  label: string;
  subtitle: string;
  match: (p: PublicProductDTO) => boolean;
}> = [
  {
    id: "creamy",
    label: "Сливочный баланс",
    subtitle: "Капучино, флэт уайт и бархатные авторские рафы",
    match: (p) =>
      p.categorySlug === "classic-coffee" ||
      p.categorySlug === "signature-coffee" ||
      p.name.toLowerCase().includes("раф") ||
      p.name.toLowerCase().includes("капучино"),
  },
  {
    id: "bright",
    label: "Яркий и чистый",
    subtitle: "Воронка V60, чёрный эспрессо и церемониальная матча",
    match: (p) =>
      p.categorySlug === "tea-matcha" ||
      p.name.toLowerCase().includes("v60") ||
      p.name.toLowerCase().includes("эспрессо") ||
      p.name.toLowerCase().includes("фильтр"),
  },
  {
    id: "spiced",
    label: "Пряное тепло",
    subtitle: "Сезонные напитки с кардамоном, какао и специями",
    match: (p) =>
      p.categorySlug === "seasonal" || p.categorySlug === "cocoa-chocolate",
  },
  {
    id: "fresh",
    label: "Холодная свежесть",
    subtitle: "Эспрессо-тоник, бамбл и цитрусовые лимонады",
    match: (p) =>
      p.categorySlug === "cold-coffee" || p.categorySlug === "lemonades",
  },
  {
    id: "food",
    label: "К завтраку",
    subtitle: "Слоёная выпечка, тёплые завтраки и десерты",
    match: (p) =>
      p.categorySlug === "pastry" ||
      p.categorySlug === "desserts" ||
      p.categorySlug === "breakfast" ||
      p.categorySlug === "sandwiches",
  },
];

const MARQUEE_ITEMS = [
  "СВЕЖАЯ ОБЖАРКА ЕЖЕНЕДЕЛЬНО",
  "РУЧНАЯ ЭКСТРАКЦИЯ V60 & ЭСПРЕССО",
  "АРТИЗАНАЛЬНАЯ КЕРАМИКА",
  "СЛОЁНАЯ ВЫПЕЧКА НА ФЕРМЕРСКОМ МАСЛЕ",
  "NOIR COFFEE · SIGNATURE EDITION",
];

/**
 * Главная страница NOIR COFFEE — Signature Edition.
 * Акт I: Кинематографичный Hero со шторным раскрытием и 3D-параллаксом кадра (Desktop).
 * Акт II: Полноэкранный scroll-linked Letterbox-переход + интерактивные «Три ритуала NOIR».
 * Акт III: Живой «Вкусовой навигатор дня» по реальному меню.
 * Акт IV: Бегущая editorial-лента, актуальная акция и приглашение к визиту.
 */
export function HomeExperience({
  content: initialContent,
  homePromotion: initialPromo,
  products: initialProducts,
  settings: initialSettings,
}: HomeExperienceProps) {
  const [content, setContent] = useState(initialContent);
  const [homePromotion, setHomePromotion] = useState(initialPromo);
  const [products, setProducts] = useState(initialProducts);
  const [settings, setSettings] = useState(initialSettings);

  const [activeRitual, setActiveRitual] = useState(0);
  const [activeMood, setActiveMood] = useState<MoodId>("creamy");
  const [glarePos, setGlarePos] = useState({ x: 50, y: 45 });

  const reduceMotion = useReducedMotion();
  const cinemaStageRef = useRef<HTMLDivElement | null>(null);

  // Живая синхронизация с клиентской CMS на GitHub Pages
  useEffect(() => {
    if (!IS_STATIC_EXPORT) return;
    const sync = () => {
      const next = getStaticPublicHome();
      setContent(next.home);
      setHomePromotion(next.homePromotion);
      setProducts(next.products);
      setSettings(next.settings);
    };
    sync();
    window.addEventListener(STATIC_CMS_EVENT, sync);
    return () => window.removeEventListener(STATIC_CMS_EVENT, sync);
  }, []);

  // Интерактивный 3D-параллакс для Hero-кадра на Desktop
  const pointerX = useMotionValue(0);
  const pointerY = useMotionValue(0);
  const cupShiftX = useSpring(pointerX, { stiffness: 110, damping: 24 });
  const cupShiftY = useSpring(pointerY, { stiffness: 110, damping: 24 });

  function handleHeroPointerMove(e: React.PointerEvent<HTMLDivElement>) {
    if (reduceMotion) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    pointerX.set(-nx * 18);
    pointerY.set(-ny * 14);
    setGlarePos({
      x: Math.round(((e.clientX - rect.left) / rect.width) * 100),
      y: Math.round(((e.clientY - rect.top) / rect.height) * 100),
    });
  }

  function handleHeroPointerLeave() {
    pointerX.set(0);
    pointerY.set(0);
    setGlarePos({ x: 50, y: 45 });
  }

  // Акт II (Desktop): полноэкранный Letterbox-переход на scrollYProgress
  const { scrollYProgress } = useScroll({
    target: cinemaStageRef,
    offset: ["start start", "end end"],
  });

  const frameClip = useTransform(
    scrollYProgress,
    [0, 0.45, 0.9],
    ["inset(12% 14% 12% 14%)", "inset(4% 4% 4% 4%)", "inset(0% 0% 0% 0%)"]
  );
  const photoScale = useTransform(scrollYProgress, [0, 0.5, 1], [1.14, 1.04, 1]);
  const espressoVeil = useTransform(scrollYProgress, [0.15, 0.65], [0.22, 0.68]);
  const manifestoOpacity = useTransform(scrollYProgress, [0.22, 0.52, 0.85], [0, 1, 1]);
  const manifestoY = useTransform(scrollYProgress, [0.22, 0.6], [36, 0]);
  const hairlineScale = useTransform(scrollYProgress, [0.35, 0.72], [0, 1]);

  const currentMoodMeta =
    MOOD_PROFILES.find((mItem) => mItem.id === activeMood) ?? MOOD_PROFILES[0];

  const curatedProducts = useMemo(() => {
    const matched = products.filter(
      (p) => p.isAvailable && currentMoodMeta.match(p)
    );
    const list = matched.length >= 4 ? matched : products.filter((p) => p.isAvailable);
    return list.slice(0, 4);
  }, [products, currentMoodMeta]);

  const activeAccentClass =
    homePromotion?.accentTone === "mocha"
      ? "bg-sand/55 border-espresso/16 text-noir"
      : homePromotion?.accentTone === "noir"
        ? "bg-noir border-noir text-ivory"
        : "bg-espresso border-espresso text-ivory";

  const activeStep = RITUAL_STEPS[activeRitual] ?? RITUAL_STEPS[0];

  return (
    <main id="hero" className="relative bg-ivory text-noir">
      {/* =====================================================================
          АКТ I: DESKTOP HERO (>= 1024px) с масочным выездом строк и 3D-параллаксом
         ===================================================================== */}
      <section
        aria-label="Первый экран NOIR COFFEE"
        className="hero-shell relative hidden w-full overflow-hidden bg-ivory pt-[76px] lg:flex"
      >
        <div className="relative z-10 flex w-[45%] shrink-0 flex-col justify-between px-12 pt-10 pb-8 xl:px-16">
          <div className="my-auto">
            <m.div
              initial={reduceMotion ? false : { opacity: 0.9, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, ease: EASE_NOIR }}
              className="mb-7 flex items-center gap-3"
            >
              <span className="h-1.5 w-1.5 rounded-full bg-mocha" aria-hidden="true" />
              <m.span
                initial={reduceMotion ? false : { scaleX: 0 }}
                animate={{ scaleX: 1 }}
                transition={{ duration: 0.65, ease: EASE_NOIR, delay: 0.1 }}
                className="h-px w-8 origin-left bg-mocha/70"
                aria-hidden="true"
              />
              <span className="text-[11px] font-medium uppercase tracking-[0.26em] text-mocha-ink">
                {content.heroEyebrow}
              </span>
            </m.div>

            <h1 className="font-serif text-[clamp(3.3rem,4.7vw,5rem)] font-normal leading-[0.98] tracking-[-0.025em] text-noir">
              <span className="block overflow-hidden pb-1">
                <m.span
                  initial={reduceMotion ? false : { y: "105%" }}
                  animate={{ y: "0%" }}
                  transition={{ duration: 0.65, ease: EASE_NOIR, delay: 0.06 }}
                  className="block whitespace-nowrap"
                >
                  {content.heroTitleLine1}
                </m.span>
              </span>
              <span className="block overflow-hidden pb-2">
                <m.span
                  initial={reduceMotion ? false : { y: "105%" }}
                  animate={{ y: "0%" }}
                  transition={{ duration: 0.72, ease: EASE_NOIR, delay: 0.16 }}
                  className="block italic text-espresso"
                >
                  {content.heroTitleLine2}
                </m.span>
              </span>
            </h1>

            <m.p
              initial={reduceMotion ? false : { opacity: 0.01, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, ease: EASE_NOIR, delay: 0.28 }}
              className="mt-7 max-w-[33ch] text-[15.5px] leading-[1.64] text-espresso/85"
            >
              {content.heroSubtitle}
            </m.p>

            <m.div
              initial={reduceMotion ? false : { opacity: 0.01, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, ease: EASE_NOIR, delay: 0.36 }}
              className="mt-8 flex items-center gap-5"
            >
              <m.div whileHover={reduceMotion ? undefined : { y: -2 }} whileTap={{ scale: 0.985 }}>
                <Link
                  href="/menu"
                  className="noir-cta group inline-flex min-h-[54px] min-w-[238px] items-center justify-between gap-7 bg-noir px-7 text-[11.5px] font-medium uppercase tracking-[0.2em] text-ivory"
                >
                  <span>{content.heroCtaLabel}</span>
                  <svg
                    width="28"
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
              </m.div>

              <Link
                href="/about"
                className="inline-flex min-h-[44px] items-center border-b border-espresso/28 pb-0.5 text-[11px] font-medium uppercase tracking-[0.2em] text-espresso transition-colors hover:border-noir hover:text-noir"
              >
                Философия
              </Link>
            </m.div>
          </div>

          <div className="flex items-center justify-between gap-6 border-t border-espresso/12 pt-5 text-[11px] uppercase tracking-[0.18em] text-espresso/65">
            <span>{content.heroFootnoteLeft}</span>
            <div className="flex items-center gap-3">
              <span className="relative h-4 w-[1px] overflow-hidden bg-espresso/20" aria-hidden="true">
                {!reduceMotion && (
                  <m.span
                    animate={{ y: ["-100%", "100%"] }}
                    transition={{ repeat: Infinity, duration: 1.8, ease: "easeInOut" }}
                    className="absolute inset-x-0 top-0 h-2 bg-mocha"
                  />
                )}
              </span>
              <span>{settings.hours.replace("Ежедневно · ", "")}</span>
            </div>
          </div>
        </div>

        {/* Правый интерактивный кадр с лёгким параллаксом и бликом */}
        <div
          onPointerMove={handleHeroPointerMove}
          onPointerLeave={handleHeroPointerLeave}
          className="relative flex-1 overflow-hidden border-l border-espresso/12 bg-sand"
        >
          <m.div
            initial={reduceMotion ? false : { scale: 1.07 }}
            animate={{ scale: 1.02 }}
            transition={{ duration: 0.9, ease: EASE_NOIR }}
            style={reduceMotion ? undefined : { x: cupShiftX, y: cupShiftY }}
            className="h-full w-full will-change-transform"
          >
            <picture className="block h-full w-full">
              <source
                type="image/avif"
                srcSet={withBasePathSrcSet(
                  "/images/hero/hero-cappuccino-desktop-1024.avif 1024w, /images/hero/hero-cappuccino-desktop-1680.avif 1680w"
                )}
                sizes="55vw"
              />
              <source
                type="image/webp"
                srcSet={withBasePathSrcSet(
                  "/images/hero/hero-cappuccino-desktop-1024.webp 1024w, /images/hero/hero-cappuccino-desktop.webp 1680w"
                )}
                sizes="55vw"
              />
              <img
                src={withBasePath("/images/hero/hero-cappuccino-desktop.webp")}
                width={1680}
                height={1120}
                alt="Капучино с латте-артом в керамической чашке на блюдце в направленном утреннем свете"
                fetchPriority="high"
                decoding="async"
                className="h-full w-full scale-[1.03] object-cover object-center"
              />
            </picture>
          </m.div>

          {!reduceMotion && (
            <div
              aria-hidden="true"
              style={{
                background: `radial-gradient(circle 340px at ${glarePos.x}% ${glarePos.y}%, rgba(255,248,236,0.16), transparent 72%)`,
              }}
              className="pointer-events-none absolute inset-0 transition-opacity duration-300"
            />
          )}
        </div>
      </section>

      {/* =====================================================================
          АКТ I: MOBILE HERO (< 1024px) — полный первый экран без обрезки + анимация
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
            <span className="block overflow-hidden">
              <m.span
                initial={reduceMotion ? false : { y: "100%" }}
                animate={{ y: "0%" }}
                transition={{ duration: 0.55, ease: EASE_NOIR }}
                className="block whitespace-nowrap"
              >
                {content.heroTitleLine1}
              </m.span>
            </span>
            <span className="block overflow-hidden pb-1">
              <m.span
                initial={reduceMotion ? false : { y: "100%" }}
                animate={{ y: "0%" }}
                transition={{ duration: 0.62, ease: EASE_NOIR, delay: 0.1 }}
                className="block italic text-espresso"
              >
                {content.heroTitleLine2}
              </m.span>
            </span>
          </h1>
        </div>

        <div className="relative min-h-[240px] flex-1 overflow-hidden border-y border-espresso/12 bg-sand md:mx-12 md:border">
          <m.div
            initial={reduceMotion ? false : { scale: 1.06 }}
            animate={{ scale: 1 }}
            transition={{ duration: 0.85, ease: EASE_NOIR }}
            className="h-full w-full"
          >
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
          </m.div>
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

      {/* =====================================================================
          АКТ II (DESKTOP): Полноэкранный Letterbox Scroll-переход (useScroll)
         ===================================================================== */}
      <div
        ref={cinemaStageRef}
        className={reduceMotion ? "hidden" : "relative hidden h-[175svh] bg-ivory lg:block"}
      >
        <section
          aria-label="Кинематографический переход NOIR"
          className="sticky top-0 flex h-svh w-full items-center justify-center overflow-hidden bg-espresso text-ivory"
        >
          <m.div
            style={{ clipPath: frameClip }}
            className="absolute inset-0 overflow-hidden bg-noir"
          >
            <m.img
              src={withBasePath(content.storyImageUrl)}
              alt=""
              width={1080}
              height={1446}
              loading="lazy"
              decoding="async"
              style={{ scale: photoScale }}
              className="h-full w-full object-cover object-center"
            />
            <m.div
              aria-hidden="true"
              style={{ opacity: espressoVeil }}
              className="absolute inset-0 bg-noir"
            />
          </m.div>

          <m.div
            style={{ opacity: manifestoOpacity, y: manifestoY }}
            className="relative z-10 mx-auto max-w-[920px] px-10 text-center"
          >
            <p className="text-[11px] font-medium uppercase tracking-[0.34em] text-sand">
              {content.storyEyebrow}
            </p>
            <p className="mt-4 font-serif text-[clamp(3.2rem,5.8vw,5.4rem)] font-normal leading-[0.98] tracking-[-0.025em] text-ivory">
              {content.storyTitleLine1}{" "}
              <span className="block italic text-sand">{content.storyTitleLine2}</span>
            </p>
            <m.div
              style={{ scaleX: hairlineScale }}
              className="mx-auto mt-7 h-px w-48 origin-center bg-ivory/45"
              aria-hidden="true"
            />
            <div className="mt-5 flex items-center justify-center gap-8 text-[11px] uppercase tracking-[0.24em] text-ivory/75">
              <span>{content.storyCaptionLeft}</span>
              <span>·</span>
              <span>{content.storyCaptionRight}</span>
            </div>
          </m.div>
        </section>
      </div>

      {/* =====================================================================
          АКТ II (ВСЕ ЭКРАНЫ): Интерактивная галерея «Три ритуала NOIR»
         ===================================================================== */}
      <section
        aria-label="Три ритуала NOIR"
        className="border-t border-ivory/10 bg-espresso px-5 py-16 text-ivory sm:px-8 md:px-12 lg:px-14 lg:py-24 xl:px-20"
      >
        <div className="mx-auto max-w-[1440px]">
          <div className="flex flex-col justify-between gap-4 border-b border-ivory/14 pb-8 lg:flex-row lg:items-end">
            <div>
              <p className="text-[10.5px] font-medium uppercase tracking-[0.28em] text-sand">
                Искусство процесса
              </p>
              <h2 className="mt-2 font-serif text-[clamp(2rem,4.5vw,3.5rem)] font-normal leading-[1.04] tracking-[-0.02em]">
                Три ритуала <span className="italic text-sand">NOIR.</span>
              </h2>
            </div>
            <p className="max-w-[40ch] text-[14px] leading-[1.6] text-ivory/78">
              Нажмите на этап, чтобы раскрыть детали обжарки, экстракции и архитектуры нашего пространства.
            </p>
          </div>

          {/* Desktop: 3 горизонтально раскрывающиеся панели с layoutId/flex */}
          <div className="mt-8 hidden gap-4 lg:flex lg:h-[460px]">
            {RITUAL_STEPS.map((step, idx) => {
              const isSelected = activeRitual === idx;
              return (
                <m.button
                  key={step.id}
                  type="button"
                  layout={!reduceMotion}
                  onMouseEnter={() => setActiveRitual(idx)}
                  onClick={() => setActiveRitual(idx)}
                  transition={{ duration: 0.45, ease: EASE_NOIR }}
                  className={`group relative flex cursor-pointer flex-col justify-between overflow-hidden border border-ivory/15 p-7 text-left transition-colors ${
                    isSelected ? "flex-[2.2] bg-noir" : "flex-[1] bg-noir/45 hover:bg-noir/75"
                  }`}
                >
                  <img
                    src={withBasePath(step.imageDesktop)}
                    alt={step.title}
                    width={1080}
                    height={800}
                    loading="lazy"
                    decoding="async"
                    className={`absolute inset-0 h-full w-full object-cover transition-all duration-700 ${
                      isSelected ? "scale-100 opacity-50" : "scale-105 opacity-28 group-hover:opacity-40"
                    }`}
                  />
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 bg-gradient-to-t from-noir via-noir/45 to-noir/25"
                  />

                  <div className="relative z-10 flex items-center justify-between gap-2">
                    <span className="text-[11px] font-medium tracking-[0.24em] text-sand">
                      {step.number} · {step.label}
                    </span>
                    <span
                      className={`h-2 w-2 rounded-full transition-colors ${
                        isSelected ? "bg-sand" : "bg-ivory/30"
                      }`}
                    />
                  </div>

                  <div className="relative z-10 mt-auto">
                    <h3 className="font-serif text-[28px] font-normal leading-tight text-ivory">
                      {step.title}
                    </h3>
                    {isSelected && (
                      <m.div
                        initial={reduceMotion ? false : { opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.3 }}
                        className="mt-3 max-w-[46ch]"
                      >
                        <p className="text-[14px] leading-[1.6] text-ivory/85">
                          {step.description}
                        </p>
                        <p className="mt-4 text-[10px] font-medium uppercase tracking-[0.22em] text-sand">
                          {step.meta}
                        </p>
                      </m.div>
                    )}
                  </div>
                </m.button>
              );
            })}
          </div>

          {/* Mobile: переключатели + анимированная карточка */}
          <div className="mt-6 lg:hidden">
            <div className="flex gap-2 overflow-x-auto no-scrollbar pb-2">
              {RITUAL_STEPS.map((step, idx) => {
                const active = activeRitual === idx;
                return (
                  <button
                    key={step.id}
                    type="button"
                    onClick={() => setActiveRitual(idx)}
                    className={`relative shrink-0 cursor-pointer border px-3.5 py-2.5 text-[11px] font-medium uppercase tracking-[0.14em] transition-colors ${
                      active
                        ? "border-sand bg-sand text-noir"
                        : "border-ivory/20 bg-noir/40 text-ivory/82"
                    }`}
                  >
                    {step.number} · {step.label}
                  </button>
                );
              })}
            </div>

            <AnimatePresence mode="wait">
              <m.div
                key={activeStep.id}
                initial={reduceMotion ? false : { opacity: 0.2, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reduceMotion ? undefined : { opacity: 0.2, y: -8 }}
                transition={{ duration: 0.25 }}
                className="mt-3 overflow-hidden border border-ivory/16 bg-noir/55"
              >
                <div className="aspect-[16/10] w-full overflow-hidden">
                  <img
                    src={withBasePath(activeStep.imageMobile)}
                    alt={activeStep.title}
                    width={800}
                    height={500}
                    loading="lazy"
                    decoding="async"
                    className="h-full w-full object-cover"
                  />
                </div>
                <div className="p-5">
                  <p className="text-[10px] font-medium uppercase tracking-[0.22em] text-sand">
                    {activeStep.meta}
                  </p>
                  <h3 className="mt-1.5 font-serif text-[26px] font-normal leading-tight text-ivory">
                    {activeStep.title}
                  </h3>
                  <p className="mt-2 text-[14px] leading-[1.6] text-ivory/82">
                    {activeStep.description}
                  </p>
                </div>
              </m.div>
            </AnimatePresence>
          </div>
        </div>
      </section>

      {/* =====================================================================
          АКТ III: Интерактивный «Вкусовой навигатор дня» на базе реального меню
         ===================================================================== */}
      <section
        aria-label="Подбор вкуса NOIR"
        className="border-t border-espresso/12 bg-ivory px-5 py-16 sm:px-8 md:px-12 lg:px-14 lg:py-24 xl:px-20"
      >
        <div className="mx-auto max-w-[1440px]">
          <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
            <div>
              <p className="text-[10.5px] font-medium uppercase tracking-[0.26em] text-mocha-ink">
                Кураторская подборка
              </p>
              <h2 className="mt-2 font-serif text-[clamp(2rem,4.5vw,3.5rem)] font-normal leading-[1.04] tracking-[-0.02em] text-noir">
                Вкусовой <span className="italic text-espresso">навигатор.</span>
              </h2>
            </div>
            <p className="max-w-[42ch] text-[14.5px] leading-[1.6] text-espresso/80">
              Выберите настроение момента — система подберёт четыре актуальные позиции из нашей карты с ценами и описанием.
            </p>
          </div>

          <div className="mt-7 flex gap-2 overflow-x-auto no-scrollbar pb-2">
            {MOOD_PROFILES.map((mood) => {
              const active = activeMood === mood.id;
              return (
                <button
                  key={mood.id}
                  type="button"
                  onClick={() => setActiveMood(mood.id)}
                  className={`relative shrink-0 cursor-pointer border px-4 py-2.5 text-[11px] font-medium uppercase tracking-[0.15em] transition-colors ${
                    active
                      ? "border-noir text-ivory"
                      : "border-espresso/18 bg-sand/25 text-espresso hover:border-espresso/45"
                  }`}
                >
                  {active && (
                    <m.span
                      layoutId={reduceMotion ? undefined : "homeMoodPill"}
                      transition={{ duration: 0.28, ease: EASE_NOIR }}
                      className="absolute inset-0 bg-noir"
                    />
                  )}
                  <span className="relative z-10">{mood.label}</span>
                </button>
              );
            })}
          </div>

          <p className="mt-3 text-[13px] text-mocha-ink">{currentMoodMeta.subtitle}</p>

          <AnimatePresence mode="wait">
            <m.div
              key={activeMood}
              initial={reduceMotion ? false : { opacity: 0.15, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduceMotion ? undefined : { opacity: 0.15, y: -6 }}
              transition={{ duration: 0.28, ease: EASE_NOIR }}
              className="mt-6 grid grid-cols-1 gap-5 min-[360px]:grid-cols-2 lg:grid-cols-4"
            >
              {curatedProducts.map((product, idx) => {
                const defVar =
                  product.variants.find((v) => v.isDefault) ?? product.variants[0];
                const finalPrice = defVar?.finalPriceRub ?? product.basePriceRub;
                const origPrice = defVar?.priceRub ?? product.basePriceRub;
                const hasDiscount = Boolean(defVar?.hasDiscount && finalPrice < origPrice);

                return (
                  <m.article
                    key={product.id}
                    initial={reduceMotion ? false : { opacity: 0.3, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.32, delay: idx * 0.045, ease: EASE_NOIR }}
                    whileHover={reduceMotion ? undefined : { y: -4 }}
                    className="group border border-espresso/12 bg-white/55 transition-shadow hover:shadow-[0_18px_40px_-24px_rgba(32,20,14,0.22)]"
                  >
                    <Link href={`/menu/${product.slug}`} className="block p-3.5 sm:p-4">
                      <div className="relative aspect-[4/3] w-full overflow-hidden border border-espresso/10 bg-sand/45">
                        <img
                          src={withBasePath(product.imageUrl)}
                          alt={product.name}
                          width={720}
                          height={540}
                          loading="lazy"
                          decoding="async"
                          style={{
                            objectPosition: `${product.imageFocusX}% ${product.imageFocusY}%`,
                          }}
                          className="h-full w-full object-cover transition-transform duration-700 [transition-timing-function:var(--ease-noir)] group-hover:scale-[1.05]"
                        />
                        {hasDiscount && (
                          <span className="absolute top-2 left-2 bg-espresso px-2 py-0.5 text-[9.5px] font-medium uppercase tracking-[0.14em] text-ivory">
                            Акция
                          </span>
                        )}
                      </div>

                      <div className="mt-3 flex items-baseline justify-between gap-2">
                        <span className="truncate text-[9.5px] font-medium uppercase tracking-[0.16em] text-mocha-ink">
                          {product.categoryName}
                        </span>
                        <span className="shrink-0 text-[10.5px] text-espresso/75">
                          {defVar?.label ?? product.defaultUnitLabel}
                        </span>
                      </div>

                      <h3 className="mt-1 font-serif text-[21px] font-normal leading-tight text-noir group-hover:text-espresso">
                        {product.name}
                      </h3>

                      <div className="mt-3 flex items-baseline justify-between border-t border-espresso/10 pt-2.5">
                        <div className="flex items-baseline gap-2">
                          <span className="text-[14.5px] font-medium text-noir">
                            {finalPrice} ₽
                          </span>
                          {hasDiscount && (
                            <span className="text-[12px] text-espresso/65 line-through">
                              {origPrice} ₽
                            </span>
                          )}
                        </div>
                        <span className="text-[10.5px] font-medium uppercase tracking-[0.16em] text-mocha-ink transition-transform duration-300 group-hover:translate-x-1">
                          Выбрать →
                        </span>
                      </div>
                    </Link>
                  </m.article>
                );
              })}
            </m.div>
          </AnimatePresence>
        </div>
      </section>

      {/* =====================================================================
          АКТ IV: Бегущая editorial-лента NOIR
         ===================================================================== */}
      <div
        aria-hidden="true"
        className="noir-marquee-wrap overflow-hidden border-y border-espresso/12 bg-sand/35 py-3.5"
      >
        <div className="noir-marquee-track flex items-center gap-10 text-[11px] font-medium uppercase tracking-[0.26em] text-espresso/78">
          {[...MARQUEE_ITEMS, ...MARQUEE_ITEMS].map((item, idx) => (
            <span key={idx} className="inline-flex shrink-0 items-center gap-10">
              <span>{item}</span>
              <span className="h-1.5 w-1.5 rounded-full bg-mocha" />
            </span>
          ))}
        </div>
      </div>

      {/* =====================================================================
          БЛОК АКЦИИ (показывается только при наличии активной акции)
         ===================================================================== */}
      {homePromotion && (
        <section
          aria-label="Актуальное предложение сезона"
          className="bg-ivory px-5 pt-16 sm:px-8 md:px-12 lg:px-14 lg:pt-24 xl:px-20"
        >
          <m.div
            initial={reduceMotion ? false : { opacity: 0.94, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.45, ease: EASE_NOIR }}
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
          ЛАКОНИЧНОЕ ПРИГЛАШЕНИЕ В РАЗДЕЛЫ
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
