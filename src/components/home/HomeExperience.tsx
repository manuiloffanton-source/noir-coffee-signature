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
import { useEffect, useRef, useState } from "react";
import { MagneticButton } from "@/components/home/MagneticButton";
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
  products?: PublicProductDTO[];
  settings: SiteSettingsRecord;
}

const EASE_NOIR: [number, number, number, number] = [0.22, 1, 0.36, 1];

const HERO_SCENES = [
  {
    id: "morning-cup",
    chip: "01 · Утро",
    tag: "ФИРМЕННЫЙ КАПУЧИНО",
    detail: "Спешелти эспрессо · Микропена 62 °C",
    desktopWebp: "/images/hero/hero-cappuccino-desktop.webp",
    desktopWebpSrcSet:
      "/images/hero/hero-cappuccino-desktop-1024.webp 1024w, /images/hero/hero-cappuccino-desktop.webp 1680w",
    desktopAvifSrcSet:
      "/images/hero/hero-cappuccino-desktop-1024.avif 1024w, /images/hero/hero-cappuccino-desktop-1680.avif 1680w",
    mobileWebp: "/images/hero/hero-cappuccino-mobile.webp",
    mobileAvifSrcSet:
      "/images/hero/hero-cappuccino-mobile-640.avif 640w, /images/hero/hero-cappuccino-mobile-828.avif 828w",
    alt: "Капучино с латте-артом в керамической чашке на блюдце в направленном утреннем свете",
  },
  {
    id: "extraction",
    chip: "02 · Экстракция",
    tag: "РУЧНОЙ ПРОЛИВ",
    detail: "93 °C · 28 сек · Точный баланс вкуса",
    desktopWebp: "/images/editorial/extraction-desktop.webp",
    desktopWebpSrcSet: "",
    desktopAvifSrcSet: "/images/editorial/extraction-desktop.avif",
    mobileWebp: "/images/editorial/extraction-mobile.webp",
    mobileAvifSrcSet: "/images/editorial/extraction-mobile.avif",
    alt: "Ручной пролив и экстракция спешелти кофе в баре NOIR",
  },
  {
    id: "interior",
    chip: "03 · Зал",
    tag: "ПРОСТРАНСТВО ТИШИНЫ",
    detail: "Травертин · Тёплый дуб · Керамика",
    desktopWebp: "/images/space/space-bar.webp",
    desktopWebpSrcSet: "",
    desktopAvifSrcSet: "",
    mobileWebp: "/images/space/space-bar.webp",
    mobileAvifSrcSet: "",
    alt: "Эспрессо-бар и интерьер кофейни NOIR COFFEE",
  },
] as const;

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

const DAY_RHYTHMS = [
  {
    id: "morning",
    time: "08:00 · Утро",
    title: "Первые лучи и тихий старт дня",
    description:
      "Солнечные блики ложатся на тёплый травертин, в баре прогревается первая пара эспрессо-машины, а воздух наполняется ароматом свежемолотого зерна и сдобной выпечки.",
    atmosphere: "Солнечный свет · Тишина",
    sound: "Тёплый винил и шелест газет",
    seating: "Утренние столики у окна",
    image: "/images/space/space-lounge.webp",
  },
  {
    id: "day",
    time: "13:00 · День",
    title: "Живой ритм эспрессо-бара",
    description:
      "Момент для короткой паузы в середине дня, диалога с бариста у контактной стойки и сосредоточенной работы за длинным дубовым столом.",
    atmosphere: "Динамика · Контактный бар",
    sound: "Ритм экстракции и мягкий джаз",
    seating: "Высокая стойка и дубовый стол",
    image: "/images/space/space-bar.webp",
  },
  {
    id: "evening",
    time: "18:00 · Вечер",
    title: "Камерный свет и глубокое тепло",
    description:
      "Тёплая архитектурная подсветка вырисовывает фактуру камня и дерева, сбавляя скорость города до спокойного вечернего разговора.",
    atmosphere: "Камерный свет · Уют",
    sound: "Спокойный эмбиент · Без спешки",
    seating: "Мягкая лаунж-зона",
    image: "/images/space/space-evening.webp",
  },
] as const;

