"use client";

import Link from "next/link";
import {
  AnimatePresence,
  m,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from "motion/react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { withBasePath, withBasePathSrcSet } from "@/lib/assets";
import type {
  HomePageContent,
  PromotionRecord,
  PublicProductDTO,
  SiteSettingsRecord,
} from "@/lib/db/types";
import {
  IS_STATIC_EXPORT,
  STATIC_CMS_EVENT,
  getStaticPublicHome,
} from "@/lib/staticCmsStore";
import { MagneticButton } from "./MagneticButton";
import {
  ArchitecturalRule,
  ChapterRail,
  HOME_CHAPTERS,
  type HomeChapterItem,
  RevealMaskTitle,
  SectionJumpCurtain,
  SectionScrollTransition,
  SmoothBlockReveal,
  StudioCurtainIntro,
  WipeImageStage,
  type WipeImageData,
} from "./StudioTransitions";

interface HomeExperienceProps {
  content: HomePageContent;
  homePromotion: PromotionRecord | null;
  products?: PublicProductDTO[];
  settings: SiteSettingsRecord;
}

interface HeroSceneItem {
  id: string;
  code: string;
  label: string;
  badgeTitle: string;
  badgeDetail: string;
  desktopSrc: string;
  desktopAvifSrcSet?: string;
  desktopWebpSrcSet?: string;
  mobileSrc: string;
  mobileAvifSrcSet?: string;
  alt: string;
}

interface CraftStepItem {
  id: string;
  num: string;
  title: string;
  subtitle: string;
  description: string;
  metricLabel: string;
  metricValue: string;
  desktopSrc: string;
  mobileSrc: string;
  alt: string;
}

interface DayRhythmItem {
  id: string;
  time: string;
  tabLabel: string;
  headline: string;
  description: string;
  atmosphereNote: string;
  specs: string[];
  imageSrc: string;
  alt: string;
  progress: number;
}

const STUDIO_EASE: [number, number, number, number] = [0.76, 0, 0.24, 1];
const SMOOTH_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

const HERO_DEFAULT_DESKTOP = "/images/hero/hero-cappuccino-desktop.webp";
const HERO_DEFAULT_MOBILE = "/images/hero/hero-cappuccino-mobile.webp";

const RITUAL_STEPS: CraftStepItem[] = [
  {
    id: "roast",
    num: "01",
    title: "Обжарка",
    subtitle: "Светло-средний профиль · Микролоты",
    description:
      "Каждая партия обжаривается небольшими циклами еженедельно, сохраняя природную сладость терруара без лишней горечи.",
    metricLabel: "Профиль",
    metricValue: "City / Omni · 9–11 мин",
    desktopSrc: "/images/editorial/beans-desktop.webp",
    mobileSrc: "/images/editorial/beans-mobile.webp",
    alt: "Свежеобжаренные кофейные зёрна в минималистичной керамике NOIR",
  },
  {
    id: "extraction",
    num: "02",
    title: "Экстракция",
    subtitle: "Вода, температура и время",
    description:
      "Реминерализованная вода 93°C, точный помол и спокойная рука бариста раскрывают чистую текстуру эспрессо и фильтра.",
    metricLabel: "Стандарт",
    metricValue: "93°C · TDS 1.38%",
    desktopSrc: "/images/editorial/extraction-desktop.webp",
    mobileSrc: "/images/editorial/extraction-mobile.webp",
    alt: "Ручная экстракция кофе в керамическом фильтре",
  },
  {
    id: "architecture",
    num: "03",
    title: "Архитектура",
    subtitle: "Травертин, дуб и акустика тишины",
    description:
      "Никакого визуального шума — только честные тактильные поверхности, приглушённый тёплый свет и воздух для мыслей.",
    metricLabel: "Материалы",
    metricValue: "Травертин · Тёмный дуб",
    desktopSrc: "/images/editorial/architecture-desktop.webp",
    mobileSrc: "/images/editorial/architecture-mobile.webp",
    alt: "Архитектурный минималистичный интерьер зала NOIR COFFEE",
  },
];

const DAY_RHYTHMS: DayRhythmItem[] = [
  {
    id: "morning",
    time: "08:00 — 12:00",
    tabLabel: "Утро",
    headline: "Первый свет и тишина у контактного бара",
    description:
      "Утро в NOIR начинается со свежего эспрессо-бленда, тёплой сдобной выпечки из печи и мягкого дневного света на стойке из травертина.",
    atmosphereNote: "Акустика: мягкий винил · темп утра",
    specs: [
      "Свежая фильтр-воронка к открытию",
      "Места у бара с видом на работу бариста",
      "Спокойный свет для утренних заметок",
    ],
    imageSrc: "/images/space/space-bar.webp",
    alt: "Утренняя атмосфера контактного бара NOIR COFFEE",
    progress: 0.34,
  },
  {
    id: "day",
    time: "12:00 — 17:00",
    tabLabel: "День",
    headline: "Фокус, длинные столы и ровный ритм дня",
    description:
      "Днём зал превращается в пространство для неспешных встреч, чтения и сосредоточенной работы в окружении натурального дерева и тёплого камня.",
    atmosphereNote: "Акустика: эмбиент · 62 дБ",
    specs: [
      "Удобная посадка в лаунж-зоне",
      "Авторские сезонные сочетания в подаче",
      "Ровный естественный свет без бликов",
    ],
    imageSrc: "/images/space/space-lounge.webp",
    alt: "Дневная лаунж-зона в NOIR COFFEE",
    progress: 0.67,
  },
  {
    id: "evening",
    time: "17:00 — 22:00",
    tabLabel: "Вечер",
    headline: "Тёплый янтарный свет и замедление",
    description:
      "Ближе к вечеру освещение приглушается, тени становятся глубже, а пространство наполняется камерной атмосферой для долгих разговоров.",
    atmosphereNote: "Акустика: камерный джаз · 2700K свет",
    specs: [
      "Мягкая архитектурная подсветка 2700K",
      "Декаф и травяные сборы без кофеина",
      "Спокойная атмосфера до позднего вечера",
    ],
    imageSrc: "/images/space/space-evening.webp",
    alt: "Вечерний приглушённый свет в кофейне NOIR COFFEE",
    progress: 1,
  },
];

const MARQUEE_ITEMS = [
  "NOIR COFFEE · SIGNATURE EDITION",
  "СВЕЖАЯ ОБЖАРКА ЕЖЕНЕДЕЛЬНО",
  "РУЧНАЯ ЭКСТРАКЦИЯ V60 & ЭСПРЕССО",
  "АРТИЗАНАЛЬНАЯ КЕРАМИКА",
  "ВЫПЕЧКА НА ФЕРМЕРСКОМ МАСЛЕ",
  "АРХИТЕКТУРНОЕ ПРОСТРАНСТВО",
];

/**
 * Главная страница-витрина кофейни NOIR COFFEE:
 * чистая редакционная композиция с лёгкими GPU-переходами между разделами при скролле
 * (без тяжёлых scroll-подписок и без карточек меню).
 */
export function HomeExperience({
  content,
  homePromotion,
  settings,
}: HomeExperienceProps) {
  const reduceMotion = useReducedMotion();

  const [liveContent, setLiveContent] = useState<HomePageContent>(content);
  const [livePromo, setLivePromo] = useState<PromotionRecord | null>(
    homePromotion,
  );
  const [liveSettings, setLiveSettings] =
    useState<SiteSettingsRecord>(settings);

  const [activeHeroIdx, setActiveHeroIdx] = useState(0);
  const [activeCraftIdx, setActiveCraftIdx] = useState(0);
  const [activeRhythmIdx, setActiveRhythmIdx] = useState(0);
  const [jumpState, setJumpState] = useState<{
    target: HomeChapterItem | null;
    phase: "idle" | "in" | "out";
  }>({ target: null, phase: "idle" });
  const jumpTimersRef = useRef<number[]>([]);

  useEffect(() => {
    return () => {
      jumpTimersRef.current.forEach((timerId) => window.clearTimeout(timerId));
      jumpTimersRef.current = [];
    };
  }, []);

  const handleChapterJump = useCallback(
    (id: string) => {
      const target = HOME_CHAPTERS.find((c) => c.id === id) ?? null;
      const el = document.getElementById(id);
      if (!el || !target) return;

      if (reduceMotion) {
        el.scrollIntoView({ behavior: "auto", block: "start" });
        return;
      }

      jumpTimersRef.current.forEach((timerId) => window.clearTimeout(timerId));
      jumpTimersRef.current = [];
      setJumpState({ target, phase: "in" });

      const t1 = window.setTimeout(() => {
        const headerOffset = window.innerWidth >= 1024 ? 76 : 56;
        const targetTop = Math.max(
          0,
          el.getBoundingClientRect().top + window.scrollY - headerOffset + 2,
        );
        window.scrollTo({ top: targetTop, behavior: "auto" });
        setJumpState({ target, phase: "out" });
      }, 240);

      const t2 = window.setTimeout(() => {
        setJumpState({ target: null, phase: "idle" });
      }, 600);

      jumpTimersRef.current.push(t1, t2);
    },
    [reduceMotion],
  );

  // Синхронизация со Static CMS
  useEffect(() => {
    setLiveContent(content);
    setLivePromo(homePromotion);
    setLiveSettings(settings);
  }, [content, homePromotion, settings]);

  useEffect(() => {
    if (!IS_STATIC_EXPORT) return;
    const syncStatic = () => {
      const snap = getStaticPublicHome();
      setLiveContent(snap.home);
      setLivePromo(snap.homePromotion);
      setLiveSettings(snap.settings);
    };
    syncStatic();
    window.addEventListener(STATIC_CMS_EVENT, syncStatic);
    window.addEventListener("storage", syncStatic);
    return () => {
      window.removeEventListener(STATIC_CMS_EVENT, syncStatic);
      window.removeEventListener("storage", syncStatic);
    };
  }, []);

  const heroScenes: HeroSceneItem[] = useMemo(() => {
    const customDesktop = liveContent.heroImageDesktopUrl || HERO_DEFAULT_DESKTOP;
    const customMobile = liveContent.heroImageMobileUrl || HERO_DEFAULT_MOBILE;
    const usesSeedHero =
      customDesktop === HERO_DEFAULT_DESKTOP || !liveContent.heroImageDesktopUrl;

    return [
      {
        id: "signature-pour",
        code: "01",
        label: "Ателье вкуса",
        badgeTitle: "Signature Pour",
        badgeDetail: "93°C · Барная подача",
        desktopSrc: customDesktop,
        desktopAvifSrcSet: usesSeedHero
          ? "/images/hero/hero-cappuccino-desktop-1024.avif 1024w, /images/hero/hero-cappuccino-desktop-1680.avif 1680w"
          : undefined,
        desktopWebpSrcSet: usesSeedHero
          ? "/images/hero/hero-cappuccino-desktop-1024.webp 1024w, /images/hero/hero-cappuccino-desktop.webp 1680w"
          : undefined,
        mobileSrc: customMobile,
        mobileAvifSrcSet: usesSeedHero
          ? "/images/hero/hero-cappuccino-mobile-640.avif 640w, /images/hero/hero-cappuccino-mobile-828.avif 828w"
          : undefined,
        alt: "Авторский кофе NOIR в минималистичной керамической чашке",
      },
      {
        id: "manual-extraction",
        code: "02",
        label: "Ручная воронка",
        badgeTitle: "Filter Ritual",
        badgeDetail: "2:45 · Чистый профиль",
        desktopSrc: "/images/editorial/extraction-desktop.webp",
        desktopAvifSrcSet: "/images/editorial/extraction-desktop.avif 1600w",
        mobileSrc: "/images/editorial/extraction-mobile.webp",
        mobileAvifSrcSet: "/images/editorial/extraction-mobile.avif 900w",
        alt: "Медленная ручная экстракция кофе в керамическом пуровере",
      },
      {
        id: "quiet-space",
        code: "03",
        label: "Архитектура зала",
        badgeTitle: "Stone & Oak",
        badgeDetail: "Травертин · Тёплый свет",
        desktopSrc: "/images/editorial/architecture-desktop.webp",
        mobileSrc: "/images/editorial/architecture-mobile.webp",
        alt: "Минималистичный зал кофейни NOIR COFFEE из травертина и тёмного дерева",
      },
    ];
  }, [liveContent.heroImageDesktopUrl, liveContent.heroImageMobileUrl]);

  // Предзагрузка ключевых фото (Hero + Акт II + Ритм дня), чтобы переходы были мгновенными
  useEffect(() => {
    const urls = new Set<string>();
    urls.add(
      withBasePath(
        liveContent.storyImageUrl || "/images/editorial/extraction-desktop.webp",
      ),
    );
    heroScenes.forEach((scene) => {
      urls.add(withBasePath(scene.desktopSrc));
      urls.add(withBasePath(scene.mobileSrc));
    });
    DAY_RHYTHMS.forEach((r) => urls.add(withBasePath(r.imageSrc)));
    urls.forEach((src) => {
      const img = new window.Image();
      img.decoding = "async";
      img.src = src;
    });
  }, [heroScenes, liveContent.storyImageUrl]);

  const activeHeroScene = heroScenes[activeHeroIdx] ?? heroScenes[0];

  const heroDesktopImage: WipeImageData = useMemo(
    () => ({
      key: `hero-desktop-${activeHeroScene.id}-${activeHeroScene.desktopSrc}`,
      src: withBasePath(activeHeroScene.desktopSrc),
      alt: activeHeroScene.alt,
      avifSrcSet: activeHeroScene.desktopAvifSrcSet
        ? withBasePathSrcSet(activeHeroScene.desktopAvifSrcSet)
        : undefined,
      webpSrcSet: activeHeroScene.desktopWebpSrcSet
        ? withBasePathSrcSet(activeHeroScene.desktopWebpSrcSet)
        : undefined,
      sizes: "(min-width: 1024px) 54vw, 100vw",
      imgClassName: "h-full w-full object-cover",
    }),
    [activeHeroScene],
  );

  const heroMobileImage: WipeImageData = useMemo(
    () => ({
      key: `hero-mobile-${activeHeroScene.id}-${activeHeroScene.mobileSrc}`,
      src: withBasePath(activeHeroScene.mobileSrc),
      alt: activeHeroScene.alt,
      avifSrcSet: activeHeroScene.mobileAvifSrcSet
        ? withBasePathSrcSet(activeHeroScene.mobileAvifSrcSet)
        : undefined,
      sizes: "100vw",
      imgClassName: "h-full w-full object-cover",
    }),
    [activeHeroScene],
  );

  // Лёгкий 3D-наклон карточки Hero при наведении на десктопе (не нагружает скролл)
  const heroStageRef = useRef<HTMLDivElement | null>(null);
  const rawMouseX = useMotionValue(0);
  const rawMouseY = useMotionValue(0);
  const tiltY = useSpring(useTransform(rawMouseX, [-0.5, 0.5], [-4, 4]), {
    stiffness: 180,
    damping: 26,
  });
  const tiltX = useSpring(useTransform(rawMouseY, [-0.5, 0.5], [4, -4]), {
    stiffness: 180,
    damping: 26,
  });

  const handleHeroPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (reduceMotion || !heroStageRef.current) return;
    const rect = heroStageRef.current.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    rawMouseX.set((e.clientX - rect.left) / rect.width - 0.5);
    rawMouseY.set((e.clientY - rect.top) / rect.height - 0.5);
  };

  const resetHeroPointer = () => {
    rawMouseX.set(0);
    rawMouseY.set(0);
  };

  const activeCraftStep = RITUAL_STEPS[activeCraftIdx] ?? RITUAL_STEPS[0];
  const craftMobileImage: WipeImageData = useMemo(
    () => ({
      key: `craft-mobile-${activeCraftStep.id}`,
      src: withBasePath(activeCraftStep.mobileSrc),
      alt: activeCraftStep.alt,
      imgClassName: "h-full w-full object-cover",
    }),
    [activeCraftStep],
  );

  const activeRhythm = DAY_RHYTHMS[activeRhythmIdx] ?? DAY_RHYTHMS[0];
  const rhythmImageData: WipeImageData = useMemo(
    () => ({
      key: `rhythm-${activeRhythm.id}`,
      src: withBasePath(activeRhythm.imageSrc),
      alt: activeRhythm.alt,
      imgClassName: "h-full w-full object-cover",
    }),
    [activeRhythm],
  );

  const heroLine1 = liveContent.heroTitleLine1 || "Искусство";
  const heroLine2 = liveContent.heroTitleLine2 || "быть в моменте";

  return (
    <main className="relative overflow-x-clip bg-[#F6F1E9] text-[#161210]">
      <StudioCurtainIntro />
      <SectionJumpCurtain target={jumpState.target} phase={jumpState.phase} />
      <ChapterRail onNavigate={handleChapterJump} />

      {/* ===================================================================== */}
      {/* ЭКРАН 1 · HERO ВИТРИНЫ                                                */}
      {/* ===================================================================== */}
      <section
        id="hero"
        className="relative flex min-h-[100svh] flex-col justify-between pb-8 pt-[78px] lg:pb-10 lg:pt-[108px]"
      >
        <div className="mx-auto w-full max-w-[1380px] px-5 sm:px-8 lg:px-12">
          {/* Desktop композиция Hero */}
          <div className="hidden lg:grid lg:grid-cols-12 lg:items-center lg:gap-10">
            <div className="col-span-6 pr-4">
              <m.div
                initial={reduceMotion ? false : { opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.1, ease: SMOOTH_EASE }}
                className="mb-5 flex items-center gap-3"
              >
                <span className="inline-block h-px w-8 bg-[#8C745D]" />
                <span className="font-sans text-[11px] uppercase tracking-[0.26em] text-[#7A624B]">
                  {liveContent.heroEyebrow}
                </span>
              </m.div>

              <h1 className="font-serif text-[clamp(3.3rem,5.4vw,5.4rem)] font-light leading-[0.98] tracking-[-0.02em] text-[#161210]">
                <span className="block overflow-hidden pb-[0.06em] -mb-[0.06em]">
                  <m.span
                    initial={reduceMotion ? false : { y: "100%", opacity: 0 }}
                    animate={{ y: "0%", opacity: 1 }}
                    transition={{
                      duration: 0.65,
                      delay: 0.16,
                      ease: SMOOTH_EASE,
                    }}
                    className="block"
                  >
                    {heroLine1}
                  </m.span>
                </span>
                <span className="block overflow-hidden pb-[0.08em] -mb-[0.08em]">
                  <m.span
                    initial={reduceMotion ? false : { y: "100%", opacity: 0 }}
                    animate={{ y: "0%", opacity: 1 }}
                    transition={{
                      duration: 0.68,
                      delay: 0.24,
                      ease: SMOOTH_EASE,
                    }}
                    className="block italic text-[#5B4837]"
                  >
                    {heroLine2}
                  </m.span>
                </span>
              </h1>

              <ArchitecturalRule className="my-7 max-w-md" delay={0.32} />

              <m.p
                initial={reduceMotion ? false : { opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.55, delay: 0.34, ease: SMOOTH_EASE }}
                className="max-w-lg font-sans text-base leading-relaxed text-[#4F4740]"
              >
                {liveContent.heroSubtitle}
              </m.p>

              <m.div
                initial={reduceMotion ? false : { opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.55, delay: 0.4, ease: SMOOTH_EASE }}
                className="mt-8 flex flex-wrap items-center gap-5"
              >
                <MagneticButton strength={0.26}>
                  <Link
                    href="/menu"
                    className="inline-flex items-center gap-3 rounded-full bg-[#161210] px-7 py-3.5 font-sans text-xs font-medium uppercase tracking-[0.2em] text-[#F6F1E9] shadow-[0_12px_28px_-12px_rgba(22,18,16,0.45)] transition-colors duration-300 hover:bg-[#3A2C22]"
                  >
                    <span>{liveContent.heroCtaLabel || "Смотреть меню"}</span>
                    <span aria-hidden="true" className="text-sm leading-none">
                      →
                    </span>
                  </Link>
                </MagneticButton>

                <Link
                  href="/about"
                  className="group inline-flex items-center gap-2 border-b border-[#161210]/25 pb-1 font-sans text-xs uppercase tracking-[0.2em] text-[#161210] transition-colors hover:border-[#8C745D] hover:text-[#6E5741]"
                >
                  <span>О кофейне</span>
                  <span
                    aria-hidden="true"
                    className="transition-transform duration-300 group-hover:translate-x-1"
                  >
                    ↗
                  </span>
                </Link>
              </m.div>

              {/* Селектор сцен витрины */}
              <m.div
                initial={reduceMotion ? false : { opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.55, delay: 0.46 }}
                className="mt-10 flex flex-wrap items-center gap-2.5"
              >
                <span className="mr-2 font-sans text-[10px] uppercase tracking-[0.22em] text-[#7D7369]">
                  Атмосфера:
                </span>
                {heroScenes.map((scene, idx) => {
                  const active = idx === activeHeroIdx;
                  return (
                    <button
                      key={scene.id}
                      type="button"
                      onClick={() => setActiveHeroIdx(idx)}
                      aria-pressed={active}
                      className={`relative isolate overflow-hidden rounded-full border px-3.5 py-1.5 font-sans text-[11px] uppercase tracking-[0.16em] transition-colors ${
                        active
                          ? "border-[#161210] text-[#F6F1E9]"
                          : "border-[#161210]/15 bg-[#EFE8DC]/70 text-[#5C534B] hover:border-[#8C745D]/50 hover:text-[#161210]"
                      }`}
                    >
                      {active && (
                        <m.span
                          layoutId="heroScenePill"
                          transition={{
                            type: "spring",
                            stiffness: 320,
                            damping: 30,
                          }}
                          className="absolute inset-0 rounded-full bg-[#161210]"
                        />
                      )}
                      <span className="relative z-10">
                        {scene.code} · {scene.label}
                      </span>
                    </button>
                  );
                })}
              </m.div>
            </div>

            {/* Правая карточка со сменой сцен */}
            <div
              ref={heroStageRef}
              onPointerMove={handleHeroPointerMove}
              onPointerLeave={resetHeroPointer}
              className="col-span-6"
              style={{ perspective: 1200 }}
            >
              <m.div
                initial={reduceMotion ? false : { opacity: 0, scale: 0.97 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.65, delay: 0.16, ease: SMOOTH_EASE }}
                style={
                  reduceMotion
                    ? undefined
                    : {
                        rotateX: tiltX,
                        rotateY: tiltY,
                        transformStyle: "preserve-3d",
                      }
                }
                className="relative aspect-[4/4.35] w-full overflow-hidden rounded-[26px] border border-[#161210]/10 bg-[#E5DDD0] shadow-[0_24px_50px_-24px_rgba(22,18,16,0.26)]"
              >
                <WipeImageStage
                  image={heroDesktopImage}
                  direction="horizontal"
                  className="h-full w-full"
                />

                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-3 z-20 rounded-[18px] border border-[#F6F1E9]/25"
                />

                <div className="absolute bottom-6 left-6 right-6 z-30 flex items-center justify-between gap-4 rounded-2xl border border-[#F6F1E9]/20 bg-[#161210]/78 px-5 py-3.5 text-[#F6F1E9]">
                  <AnimatePresence mode="wait">
                    <m.div
                      key={activeHeroScene.id}
                      initial={reduceMotion ? false : { opacity: 0, y: 5 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={reduceMotion ? undefined : { opacity: 0, y: -5 }}
                      transition={{ duration: 0.22 }}
                    >
                      <p className="font-sans text-[10px] uppercase tracking-[0.22em] text-[#D7C3AE]">
                        {activeHeroScene.code} · {activeHeroScene.label}
                      </p>
                      <p className="mt-0.5 font-serif text-lg tracking-wide">
                        {activeHeroScene.badgeTitle} —{" "}
                        <span className="font-sans text-xs text-[#E7DDD0]/90">
                          {activeHeroScene.badgeDetail}
                        </span>
                      </p>
                    </m.div>
                  </AnimatePresence>

                  <button
                    type="button"
                    onClick={() =>
                      setActiveHeroIdx((prev) => (prev + 1) % heroScenes.length)
                    }
                    aria-label="Следующая сцена атмосферы"
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#F6F1E9]/30 bg-[#F6F1E9]/10 text-sm text-[#F6F1E9] transition-colors hover:bg-[#F6F1E9] hover:text-[#161210]"
                  >
                    →
                  </button>
                </div>
              </m.div>
            </div>
          </div>

          {/* Mobile композиция Hero */}
          <div className="flex flex-col gap-4 lg:hidden">
            <div>
              <p className="mb-2 flex items-center gap-2 font-sans text-[10px] uppercase tracking-[0.24em] text-[#7A624B]">
                <span className="inline-block h-px w-5 bg-[#8C745D]" />
                {liveContent.heroEyebrow}
              </p>
              <h1 className="font-serif text-[2.35rem] font-light leading-[0.98] tracking-[-0.02em] text-[#161210]">
                <span className="block">{heroLine1}</span>
                <span className="block italic text-[#5B4837]">{heroLine2}</span>
              </h1>
              <p className="mt-2.5 font-sans text-sm leading-relaxed text-[#4F4740]">
                {liveContent.heroSubtitle}
              </p>
              <div className="mt-4 flex flex-wrap items-center gap-3">
                <MagneticButton strength={0.18}>
                  <Link
                    href="/menu"
                    className="inline-flex items-center gap-2.5 rounded-full bg-[#161210] px-5 py-2.5 font-sans text-[11px] font-medium uppercase tracking-[0.18em] text-[#F6F1E9] shadow-[0_10px_24px_-12px_rgba(22,18,16,0.45)] transition-colors duration-300 hover:bg-[#3A2C22]"
                  >
                    <span>{liveContent.heroCtaLabel || "Смотреть меню"}</span>
                    <span aria-hidden="true">→</span>
                  </Link>
                </MagneticButton>
                <Link
                  href="/contacts"
                  className="inline-flex items-center gap-1.5 border-b border-[#161210]/25 pb-0.5 font-sans text-[11px] uppercase tracking-[0.18em] text-[#161210]"
                >
                  <span>Визит</span>
                  <span aria-hidden="true">↗</span>
                </Link>
              </div>
            </div>

            <div className="relative aspect-[4/3.35] w-full overflow-hidden rounded-2xl border border-[#161210]/10 bg-[#E5DDD0]">
              <WipeImageStage
                image={heroMobileImage}
                direction="horizontal"
                className="h-full w-full"
              />
              <div className="absolute bottom-3 left-3 right-3 z-30 flex items-center justify-between rounded-xl border border-[#F6F1E9]/20 bg-[#161210]/78 px-3.5 py-2.5 text-[#F6F1E9]">
                <div>
                  <p className="font-sans text-[9px] uppercase tracking-[0.2em] text-[#D7C3AE]">
                    {activeHeroScene.code} · {activeHeroScene.label}
                  </p>
                  <p className="font-serif text-sm">
                    {activeHeroScene.badgeTitle}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setActiveHeroIdx((prev) => (prev + 1) % heroScenes.length)
                  }
                  aria-label="Переключить кадр витрины"
                  className="rounded-full border border-[#F6F1E9]/30 px-3 py-1 font-sans text-[10px] uppercase tracking-[0.16em]"
                >
                  Далее →
                </button>
              </div>
            </div>

            <div className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-1">
              {heroScenes.map((scene, idx) => {
                const active = idx === activeHeroIdx;
                return (
                  <button
                    key={scene.id}
                    type="button"
                    onClick={() => setActiveHeroIdx(idx)}
                    aria-pressed={active}
                    className={`shrink-0 rounded-full border px-3 py-1 font-sans text-[10px] uppercase tracking-[0.16em] transition-colors ${
                      active
                        ? "border-[#161210] bg-[#161210] text-[#F6F1E9]"
                        : "border-[#161210]/15 bg-[#EFE8DC] text-[#5C534B]"
                    }`}
                  >
                    {scene.code} · {scene.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Нижняя сноска Hero */}
        <div className="mx-auto mt-6 flex w-full max-w-[1380px] flex-wrap items-center justify-between gap-3 border-t border-[#161210]/10 px-5 pt-4 font-sans text-[11px] uppercase tracking-[0.2em] text-[#7D7369] sm:px-8 lg:px-12">
          <span>{liveContent.heroFootnoteLeft}</span>
          <span className="flex items-center gap-2 text-[#5B4837]">
            <span>{liveSettings.address}</span>
            <span aria-hidden="true">·</span>
            <span>{liveSettings.hours}</span>
          </span>
        </div>
      </section>

      {/* ===================================================================== */}
      {/* ЭКРАН 2 · РИТУАЛ ТИШИНЫ (плавный GPU-переход с 1 экрана во 2)         */}
      {/* ===================================================================== */}
      <SectionScrollTransition yOffset={36} scaleFrom={0.975} duration={0.72}>
        <section
          id="act-ritual"
          className="relative flex min-h-[70vh] scroll-mt-20 items-center overflow-hidden bg-[#161210] py-20 text-[#F6F1E9] lg:min-h-[80vh] lg:py-28"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
          >
            <img
              src={withBasePath(
                liveContent.storyImageUrl ||
                  "/images/editorial/extraction-desktop.webp",
              )}
              alt=""
              loading="eager"
              decoding="async"
              className="h-full w-full object-cover opacity-55"
            />
          </div>

          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#161210]/78 via-[#161210]/52 to-[#161210]/84"
          />

          <div className="relative z-10 mx-auto w-full max-w-[1180px] px-5 text-center sm:px-8 lg:px-12">
            <SmoothBlockReveal y={14}>
              <p className="font-sans text-[11px] uppercase tracking-[0.28em] text-[#D7C3AE]">
                {liveContent.storyEyebrow}
              </p>
            </SmoothBlockReveal>

            <h2 className="mt-5 font-serif text-[clamp(2.5rem,5.4vw,4.9rem)] font-light leading-[1.03] tracking-[-0.02em] text-[#F6F1E9]">
              <SmoothBlockReveal y={22} delay={0.08}>
                <span className="block">{liveContent.storyTitleLine1}</span>
              </SmoothBlockReveal>
              <SmoothBlockReveal y={24} delay={0.16}>
                <span className="block italic text-[#E7D3BC]">
                  {liveContent.storyTitleLine2}
                </span>
              </SmoothBlockReveal>
            </h2>

            <ArchitecturalRule
              tone="light"
              className="mx-auto my-8 max-w-xs"
              delay={0.22}
            />

            <SmoothBlockReveal y={14} delay={0.26}>
              <div className="mx-auto flex max-w-xl flex-wrap items-center justify-center gap-x-6 gap-y-2 font-sans text-[11px] uppercase tracking-[0.22em] text-[#E6DDD1]/92">
                <span>{liveContent.storyCaptionLeft}</span>
                <span aria-hidden="true" className="text-[#8C745D]">
                  ·
                </span>
                <span>{liveContent.storyCaptionRight}</span>
              </div>
            </SmoothBlockReveal>
          </div>
        </section>
      </SectionScrollTransition>

      {/* ===================================================================== */}
      {/* ЭКРАН 3 · ТРИ ГРАНИ РЕМЕСЛА (мягкий нахлёст светлого листа + переход)  */}
      {/* ===================================================================== */}
      <div className="relative z-10 -mt-6 rounded-t-[28px] bg-[#F6F1E9] shadow-[0_-18px_40px_-20px_rgba(22,18,16,0.28)]">
        <SectionScrollTransition yOffset={34} scaleFrom={0.98} duration={0.7}>
          <section
            id="act-craft"
            className="mx-auto max-w-[1380px] scroll-mt-20 px-5 py-16 sm:px-8 lg:px-12 lg:py-24"
          >
            <div className="mb-10 flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
              <div>
                <p className="mb-3 font-sans text-[11px] uppercase tracking-[0.26em] text-[#7A624B]">
                  03 · Философия процесса
                </p>
                <RevealMaskTitle
                  text="Три грани ремесла"
                  className="font-serif text-[clamp(2.1rem,3.6vw,3.3rem)] font-light leading-[1.06] text-[#161210]"
                />
              </div>
              <SmoothBlockReveal y={16} delay={0.1}>
                <p className="max-w-md font-sans text-sm leading-relaxed text-[#5C534B]">
                  От выбора микролота и профиля обжарки до архитектуры
                  пространства, где вкус раскрывается без спешки.
                </p>
              </SmoothBlockReveal>
            </div>

            <ArchitecturalRule className="mb-10" />

            {/* Desktop интерактивный аккордеон */}
            <SmoothBlockReveal y={28} delay={0.12} className="hidden lg:block">
              <div className="flex h-[500px] gap-4">
                {RITUAL_STEPS.map((step, idx) => {
                  const active = idx === activeCraftIdx;
                  return (
                    <m.article
                      key={step.id}
                      onMouseEnter={() => setActiveCraftIdx(idx)}
                      onClick={() => setActiveCraftIdx(idx)}
                      animate={{ flex: active ? 2.4 : 1 }}
                      transition={{ duration: 0.56, ease: STUDIO_EASE }}
                      className="group relative cursor-pointer overflow-hidden rounded-[22px] border border-[#161210]/10 bg-[#161210] text-[#F6F1E9]"
                    >
                      <img
                        src={withBasePath(step.desktopSrc)}
                        alt={step.alt}
                        loading="lazy"
                        decoding="async"
                        className={`h-full w-full object-cover transition-all duration-700 ${
                          active
                            ? "scale-100 grayscale-0 opacity-80"
                            : "scale-105 grayscale-[40%] opacity-55 group-hover:opacity-70"
                        }`}
                      />
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#161210]/90 via-[#161210]/30 to-[#161210]/35"
                      />

                      <m.div
                        aria-hidden="true"
                        initial={false}
                        animate={{ scaleX: active ? 1 : 0 }}
                        transition={{ duration: 0.5, ease: SMOOTH_EASE }}
                        className="absolute inset-x-0 top-0 h-[2px] origin-left bg-[#D7C3AE]"
                      />

                      <div className="absolute inset-x-0 top-0 flex items-center justify-between p-6">
                        <span className="font-sans text-[11px] uppercase tracking-[0.24em] text-[#D7C3AE]">
                          {step.num}
                        </span>
                        <span className="rounded-full border border-[#F6F1E9]/25 bg-[#161210]/55 px-3 py-1 font-sans text-[10px] uppercase tracking-[0.18em] text-[#F6F1E9]/90">
                          {step.metricValue}
                        </span>
                      </div>

                      <div className="absolute inset-x-0 bottom-0 p-7">
                        <h3 className="font-serif text-3xl font-light text-[#F6F1E9]">
                          {step.title}
                        </h3>
                        <p className="mt-1 font-sans text-xs uppercase tracking-[0.18em] text-[#D7C3AE]">
                          {step.subtitle}
                        </p>
                        <AnimatePresence initial={false}>
                          {active && (
                            <m.p
                              initial={
                                reduceMotion ? false : { opacity: 0, y: 10 }
                              }
                              animate={{ opacity: 1, y: 0 }}
                              exit={
                                reduceMotion ? undefined : { opacity: 0, y: 6 }
                              }
                              transition={{ duration: 0.32, ease: SMOOTH_EASE }}
                              className="mt-3 max-w-md font-sans text-sm leading-relaxed text-[#E9DFD3]"
                            >
                              {step.description}
                            </m.p>
                          )}
                        </AnimatePresence>
                      </div>
                    </m.article>
                  );
                })}
              </div>
            </SmoothBlockReveal>

            {/* Mobile переключатель + свайп-карточка */}
            <div className="lg:hidden">
              <div className="no-scrollbar mb-4 flex gap-2 overflow-x-auto pb-1">
                {RITUAL_STEPS.map((step, idx) => {
                  const active = idx === activeCraftIdx;
                  return (
                    <button
                      key={step.id}
                      type="button"
                      onClick={() => setActiveCraftIdx(idx)}
                      aria-pressed={active}
                      className={`shrink-0 rounded-full border px-4 py-1.5 font-sans text-[11px] uppercase tracking-[0.16em] transition-colors ${
                        active
                          ? "border-[#161210] bg-[#161210] text-[#F6F1E9]"
                          : "border-[#161210]/15 bg-[#EFE8DC] text-[#5C534B]"
                      }`}
                    >
                      {step.num} · {step.title}
                    </button>
                  );
                })}
              </div>

              <m.div
                drag={reduceMotion ? false : "x"}
                dragConstraints={{ left: 0, right: 0 }}
                dragElastic={0.18}
                onDragEnd={(_, info) => {
                  if (info.offset.x < -45) {
                    setActiveCraftIdx(
                      (prev) => (prev + 1) % RITUAL_STEPS.length,
                    );
                  } else if (info.offset.x > 45) {
                    setActiveCraftIdx(
                      (prev) =>
                        (prev - 1 + RITUAL_STEPS.length) % RITUAL_STEPS.length,
                    );
                  }
                }}
                className="overflow-hidden rounded-2xl border border-[#161210]/10 bg-[#161210] text-[#F6F1E9]"
              >
                <div className="aspect-[4/3] w-full overflow-hidden">
                  <WipeImageStage
                    image={craftMobileImage}
                    direction="horizontal"
                    className="h-full w-full"
                  />
                </div>
                <div className="p-5">
                  <div className="flex items-center justify-between font-sans text-[10px] uppercase tracking-[0.2em] text-[#D7C3AE]">
                    <span>
                      {activeCraftStep.num} · {activeCraftStep.metricLabel}
                    </span>
                    <span>{activeCraftStep.metricValue}</span>
                  </div>
                  <h3 className="mt-2 font-serif text-2xl font-light">
                    {activeCraftStep.title}
                  </h3>
                  <p className="mt-2 font-sans text-sm leading-relaxed text-[#E6DDD1]">
                    {activeCraftStep.description}
                  </p>
                </div>
              </m.div>
            </div>
          </section>
        </SectionScrollTransition>
      </div>

      {/* ===================================================================== */}
      {/* ЭКРАН 4 · РИТМ ДНЯ В NOIR                                             */}
      {/* ===================================================================== */}
      <SectionScrollTransition yOffset={36} scaleFrom={0.98} duration={0.72}>
        <section
          id="act-rhythm"
          className="scroll-mt-20 border-y border-[#161210]/10 bg-[#EFE8DC]/65 py-16 lg:py-24"
        >
          <div className="mx-auto max-w-[1380px] px-5 sm:px-8 lg:px-12">
            <div className="mb-10 flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
              <div>
                <p className="mb-3 font-sans text-[11px] uppercase tracking-[0.26em] text-[#7A624B]">
                  04 · Живое пространство
                </p>
                <RevealMaskTitle
                  text="Ритм дня в NOIR"
                  className="font-serif text-[clamp(2.1rem,3.6vw,3.3rem)] font-light leading-[1.06] text-[#161210]"
                />
              </div>

              <div className="flex flex-wrap gap-2">
                {DAY_RHYTHMS.map((rhythm, idx) => {
                  const active = idx === activeRhythmIdx;
                  return (
                    <button
                      key={rhythm.id}
                      type="button"
                      onClick={() => setActiveRhythmIdx(idx)}
                      aria-pressed={active}
                      className={`relative isolate overflow-hidden rounded-full border px-4 py-2 font-sans text-[11px] uppercase tracking-[0.18em] transition-colors ${
                        active
                          ? "border-[#161210] text-[#F6F1E9]"
                          : "border-[#161210]/15 bg-[#F6F1E9] text-[#5C534B] hover:border-[#8C745D]"
                      }`}
                    >
                      {active && (
                        <m.span
                          layoutId="rhythmTabPill"
                          transition={{
                            type: "spring",
                            stiffness: 320,
                            damping: 30,
                          }}
                          className="absolute inset-0 rounded-full bg-[#161210]"
                        />
                      )}
                      <span className="relative z-10">{rhythm.tabLabel}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Шкала времени 08:00 — 13:00 — 18:00 */}
            <div className="mb-10">
              <div className="mb-2 flex justify-between font-sans text-[10px] uppercase tracking-[0.2em] text-[#7D7369]">
                <span>08:00 · Утро</span>
                <span>13:00 · День</span>
                <span>18:00 · Вечер</span>
              </div>
              <div className="relative h-[2px] w-full overflow-hidden rounded-full bg-[#161210]/12">
                <m.div
                  initial={false}
                  animate={{ scaleX: activeRhythm.progress }}
                  transition={{ duration: 0.5, ease: STUDIO_EASE }}
                  className="h-full w-full origin-left bg-[#8C745D]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
              <SmoothBlockReveal
                x={-18}
                y={16}
                delay={0.08}
                className="lg:col-span-7"
              >
                <div className="relative aspect-[16/10.5] w-full overflow-hidden rounded-[22px] border border-[#161210]/10 bg-[#D8CFC2]">
                  <WipeImageStage
                    image={rhythmImageData}
                    direction="vertical"
                    className="h-full w-full"
                  />
                  <div className="absolute bottom-4 left-4 z-30 rounded-full border border-[#F6F1E9]/25 bg-[#161210]/76 px-4 py-1.5 font-sans text-[10px] uppercase tracking-[0.2em] text-[#F6F1E9]">
                    {activeRhythm.time}
                  </div>
                </div>
              </SmoothBlockReveal>

              <SmoothBlockReveal
                x={18}
                y={16}
                delay={0.14}
                className="lg:col-span-5"
              >
                <AnimatePresence mode="wait">
                  <m.div
                    key={activeRhythm.id}
                    initial={reduceMotion ? false : { opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={reduceMotion ? undefined : { opacity: 0, y: -8 }}
                    transition={{ duration: 0.34, ease: SMOOTH_EASE }}
                  >
                    <p className="font-sans text-[11px] uppercase tracking-[0.24em] text-[#7A624B]">
                      {activeRhythm.atmosphereNote}
                    </p>
                    <h3 className="mt-3 font-serif text-[clamp(1.8rem,2.6vw,2.45rem)] font-light leading-[1.12] text-[#161210]">
                      {activeRhythm.headline}
                    </h3>
                    <p className="mt-4 font-sans text-sm leading-relaxed text-[#4F4740]">
                      {activeRhythm.description}
                    </p>

                    <ArchitecturalRule className="my-6" />

                    <ul className="space-y-3">
                      {activeRhythm.specs.map((spec, idx) => (
                        <m.li
                          key={spec}
                          initial={reduceMotion ? false : { opacity: 0, x: -8 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{
                            duration: 0.3,
                            delay: 0.06 + idx * 0.05,
                            ease: SMOOTH_EASE,
                          }}
                          className="flex items-start gap-3 font-sans text-sm text-[#2C2520]"
                        >
                          <span
                            aria-hidden="true"
                            className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#8C745D]"
                          />
                          <span>{spec}</span>
                        </m.li>
                      ))}
                    </ul>
                  </m.div>
                </AnimatePresence>
              </SmoothBlockReveal>
            </div>
          </div>
        </section>
      </SectionScrollTransition>

      {/* ===================================================================== */}
      {/* ЭКРАН 5 · БЕГУЩАЯ СТРОКА + СЕЗОННЫЙ АКЦЕНТ + ПРИГЛАШЕНИЕ В КОФЕЙНЮ    */}
      {/* ===================================================================== */}
      <section id="act-visit" className="scroll-mt-20 pb-20 pt-0 lg:pb-28">
        {/* Непрерывная бегущая строка (не останавливается при наведении) */}
        <div className="overflow-hidden border-b border-[#161210]/12 bg-[#EFE8DC]/45 py-4">
          <div className="noir-marquee-track flex w-max items-center">
            {[0, 1].map((dup) => (
              <div
                key={dup}
                aria-hidden={dup === 1 ? "true" : undefined}
                className="flex shrink-0 items-center"
              >
                {MARQUEE_ITEMS.map((item) => (
                  <span
                    key={`${dup}-${item}`}
                    className="flex items-center gap-6 px-6 font-sans text-[11px] uppercase tracking-[0.26em] text-[#5C534B]"
                  >
                    <span>{item}</span>
                    <span
                      aria-hidden="true"
                      className="h-1.5 w-1.5 rounded-full bg-[#8C745D]"
                    />
                  </span>
                ))}
              </div>
            ))}
          </div>
        </div>

        <SectionScrollTransition yOffset={34} scaleFrom={0.98} duration={0.7}>
          <div className="mx-auto max-w-[1380px] px-5 pt-16 sm:px-8 lg:px-12 lg:pt-24">
            {/* Редакционный блок сезонного события (без карточек меню и цен) */}
            {livePromo && (
              <SmoothBlockReveal y={26}>
                <div className="mb-16 grid grid-cols-1 items-center gap-8 overflow-hidden rounded-[26px] border border-[#161210]/10 bg-[#161210] p-6 text-[#F6F1E9] sm:p-10 lg:mb-24 lg:grid-cols-12">
                  <div className="lg:col-span-5">
                    <div className="aspect-[4/3] overflow-hidden rounded-2xl">
                      <img
                        src={withBasePath(livePromo.coverImageUrl)}
                        alt={livePromo.title}
                        loading="lazy"
                        decoding="async"
                        className="h-full w-full object-cover"
                      />
                    </div>
                  </div>
                  <div className="lg:col-span-7 lg:pl-6">
                    <p className="font-sans text-[11px] uppercase tracking-[0.26em] text-[#D7C3AE]">
                      Сезонное издание · {livePromo.subtitle}
                    </p>
                    <RevealMaskTitle
                      text={livePromo.title}
                      className="mt-3 font-serif text-[clamp(2rem,3.4vw,3.1rem)] font-light leading-[1.08] text-[#F6F1E9]"
                    />
                    <p className="mt-4 max-w-xl font-sans text-sm leading-relaxed text-[#E6DDD1]/90">
                      {livePromo.description}
                    </p>
                    <div className="mt-7">
                      <MagneticButton strength={0.22}>
                        <Link
                          href="/menu"
                          className="inline-flex items-center gap-3 rounded-full border border-[#F6F1E9]/30 bg-[#F6F1E9] px-6 py-3 font-sans text-[11px] font-medium uppercase tracking-[0.2em] text-[#161210] transition-colors hover:bg-[#D7C3AE]"
                        >
                          <span>Открыть карту напитков</span>
                          <span aria-hidden="true">→</span>
                        </Link>
                      </MagneticButton>
                    </div>
                  </div>
                </div>
              </SmoothBlockReveal>
            )}

            {/* Финальное приглашение-визитка */}
            <div className="grid grid-cols-1 items-end gap-10 lg:grid-cols-12">
              <div className="lg:col-span-7">
                <p className="mb-3 font-sans text-[11px] uppercase tracking-[0.26em] text-[#7A624B]">
                  {liveContent.invitationEyebrow}
                </p>
                <RevealMaskTitle
                  text={liveContent.invitationTitle}
                  className="font-serif text-[clamp(2.2rem,4.2vw,4rem)] font-light leading-[1.05] text-[#161210]"
                />
                <ArchitecturalRule className="my-7 max-w-md" delay={0.15} />
                <p className="max-w-xl font-sans text-base leading-relaxed text-[#4F4740]">
                  {liveContent.invitationDescription}
                </p>
              </div>

              <div className="flex flex-col items-start gap-6 lg:col-span-5 lg:items-end lg:text-right">
                <div className="rounded-2xl border border-[#161210]/10 bg-[#EFE8DC]/80 px-6 py-5 font-sans text-xs leading-relaxed text-[#4F4740]">
                  <p className="uppercase tracking-[0.22em] text-[#7A624B]">
                    {liveSettings.brandName} · Ателье
                  </p>
                  <p className="mt-2 font-medium text-[#161210]">
                    {liveSettings.address}
                  </p>
                  <p className="mt-1">Ежедневно · {liveSettings.hours}</p>
                </div>

                <div className="flex flex-wrap items-center gap-4">
                  <MagneticButton strength={0.26}>
                    <Link
                      href="/contacts"
                      className="inline-flex items-center gap-3 rounded-full bg-[#161210] px-7 py-3.5 font-sans text-xs font-medium uppercase tracking-[0.2em] text-[#F6F1E9] shadow-[0_12px_28px_-12px_rgba(22,18,16,0.45)] transition-colors duration-300 hover:bg-[#3A2C22]"
                    >
                      <span>Спланировать визит</span>
                      <span aria-hidden="true">→</span>
                    </Link>
                  </MagneticButton>

                  <Link
                    href="/about"
                    className="inline-flex items-center gap-2 rounded-full border border-[#161210]/20 px-6 py-3.5 font-sans text-xs uppercase tracking-[0.18em] text-[#161210] transition-colors hover:border-[#8C745D] hover:bg-[#EFE8DC]"
                  >
                    <span>О бренде</span>
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </SectionScrollTransition>
      </section>
    </main>
  );
}