const MARQUEE_ITEMS = [
  "СВЕЖАЯ ОБЖАРКА ЕЖЕНЕДЕЛЬНО",
  "РУЧНАЯ ЭКСТРАКЦИЯ V60 & ЭСПРЕССО",
  "АРТИЗАНАЛЬНАЯ КЕРАМИКА",
  "ТРАВЕРТИН · ТЁПЛЫЙ ДУБ · УТРЕННИЙ СВЕТ",
  "NOIR COFFEE · SIGNATURE EDITION",
];

function SplitWords({
  text,
  baseDelay = 0,
  className = "",
}: {
  text: string;
  baseDelay?: number;
  className?: string;
}) {
  const reduceMotion = useReducedMotion();
  const words = text.trim().split(/\s+/);

  return (
    <span className={className}>
      {words.map((word, idx) => (
        <span
          key={`${word}-${idx}`}
          className="inline-block overflow-hidden align-bottom pb-[0.06em]"
        >
          <m.span
            initial={reduceMotion ? false : { y: "110%", rotate: 2.2 }}
            animate={{ y: "0%", rotate: 0 }}
            transition={{
              duration: 0.68,
              delay: baseDelay + idx * 0.07,
              ease: EASE_NOIR,
            }}
            className="inline-block will-change-transform"
          >
            {word}
            {idx < words.length - 1 ? "\u00A0" : ""}
          </m.span>
        </span>
      ))}
    </span>
  );
}

/**
 * Главная страница NOIR COFFEE — Signature Edition (чистая интерактивная визитка кофейни).
 * - Акт I: Динамичный Hero с пословным масочным раскрытием, магнитной кнопкой,
 *   многослойным 3D-параллаксом и переключателем 3 атмосферных кадров прямо на первом экране.
 * - Акт II: Полноширинный кадр «Обычный день. Необыкновенный вкус.» со свободным скролл-параллаксом
 *   и интерактивным свечением (без sticky-залипания).
 * - Акт III: Интерактивные «Три ритуала NOIR» (аккордеон на Desktop + drag-свайп на Mobile).
 * - Акт IV: Интерактивная визитка «Ритм дня в NOIR» (08:00 Утро / 13:00 День / 18:00 Вечер).
 * - Акт V: Безостановочная лента marquee, сезонная акция (если активна) и приглашение с магнитными кнопками.
 */
export function HomeExperience({
  content: initialContent,
  homePromotion: initialPromo,
  settings: initialSettings,
}: HomeExperienceProps) {
  const [content, setContent] = useState(initialContent);
  const [homePromotion, setHomePromotion] = useState(initialPromo);
  const [settings, setSettings] = useState(initialSettings);

  const [heroSceneIdx, setHeroSceneIdx] = useState(0);
  const [activeRitual, setActiveRitual] = useState(0);
  const [activeRhythm, setActiveRhythm] = useState(0);
  const [glarePos, setGlarePos] = useState({ x: 50, y: 45 });
  const [act2Glow, setAct2Glow] = useState({ x: 50, y: 50 });

  const reduceMotion = useReducedMotion();
  const act2Ref = useRef<HTMLElement | null>(null);

  // Живая синхронизация текстов и акций из браузерной CMS на GitHub Pages
  useEffect(() => {
    if (!IS_STATIC_EXPORT) return;
    const sync = () => {
      const next = getStaticPublicHome();
      setContent(next.home);
      setHomePromotion(next.homePromotion);
      setSettings(next.settings);
    };
    sync();
    window.addEventListener(STATIC_CMS_EVENT, sync);
    return () => window.removeEventListener(STATIC_CMS_EVENT, sync);
  }, []);

  // Многослойный 3D-параллакс для правого кадра Hero на Desktop
  const rawPx = useMotionValue(0);
  const rawPy = useMotionValue(0);
  const rawRx = useMotionValue(0);
  const rawRy = useMotionValue(0);
  const springCfg = { stiffness: 120, damping: 22 };

  const photoX = useSpring(rawPx, springCfg);
  const photoY = useSpring(rawPy, springCfg);
  const tiltX = useSpring(rawRx, springCfg);
  const tiltY = useSpring(rawRy, springCfg);
  const badgeX = useTransform(photoX, (v) => v * -1.15);
  const badgeY = useTransform(photoY, (v) => v * -1.15);
  const frameX = useTransform(photoX, (v) => v * 0.45);
  const frameY = useTransform(photoY, (v) => v * 0.45);

  function handleHeroPointerMove(e: React.PointerEvent<HTMLDivElement>) {
    if (reduceMotion || e.pointerType === "touch") return;
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    rawPx.set(-nx * 20);
    rawPy.set(-ny * 16);
    rawRx.set(ny * -5);
    rawRy.set(nx * 6);
    setGlarePos({
      x: Math.round(((e.clientX - rect.left) / rect.width) * 100),
      y: Math.round(((e.clientY - rect.top) / rect.height) * 100),
    });
  }

  function handleHeroPointerLeave() {
    rawPx.set(0);
    rawPy.set(0);
    rawRx.set(0);
    rawRy.set(0);
    setGlarePos({ x: 50, y: 45 });
  }

  // Акт II: свободный неблокирующий параллакс фонового кадра
  const { scrollYProgress: act2Scroll } = useScroll({
    target: act2Ref,
    offset: ["start end", "end start"],
  });
  const act2BgY = useTransform(act2Scroll, [0, 1], [-28, 28]);
  const act2BgScale = useTransform(act2Scroll, [0, 0.5, 1], [1.1, 1.04, 1.01]);

  function handleAct2Move(e: React.PointerEvent<HTMLElement>) {
    if (reduceMotion || e.pointerType === "touch") return;
    const rect = e.currentTarget.getBoundingClientRect();
    setAct2Glow({
      x: Math.round(((e.clientX - rect.left) / rect.width) * 100),
      y: Math.round(((e.clientY - rect.top) / rect.height) * 100),
    });
  }

  const currentHeroScene = HERO_SCENES[heroSceneIdx] ?? HERO_SCENES[0];
  const activeStep = RITUAL_STEPS[activeRitual] ?? RITUAL_STEPS[0];
  const currentRhythm = DAY_RHYTHMS[activeRhythm] ?? DAY_RHYTHMS[0];

  const activeAccentClass =
    homePromotion?.accentTone === "mocha"
      ? "bg-sand/55 border-espresso/16 text-noir"
      : homePromotion?.accentTone === "noir"
        ? "bg-noir border-noir text-ivory"
        : "bg-espresso border-espresso text-ivory";

  function cycleRitual(dir: 1 | -1) {
    setActiveRitual((prev) => (prev + dir + RITUAL_STEPS.length) % RITUAL_STEPS.length);
  }

  return (
    <main id="hero" className="relative bg-ivory text-noir">
      {/* =====================================================================
          АКТ I: DESKTOP HERO (>= 1024px) — каскад слов, 3D-слои, смена сцен, магнит
         ===================================================================== */}
      <section
        aria-label="Первый экран NOIR COFFEE"
        className="hero-shell relative hidden w-full overflow-hidden bg-ivory pt-[76px] lg:flex"
      >
        <div className="relative z-10 flex w-[45%] shrink-0 flex-col justify-between px-12 pt-10 pb-8 xl:px-16">
          <div className="my-auto">
            <m.div
              initial={reduceMotion ? false : { opacity: 0.9, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, ease: EASE_NOIR }}
              className="mb-7 flex items-center gap-3"
            >
              <span className="relative flex h-2 w-2" aria-hidden="true">
                {!reduceMotion && (
                  <m.span
                    animate={{ scale: [1, 1.9, 1], opacity: [0.65, 0, 0.65] }}
                    transition={{ repeat: Infinity, duration: 2.4, ease: "easeInOut" }}
                    className="absolute inset-0 rounded-full bg-mocha"
                  />
                )}
                <span className="relative h-2 w-2 rounded-full bg-mocha" />
              </span>
              <m.span
                initial={reduceMotion ? false : { scaleX: 0 }}
                animate={{ scaleX: 1 }}
                transition={{ duration: 0.65, ease: EASE_NOIR, delay: 0.08 }}
                className="h-px w-8 origin-left bg-mocha/70"
                aria-hidden="true"
              />
              <span className="text-[11px] font-medium uppercase tracking-[0.26em] text-mocha-ink">
                {content.heroEyebrow}
              </span>
            </m.div>

            <h1 className="font-serif text-[clamp(3.3rem,4.7vw,5rem)] font-normal leading-[0.98] tracking-[-0.025em] text-noir">
              <span className="block whitespace-nowrap">
                <SplitWords text={content.heroTitleLine1} baseDelay={0.04} />
              </span>
              <span className="block italic text-espresso">
                <SplitWords text={content.heroTitleLine2} baseDelay={0.18} />
              </span>
            </h1>

            <m.p
              initial={reduceMotion ? false : { opacity: 0.01, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, ease: EASE_NOIR, delay: 0.34 }}
              className="mt-7 max-w-[33ch] text-[15.5px] leading-[1.64] text-espresso/85"
            >
              {content.heroSubtitle}
            </m.p>

            <m.div
              initial={reduceMotion ? false : { opacity: 0.01, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, ease: EASE_NOIR, delay: 0.42 }}
              className="mt-8 flex flex-wrap items-center gap-5"
            >
              <MagneticButton>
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
              </MagneticButton>

              <Link
                href="/about"
                className="inline-flex min-h-[44px] items-center border-b border-espresso/28 pb-0.5 text-[11px] font-medium uppercase tracking-[0.2em] text-espresso transition-colors hover:border-noir hover:text-noir"
              >
                О пространстве
              </Link>
            </m.div>
          </div>

          <div className="flex items-center justify-between gap-4 border-t border-espresso/12 pt-5 text-[11px] uppercase tracking-[0.18em] text-espresso/65">
            <span>{content.heroFootnoteLeft}</span>
            <div className="flex items-center gap-3">
              <span
                className="relative h-4 w-[1px] overflow-hidden bg-espresso/20"
                aria-hidden="true"
              >
                {!reduceMotion && (
                  <m.span
                    animate={{ y: ["-100%", "100%"] }}
                    transition={{ repeat: Infinity, duration: 1.7, ease: "easeInOut" }}
                    className="absolute inset-x-0 top-0 h-2 bg-mocha"
                  />
                )}
              </span>
              <span>{settings.hours.replace("Ежедневно · ", "")}</span>
            </div>
          </div>
        </div>

        {/* Правый многослойный интерактивный кадр с 3D-наклоном, бликом и сменой сцен */}
        <div
          onPointerMove={handleHeroPointerMove}
          onPointerLeave={handleHeroPointerLeave}
          style={{ perspective: 1200 }}
          className="relative flex-1 overflow-hidden border-l border-espresso/12 bg-sand"
        >
          <AnimatePresence mode="wait" initial={false}>
            <m.div
              key={currentHeroScene.id}
              initial={reduceMotion ? false : { opacity: 0.3, scale: 1.07 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={reduceMotion ? undefined : { opacity: 0.25, scale: 0.99 }}
              transition={{ duration: 0.5, ease: EASE_NOIR }}
              style={
                reduceMotion
                  ? undefined
                  : { x: photoX, y: photoY, rotateX: tiltX, rotateY: tiltY }
              }
              className="h-full w-full will-change-transform"
            >
              <picture className="block h-full w-full">
                {currentHeroScene.desktopAvifSrcSet && (
                  <source
                    type="image/avif"
                    srcSet={withBasePathSrcSet(currentHeroScene.desktopAvifSrcSet)}
                    sizes="55vw"
                  />
                )}
                {currentHeroScene.desktopWebpSrcSet && (
                  <source
                    type="image/webp"
                    srcSet={withBasePathSrcSet(currentHeroScene.desktopWebpSrcSet)}
                    sizes="55vw"
                  />
                )}
                <img
                  src={withBasePath(currentHeroScene.desktopWebp)}
                  width={1680}
                  height={1120}
                  alt={currentHeroScene.alt}
                  fetchPriority="high"
                  decoding="async"
                  className="h-full w-full scale-[1.04] object-cover object-center"
                />
              </picture>
            </m.div>
          </AnimatePresence>

          {/* Декоративный параллакс-слой внутренней тонкой рамки */}
          {!reduceMotion && (
            <m.div
              aria-hidden="true"
              style={{ x: frameX, y: frameY }}
              className="pointer-events-none absolute inset-6 border border-ivory/22"
            />
          )}

          {/* Интерактивный световой блик за курсором */}
          {!reduceMotion && (
            <div
              aria-hidden="true"
              style={{
                background: `radial-gradient(circle 360px at ${glarePos.x}% ${glarePos.y}%, rgba(255,248,236,0.2), transparent 72%)`,
              }}
              className="pointer-events-none absolute inset-0"
            />
          )}

          {/* Плавающая editorial-плашка в глубине кадра (движется в противофазе) */}
          <m.div
            style={reduceMotion ? undefined : { x: badgeX, y: badgeY }}
            className="pointer-events-none absolute bottom-16 left-8 z-20 hidden max-w-[260px] border border-ivory/35 bg-noir/72 px-4 py-3 text-ivory backdrop-blur-md xl:block"
          >
            <p className="text-[9.5px] font-medium uppercase tracking-[0.24em] text-sand">
              {currentHeroScene.tag}
            </p>
            <p className="mt-1 text-[12px] text-ivory/90">{currentHeroScene.detail}</p>
          </m.div>

          {/* Интерактивный переключатель 3 атмосферных сцен визитки */}
          <div
            role="tablist"
            aria-label="Сцены первого экрана"
            className="absolute right-6 bottom-6 left-6 z-20 flex flex-wrap items-center justify-end gap-2"
          >
            {HERO_SCENES.map((scene, idx) => {
              const active = idx === heroSceneIdx;
              return (
                <button
                  key={scene.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setHeroSceneIdx(idx)}
                  className={`relative cursor-pointer border px-3.5 py-2 text-[10.5px] font-medium uppercase tracking-[0.16em] backdrop-blur-md transition-colors ${
                    active
                      ? "border-ivory text-noir"
                      : "border-ivory/35 bg-noir/45 text-ivory/90 hover:bg-noir/70"
                  }`}
                >
                  {active && (
                    <m.span
                      layoutId={reduceMotion ? undefined : "heroSceneDesktopPill"}
                      transition={{ duration: 0.28, ease: EASE_NOIR }}
                      className="absolute inset-0 bg-ivory"
                    />
                  )}
                  <span className="relative z-10">{scene.chip}</span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* =====================================================================
          АКТ I: MOBILE HERO (< 1024px) — первый экран полностью в 100svh + смена сцен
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
            <span className="block whitespace-nowrap">
              <SplitWords text={content.heroTitleLine1} baseDelay={0.02} />
            </span>
            <span className="block italic text-espresso">
              <SplitWords text={content.heroTitleLine2} baseDelay={0.14} />
            </span>
          </h1>
        </div>

        <div className="relative min-h-[235px] flex-1 overflow-hidden border-y border-espresso/12 bg-sand md:mx-12 md:border">
          <AnimatePresence mode="wait" initial={false}>
            <m.div
              key={currentHeroScene.id}
              initial={reduceMotion ? false : { opacity: 0.3, scale: 1.06 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={reduceMotion ? undefined : { opacity: 0.25 }}
              transition={{ duration: 0.42, ease: EASE_NOIR }}
              className="absolute inset-0 h-full w-full"
            >
              <picture className="absolute inset-0 block h-full w-full">
                {currentHeroScene.mobileAvifSrcSet && (
                  <source
                    type="image/avif"
                    srcSet={withBasePathSrcSet(currentHeroScene.mobileAvifSrcSet)}
                    sizes="100vw"
                  />
                )}
                <img
                  src={withBasePath(currentHeroScene.mobileWebp)}
                  width={1080}
                  height={1860}
                  alt={currentHeroScene.alt}
                  fetchPriority="high"
                  decoding="sync"
                  className="h-full w-full object-cover object-center"
                />
              </picture>
            </m.div>
          </AnimatePresence>

          {/* Компактный переключатель сцен поверх нижней кромки мобильного фото */}
          <div className="absolute inset-x-3 bottom-2.5 z-10 flex justify-center gap-1.5">
            {HERO_SCENES.map((scene, idx) => {
              const active = idx === heroSceneIdx;
              return (
                <button
                  key={scene.id}
                  type="button"
                  onClick={() => setHeroSceneIdx(idx)}
                  className={`relative cursor-pointer border px-2.5 py-1 text-[9.5px] font-medium uppercase tracking-[0.12em] backdrop-blur-md transition-colors ${
                    active
                      ? "border-ivory bg-ivory text-noir"
                      : "border-ivory/40 bg-noir/45 text-ivory/95"
                  }`}
                >
                  {scene.chip}
                </button>
              );
            })}
          </div>
        </div>

        <div className="px-5 pt-4 pb-6 sm:px-8 md:px-12 md:pt-6 md:pb-9">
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
          АКТ II: Полноширинный кадр «Обычный день. Необыкновенный вкус.»
          (свободный неблокирующий параллакс + живое свечение курсора, без sticky)
         ===================================================================== */}
      <section
        ref={act2Ref}
        onPointerMove={handleAct2Move}
        aria-label="Ритуал тишины NOIR"
        className="relative flex min-h-[68svh] w-full items-center justify-center overflow-hidden bg-espresso text-ivory lg:min-h-[82svh]"
      >
        <m.div
          style={reduceMotion ? undefined : { y: act2BgY, scale: act2BgScale }}
          className="absolute inset-0 overflow-hidden bg-noir will-change-transform"
        >
          <img
            src={withBasePath(content.storyImageUrl)}
            alt=""
            width={1080}
            height={1446}
            loading="lazy"
            decoding="async"
            className="h-full w-full object-cover object-center"
          />
          <div aria-hidden="true" className="absolute inset-0 bg-noir/55" />
          {!reduceMotion && (
            <div
              aria-hidden="true"
              style={{
                background: `radial-gradient(circle 420px at ${act2Glow.x}% ${act2Glow.y}%, rgba(214,193,167,0.14), transparent 72%)`,
              }}
              className="pointer-events-none absolute inset-0"
            />
          )}
        </m.div>

        <m.div
          initial={reduceMotion ? false : { opacity: 0.92, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.6, ease: EASE_NOIR }}
          className="relative z-10 mx-auto max-w-[920px] px-6 py-20 text-center sm:px-10"
        >
          <p className="text-[11px] font-medium uppercase tracking-[0.34em] text-sand">
            {content.storyEyebrow}
          </p>
          <p className="mt-4 font-serif text-[clamp(2.6rem,5.8vw,5.4rem)] font-normal leading-[0.98] tracking-[-0.025em] text-ivory">
            {content.storyTitleLine1}{" "}
            <span className="block italic text-sand">{content.storyTitleLine2}</span>
          </p>
          <m.div
            initial={reduceMotion ? false : { scaleX: 0 }}
            whileInView={{ scaleX: 1 }}
            viewport={{ once: true, amount: 0.3 }}
            transition={{ duration: 0.7, ease: EASE_NOIR, delay: 0.1 }}
            className="mx-auto mt-7 h-px w-48 origin-center bg-ivory/45"
            aria-hidden="true"
          />
          <div className="mt-5 flex flex-wrap items-center justify-center gap-4 text-[11px] uppercase tracking-[0.24em] text-ivory/75 sm:gap-8">
            <span>{content.storyCaptionLeft}</span>
            <span>·</span>
            <span>{content.storyCaptionRight}</span>
          </div>
        </m.div>
      </section>

      {/* =====================================================================
          АКТ III: Интерактивные «Три ритуала NOIR» (аккордеон Desktop + drag-свайп Mobile)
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
              Наведите или нажмите на этап, чтобы раскрыть подход NOIR к зерну, экстракции и архитектуре пространства.
            </p>
          </div>

          {/* Desktop: 3 горизонтально раскрывающиеся панели с layout spring */}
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

          {/* Mobile: тактильные табы + горизонтальный свайп пальцем */}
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
                        ? "border-sand text-noir"
                        : "border-ivory/20 bg-noir/40 text-ivory/82"
                    }`}
                  >
                    {active && (
                      <m.span
                        layoutId={reduceMotion ? undefined : "mobileRitualPill"}
                        transition={{ duration: 0.25, ease: EASE_NOIR }}
                        className="absolute inset-0 bg-sand"
                      />
                    )}
                    <span className="relative z-10">
                      {step.number} · {step.label}
                    </span>
                  </button>
                );
              })}
            </div>

            <AnimatePresence mode="wait">
              <m.div
                key={activeStep.id}
                drag={reduceMotion ? false : "x"}
                dragConstraints={{ left: 0, right: 0 }}
                dragElastic={0.18}
                onDragEnd={(_e, info) => {
                  if (info.offset.x < -55) cycleRitual(1);
                  else if (info.offset.x > 55) cycleRitual(-1);
                }}
                initial={reduceMotion ? false : { opacity: 0.25, x: 16 }}
                animate={{ opacity: 1, x: 0 }}
                exit={reduceMotion ? undefined : { opacity: 0.25, x: -16 }}
                transition={{ duration: 0.26, ease: EASE_NOIR }}
                className="mt-3 overflow-hidden border border-ivory/16 bg-noir/55 touch-pan-y"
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
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-[10px] font-medium uppercase tracking-[0.22em] text-sand">
                      {activeStep.meta}
                    </p>
                    <div className="flex gap-1.5">
                      <button
                        type="button"
                        aria-label="Предыдущий ритуал"
                        onClick={() => cycleRitual(-1)}
                        className="h-7 w-7 border border-ivory/25 text-xs text-ivory/90"
                      >
                        ←
                      </button>
                      <button
                        type="button"
                        aria-label="Следующий ритуал"
                        onClick={() => cycleRitual(1)}
                        className="h-7 w-7 border border-ivory/25 text-xs text-ivory/90"
                      >
                        →
                      </button>
                    </div>
                  </div>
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
          АКТ IV: Интерактивная визитка атмосферы «Ритм дня в NOIR» (без меню)
         ===================================================================== */}
      <section
        aria-label="Ритм дня и атмосфера кофейни NOIR"
        className="border-t border-espresso/12 bg-ivory px-5 py-16 sm:px-8 md:px-12 lg:px-14 lg:py-24 xl:px-20"
      >
        <div className="mx-auto max-w-[1440px]">
          <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
            <div>
              <p className="text-[10.5px] font-medium uppercase tracking-[0.26em] text-mocha-ink">
                Атмосфера пространства
              </p>
              <h2 className="mt-2 font-serif text-[clamp(2rem,4.5vw,3.5rem)] font-normal leading-[1.04] tracking-[-0.02em] text-noir">
                Ритм дня <span className="italic text-espresso">в NOIR.</span>
              </h2>
            </div>

            <div
              role="tablist"
              aria-label="Время суток в кофейне"
              className="flex flex-wrap gap-2"
            >
              {DAY_RHYTHMS.map((rhythm, idx) => {
                const active = activeRhythm === idx;
                return (
                  <button
                    key={rhythm.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setActiveRhythm(idx)}
                    className={`relative cursor-pointer border px-4 py-2.5 text-[11px] font-medium uppercase tracking-[0.16em] transition-colors ${
                      active
                        ? "border-noir text-ivory"
                        : "border-espresso/18 bg-sand/25 text-espresso hover:border-espresso/45"
                    }`}
                  >
                    {active && (
                      <m.span
                        layoutId={reduceMotion ? undefined : "dayRhythmPill"}
                        transition={{ duration: 0.28, ease: EASE_NOIR }}
                        className="absolute inset-0 bg-noir"
                      />
                    )}
                    <span className="relative z-10">{rhythm.time}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <AnimatePresence mode="wait">
            <m.div
              key={currentRhythm.id}
              initial={reduceMotion ? false : { opacity: 0.2, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduceMotion ? undefined : { opacity: 0.2, y: -8 }}
              transition={{ duration: 0.34, ease: EASE_NOIR }}
              className="mt-8 grid grid-cols-1 overflow-hidden border border-espresso/14 bg-white/60 lg:grid-cols-[1.15fr_0.85fr]"
            >
              <div className="relative aspect-[16/10] w-full overflow-hidden bg-sand/40 lg:aspect-auto lg:min-h-[420px]">
                <m.img
                  key={currentRhythm.image}
                  initial={reduceMotion ? false : { scale: 1.06 }}
                  animate={{ scale: 1 }}
                  transition={{ duration: 0.75, ease: EASE_NOIR }}
                  src={withBasePath(currentRhythm.image)}
                  alt={currentRhythm.title}
                  width={1200}
                  height={800}
                  loading="lazy"
                  decoding="async"
                  className="h-full w-full object-cover"
                />
              </div>

              <div className="flex flex-col justify-between p-6 sm:p-10 lg:p-12">
                <div>
                  <span className="text-[10.5px] font-medium uppercase tracking-[0.24em] text-mocha-ink">
                    {currentRhythm.time}
                  </span>
                  <h3 className="mt-3 font-serif text-[clamp(1.8rem,3.4vw,2.7rem)] font-normal leading-[1.08] text-noir">
                    {currentRhythm.title}
                  </h3>
                  <p className="mt-4 text-[15px] leading-[1.68] text-espresso/85">
                    {currentRhythm.description}
                  </p>
                </div>

                <dl className="mt-8 grid grid-cols-1 gap-4 border-t border-espresso/12 pt-6 sm:grid-cols-3">
                  <div>
                    <dt className="text-[10px] uppercase tracking-[0.18em] text-mocha-ink">
                      Свет и ритм
                    </dt>
                    <dd className="mt-1 text-[13px] font-medium text-noir">
                      {currentRhythm.atmosphere}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[10px] uppercase tracking-[0.18em] text-mocha-ink">
                      Звук
                    </dt>
                    <dd className="mt-1 text-[13px] font-medium text-noir">
                      {currentRhythm.sound}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[10px] uppercase tracking-[0.18em] text-mocha-ink">
                      Посадка
                    </dt>
                    <dd className="mt-1 text-[13px] font-medium text-noir">
                      {currentRhythm.seating}
                    </dd>
                  </div>
                </dl>
              </div>
            </m.div>
          </AnimatePresence>
        </div>
      </section>

      {/* =====================================================================
          АКТ V: Безостановочная бегущая editorial-лента NOIR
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
            className={`group mx-auto grid max-w-[1440px] grid-cols-1 overflow-hidden border lg:grid-cols-[1.15fr_0.85fr] ${activeAccentClass}`}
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
                  className="h-full w-full object-cover object-center transition-transform duration-700 [transition-timing-function:var(--ease-noir)] group-hover:scale-[1.04]"
                />
              </div>
            )}
          </m.div>
        </section>
      )}

      {/* =====================================================================
          ЛАКОНИЧНОЕ ПРИГЛАШЕНИЕ В РАЗДЕЛЫ с магнитной кнопкой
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
            <MagneticButton>
              <Link
                href="/menu"
                className="noir-cta inline-flex min-h-[52px] w-full items-center justify-center gap-4 bg-noir px-8 text-[11px] font-medium uppercase tracking-[0.2em] text-ivory sm:w-auto"
              >
                <span>Открыть меню</span>
                <span aria-hidden="true">→</span>
              </Link>
            </MagneticButton>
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
