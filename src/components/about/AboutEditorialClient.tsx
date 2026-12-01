"use client";

import { ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import { AnimatePresence, m, useReducedMotion } from "motion/react";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { MagneticButton } from "@/components/home/MagneticButton";
import {
  ArchitecturalRule,
  RevealMaskTitle,
  SectionScrollTransition,
  SmoothBlockReveal,
  WipeImageStage,
  type WipeImageData,
} from "@/components/home/StudioTransitions";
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

const SMOOTH_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];
const STUDIO_EASE: [number, number, number, number] = [0.76, 0, 0.24, 1];

const ABOUT_CHAPTERS = [
  { id: "about-prologue", num: "01", label: "Пролог" },
  { id: "about-story", num: "02", label: "Ритуал и история" },
  { id: "about-metrics", num: "03", label: "Стандарты" },
  { id: "about-space", num: "04", label: "Пространство" },
  { id: "about-finale", num: "05", label: "Визит" },
] as const;

type AboutChapterItem = (typeof ABOUT_CHAPTERS)[number];

interface RitualFrame {
  id: string;
  timecode: string;
  title: string;
  caption: string;
  detail: string;
  imageUrl: string;
  alt: string;
}

const CRAFT_METRICS = [
  {
    value: "93°C",
    label: "Температура воды",
    note: "Точный термоконтроль на каждой группе и воронке",
  },
  {
    value: "7 дней",
    label: "Цикл обжарки",
    note: "Небольшие еженедельные партии микролотов",
  },
  {
    value: "2:45",
    label: "Время пролива",
    note: "Спокойная ручная экстракция без спешки",
  },
  {
    value: "62 дБ",
    label: "Акустика тишины",
    note: "Камерный звук и тёплый приглушённый свет",
  },
];

/**
 * Правый индекс глав страницы «О нас» (xl+) с точным rAF-расчётом позиции.
 */
function AboutChapterRail({
  onNavigate,
}: {
  onNavigate: (id: string) => void;
}) {
  const [activeId, setActiveId] = useState<string>(ABOUT_CHAPTERS[0].id);

  useEffect(() => {
    let rafId = 0;

    const computeActive = () => {
      rafId = 0;
      const scrollY = window.scrollY;
      const vh = window.innerHeight;
      const docH = document.documentElement.scrollHeight;

      if (scrollY <= 50) {
        setActiveId((prev) =>
          prev === ABOUT_CHAPTERS[0].id ? prev : ABOUT_CHAPTERS[0].id,
        );
        return;
      }
      if (scrollY + vh >= docH - 28) {
        const last = ABOUT_CHAPTERS[ABOUT_CHAPTERS.length - 1].id;
        setActiveId((prev) => (prev === last ? prev : last));
        return;
      }

      const probeY = vh * 0.42;
      let nextId: string = ABOUT_CHAPTERS[0].id;
      for (const ch of ABOUT_CHAPTERS) {
        const el = document.getElementById(ch.id);
        if (!el) continue;
        if (el.getBoundingClientRect().top <= probeY) {
          nextId = ch.id;
        }
      }
      setActiveId((prev) => (prev === nextId ? prev : nextId));
    };

    const schedule = () => {
      if (rafId !== 0) return;
      rafId = window.requestAnimationFrame(computeActive);
    };

    computeActive();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule, { passive: true });
    return () => {
      if (rafId !== 0) window.cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, []);

  return (
    <nav
      aria-label="Навигация по главам О нас"
      className="fixed right-3.5 top-1/2 z-30 hidden -translate-y-1/2 flex-col items-end gap-3 xl:flex"
    >
      {ABOUT_CHAPTERS.map((ch) => {
        const active = ch.id === activeId;
        return (
          <button
            key={ch.id}
            type="button"
            onClick={() => {
              setActiveId(ch.id);
              onNavigate(ch.id);
            }}
            aria-label={`Глава ${ch.num}: ${ch.label}`}
            aria-current={active ? "true" : undefined}
            className="group relative flex items-center gap-2.5 rounded-full py-1 pl-2 pr-1 text-right transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#8C745D]"
          >
            <span
              className={`pointer-events-none translate-x-2 rounded-full border px-2.5 py-0.5 font-sans text-[10px] uppercase tracking-[0.18em] opacity-0 transition-all duration-200 group-hover:translate-x-0 group-hover:opacity-100 group-focus-visible:translate-x-0 group-focus-visible:opacity-100 ${
                active
                  ? "border-[#8C745D]/45 bg-[#F6F1E9]/95 text-[#161210]"
                  : "border-[#161210]/10 bg-[#F6F1E9]/95 text-[#72685F]"
              }`}
            >
              {ch.num} · {ch.label}
            </span>
            <span className="relative flex h-4 w-4 items-center justify-center rounded-full bg-[#F6F1E9]/90">
              <span
                className={`h-1.5 w-1.5 rounded-full transition-colors ${
                  active
                    ? "bg-[#8C745D]"
                    : "bg-[#8C745D]/40 group-hover:bg-[#8C745D]/80"
                }`}
              />
              {active && (
                <m.span
                  layoutId="aboutRailDot"
                  transition={{ type: "spring", stiffness: 320, damping: 28 }}
                  className="absolute inset-0 rounded-full border border-[#8C745D]"
                />
              )}
            </span>
          </button>
        );
      })}
    </nav>
  );
}

/**
 * Шторный кинопереход при клике по главам страницы «О нас».
 */
function AboutChapterCurtain({
  target,
  phase,
}: {
  target: AboutChapterItem | null;
  phase: "idle" | "in" | "out";
}) {
  const reduceMotion = useReducedMotion();
  if (reduceMotion || phase === "idle" || !target) return null;
  const isEntering = phase === "in";

  return (
    <div
      aria-hidden="true"
      className={`fixed inset-0 z-[57] overflow-hidden ${
        isEntering ? "pointer-events-auto" : "pointer-events-none"
      }`}
    >
      <m.div
        initial={{ scaleY: 0 }}
        animate={{ scaleY: isEntering ? 1 : 0 }}
        transition={{ duration: isEntering ? 0.24 : 0.34, ease: STUDIO_EASE }}
        className={`flex h-full w-full flex-col items-center justify-center bg-[#161210] px-6 text-center text-[#F6F1E9] ${
          isEntering ? "origin-bottom" : "origin-top"
        }`}
      >
        <m.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: isEntering ? 1 : 0, y: isEntering ? 0 : -10 }}
          transition={{ duration: 0.2, ease: SMOOTH_EASE }}
          className="flex flex-col items-center"
        >
          <span className="font-sans text-[11px] uppercase tracking-[0.28em] text-[#D7C3AE]">
            Сцена {target.num}
          </span>
          <span className="mt-2 font-serif text-[clamp(2rem,4vw,3.2rem)] font-light text-[#F6F1E9]">
            {target.label}
          </span>
        </m.div>
      </m.div>
    </div>
  );
}

/**
 * Кинематографическая страница «О нас» (/about) в едином стиле с главной и меню:
 * - Сцена 01: Пролог с живой сменой кадров и таймкодом.
 * - Сцена 02: Тёмный кинозал философии, истории и интерактивная раскадровка ритуала (00:00 → 02:45).
 * - Сцена 03: Архитектурные стандарты мастерской.
 * - Сцена 04: Кинопросмотрщик пространства зала с плёнкой кадров и автопросмотром (без фильтров фактур).
 * - Сцена 05: Финальное приглашение.
 */
export function AboutEditorialClient({
  content: initialContent,
}: AboutEditorialClientProps) {
  const [content, setContent] = useState<AboutPageContent>(initialContent);
  const reduceMotion = useReducedMotion();

  const [prologueIdx, setPrologueIdx] = useState(0);
  const [ritualIdx, setRitualIdx] = useState(0);
  const [spaceIdx, setSpaceIdx] = useState(0);
  const [isReelPlaying, setIsReelPlaying] = useState(false);

  const [jumpState, setJumpState] = useState<{
    target: AboutChapterItem | null;
    phase: "idle" | "in" | "out";
  }>({ target: null, phase: "idle" });
  const jumpTimersRef = useRef<number[]>([]);

  useEffect(() => {
    setContent(initialContent);
  }, [initialContent]);

  useEffect(() => {
    if (!IS_STATIC_EXPORT) return;
    const sync = () => setContent(getStaticPublicAbout().about);
    sync();
    window.addEventListener(STATIC_CMS_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(STATIC_CMS_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  useEffect(() => {
    return () => {
      jumpTimersRef.current.forEach((id) => window.clearTimeout(id));
      jumpTimersRef.current = [];
    };
  }, []);

  const handleChapterJump = useCallback(
    (id: string) => {
      const target = ABOUT_CHAPTERS.find((c) => c.id === id) ?? null;
      const el = document.getElementById(id);
      if (!el || !target) return;

      if (reduceMotion) {
        el.scrollIntoView({ behavior: "auto", block: "start" });
        return;
      }

      jumpTimersRef.current.forEach((tid) => window.clearTimeout(tid));
      jumpTimersRef.current = [];
      setJumpState({ target, phase: "in" });

      const t1 = window.setTimeout(() => {
        const headerOffset = window.innerWidth >= 1024 ? 76 : 56;
        const top = Math.max(
          0,
          el.getBoundingClientRect().top + window.scrollY - headerOffset + 2,
        );
        window.scrollTo({ top, behavior: "auto" });
        setJumpState({ target, phase: "out" });
      }, 240);

      const t2 = window.setTimeout(() => {
        setJumpState({ target: null, phase: "idle" });
      }, 600);

      jumpTimersRef.current.push(t1, t2);
    },
    [reduceMotion],
  );

  // Кадры Пролога (Сцена 01)
  const prologueFrames = useMemo(
    () => [
      {
        id: "extraction",
        code: "00:01",
        label: "Пролив",
        title: "Ручная экстракция",
        detail: "93°C · чистый цветочный профиль",
        src: content.extractionImageUrl || "/images/editorial/extraction-desktop.webp",
        alt: "Экстракция кофе NOIR COFFEE",
      },
      {
        id: "barista",
        code: "00:14",
        label: "Бариста",
        title: "Спокойный жест",
        detail: "Контактный бар · авторская подача",
        src: content.baristaImageUrl || "/images/editorial/barista-desktop.webp",
        alt: "Бариста NOIR за ручным проливом",
      },
      {
        id: "beans",
        code: "00:28",
        label: "Зерно",
        title: "Микролоты недели",
        detail: "Светло-средняя обжарка · Эфиопия и Колумбия",
        src: "/images/editorial/beans-desktop.webp",
        alt: "Свежеобжаренные кофейные зёрна NOIR",
      },
    ],
    [content.extractionImageUrl, content.baristaImageUrl],
  );

  // Интерактивная раскадровка ритуала приготовления (Сцена 02)
  const ritualFrames: RitualFrame[] = useMemo(
    () => [
      {
        id: "grind",
        timecode: "00:00",
        title: "Свежий помол",
        caption: "Зерно светло-средней обжарки смалывается ровно под рецепт за секунды до пролива.",
        detail: "Эфиопия · 18 г · 280 мкм",
        imageUrl: "/images/editorial/beans-desktop.webp",
        alt: "Свежеобжаренные кофейные зёрна",
      },
      {
        id: "bloom",
        timecode: "00:35",
        title: "Предсмачивание",
        caption: "Мягкая реминерализованная вода 93°C раскрывает аромат и запускает равномерную экстракцию.",
        detail: "93°C · блуминг 35 сек",
        imageUrl: content.extractionImageUrl || "/images/editorial/extraction-desktop.webp",
        alt: "Экстракция кофе в пуровере",
      },
      {
        id: "pour",
        timecode: "01:40",
        title: "Рука бариста",
        caption: "Тонкая спиральная струя без спешки даёт шелковистую текстуру и чистую сладость без горечи.",
        detail: "300 мл · TDS 1.38%",
        imageUrl: content.baristaImageUrl || "/images/editorial/barista-desktop.webp",
        alt: "Бариста NOIR готовит кофе",
      },
      {
        id: "serve",
        timecode: "02:45",
        title: "Подача в тишине",
        caption: "Тёплая артизанальная керамика сохраняет температуру и делает паузу посреди дня осязаемой.",
        detail: "Керамика ручной работы · зал NOIR",
        imageUrl: "/images/space/space-bar.webp",
        alt: "Подача кофе за барной стойкой NOIR",
      },
    ],
    [content.extractionImageUrl, content.baristaImageUrl],
  );

  const gallery = useMemo(() => {
    if (content.galleryImages && content.galleryImages.length > 0) {
      return content.galleryImages;
    }
    return [
      {
        url: "/images/editorial/architecture-desktop.webp",
        caption: "Спокойная архитектура основного зала",
        material: "Травертин и свет",
      },
      {
        url: "/images/space/space-bar.webp",
        caption: "Контактный бар с видом на экстракцию",
        material: "Камень и дерево",
      },
      {
        url: "/images/space/space-lounge.webp",
        caption: "Лаунж-зона для неспешных разговоров",
        material: "Тёплый дуб",
      },
      {
        url: "/images/space/space-evening.webp",
        caption: "Вечернее приглушённое освещение 2700K",
        material: "Вечерний свет",
      },
    ];
  }, [content.galleryImages]);

  // Автопросмотр киноленты пространства (включается кнопкой «Кинопросмотр»)
  useEffect(() => {
    if (!isReelPlaying || reduceMotion || gallery.length < 2) return;
    const timer = window.setInterval(() => {
      setSpaceIdx((prev) => (prev + 1) % gallery.length);
    }, 4200);
    return () => window.clearInterval(timer);
  }, [isReelPlaying, reduceMotion, gallery.length]);

  // Предзагрузка фото для мгновенной смены кадров без задержки
  useEffect(() => {
    const urls = new Set<string>();
    prologueFrames.forEach((f) => urls.add(withBasePath(f.src)));
    ritualFrames.forEach((f) => urls.add(withBasePath(f.imageUrl)));
    gallery.forEach((g) => urls.add(withBasePath(g.url)));
    urls.forEach((src) => {
      const img = new window.Image();
      img.decoding = "async";
      img.src = src;
    });
  }, [prologueFrames, ritualFrames, gallery]);

  const activePrologue = prologueFrames[prologueIdx] ?? prologueFrames[0];
  const prologueImage: WipeImageData = useMemo(
    () => ({
      key: `prologue-${activePrologue.id}-${activePrologue.src}`,
      src: withBasePath(activePrologue.src),
      alt: activePrologue.alt,
      imgClassName: "h-full w-full object-cover",
    }),
    [activePrologue],
  );

  const activeRitual = ritualFrames[ritualIdx] ?? ritualFrames[0];
  const ritualImage: WipeImageData = useMemo(
    () => ({
      key: `ritual-${activeRitual.id}-${activeRitual.imageUrl}`,
      src: withBasePath(activeRitual.imageUrl),
      alt: activeRitual.alt,
      imgClassName: "h-full w-full object-cover",
    }),
    [activeRitual],
  );

  const safeSpaceIdx = spaceIdx % gallery.length;
  const activeSpace = gallery[safeSpaceIdx] ?? gallery[0];
  const spaceImage: WipeImageData = useMemo(
    () => ({
      key: `space-${safeSpaceIdx}-${activeSpace.url}`,
      src: withBasePath(activeSpace.url),
      alt: activeSpace.caption,
      imgClassName: "h-full w-full object-cover",
    }),
    [safeSpaceIdx, activeSpace],
  );

  const ritualProgress = (ritualIdx + 1) / ritualFrames.length;

  return (
    <main className="relative min-h-svh overflow-x-clip bg-[#F6F1E9] pt-[calc(56px+env(safe-area-inset-top,0px))] text-[#161210] lg:pt-[76px]">
      <AboutChapterCurtain target={jumpState.target} phase={jumpState.phase} />
      <AboutChapterRail onNavigate={handleChapterJump} />

      {/* ===================================================================== */}
      {/* СЦЕНА 01 · ПРОЛОГ (воздушный старт с живым кадром и таймкодом)        */}
      {/* ===================================================================== */}
      <section
        id="about-prologue"
        className="mx-auto max-w-[1380px] px-5 pt-10 pb-16 sm:px-8 lg:px-12 lg:pt-14 lg:pb-24"
      >
        <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12">
          <div className="lg:order-2 lg:col-span-6 lg:pl-4">
            <m.div
              initial={reduceMotion ? false : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.48, ease: SMOOTH_EASE }}
              className="mb-5 flex items-center gap-3"
            >
              <span className="inline-block h-px w-8 bg-[#8C745D]" />
              <span className="font-sans text-[11px] uppercase tracking-[0.26em] text-[#7A624B]">
                {content.eyebrow}
              </span>
            </m.div>

            <h1 className="font-serif text-[clamp(2.7rem,5.8vw,5.2rem)] font-light leading-[0.98] tracking-[-0.025em] text-[#161210]">
              <span className="block overflow-hidden pb-[0.06em] -mb-[0.06em]">
                <m.span
                  initial={reduceMotion ? false : { y: "100%", opacity: 0 }}
                  animate={{ y: "0%", opacity: 1 }}
                  transition={{ duration: 0.62, delay: 0.1, ease: SMOOTH_EASE }}
                  className="block"
                >
                  {content.titleLine1}
                </m.span>
              </span>
              <span className="block overflow-hidden pb-[0.08em] -mb-[0.08em]">
                <m.span
                  initial={reduceMotion ? false : { y: "100%", opacity: 0 }}
                  animate={{ y: "0%", opacity: 1 }}
                  transition={{ duration: 0.66, delay: 0.18, ease: SMOOTH_EASE }}
                  className="block italic text-[#5B4837]"
                >
                  {content.titleLine2}
                </m.span>
              </span>
            </h1>

            <ArchitecturalRule className="my-7 max-w-md" delay={0.26} />

            <m.p
              initial={reduceMotion ? false : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.52, delay: 0.28, ease: SMOOTH_EASE }}
              className="max-w-lg font-sans text-[15.5px] leading-[1.7] text-[#4F4740]"
            >
              {content.lead}
            </m.p>

            <m.div
              initial={reduceMotion ? false : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.52, delay: 0.36, ease: SMOOTH_EASE }}
              className="mt-8 flex flex-wrap items-center gap-4"
            >
              <MagneticButton strength={0.24}>
                <button
                  type="button"
                  onClick={() => handleChapterJump("about-story")}
                  className="inline-flex cursor-pointer items-center gap-3 rounded-full bg-[#161210] px-7 py-3.5 font-sans text-xs font-medium uppercase tracking-[0.2em] text-[#F6F1E9] shadow-[0_12px_28px_-12px_rgba(22,18,16,0.45)] transition-colors duration-300 hover:bg-[#3A2C22]"
                >
                  <span>Смотреть историю</span>
                  <span aria-hidden="true">↓</span>
                </button>
              </MagneticButton>

              <button
                type="button"
                onClick={() => handleChapterJump("about-space")}
                className="cursor-pointer border-b border-[#161210]/25 pb-1 font-sans text-xs uppercase tracking-[0.2em] text-[#161210] transition-colors hover:border-[#8C745D] hover:text-[#6E5741]"
              >
                Пространство зала ↗
              </button>
            </m.div>

            {/* Селектор кадров Пролога */}
            <div className="mt-9 flex flex-wrap items-center gap-2">
              <span className="mr-1 font-sans text-[10px] uppercase tracking-[0.22em] text-[#7D7369]">
                Кадр:
              </span>
              {prologueFrames.map((frame, idx) => {
                const active = idx === prologueIdx;
                return (
                  <button
                    key={frame.id}
                    type="button"
                    onClick={() => setPrologueIdx(idx)}
                    aria-pressed={active}
                    className={`relative isolate cursor-pointer overflow-hidden rounded-full border px-3.5 py-1.5 font-sans text-[10.5px] uppercase tracking-[0.16em] transition-colors ${
                      active
                        ? "border-[#161210] text-[#F6F1E9]"
                        : "border-[#161210]/15 bg-[#EFE8DC]/70 text-[#5C534B] hover:border-[#8C745D]"
                    }`}
                  >
                    {active && (
                      <m.span
                        layoutId="aboutProloguePill"
                        transition={{
                          type: "spring",
                          stiffness: 330,
                          damping: 30,
                        }}
                        className="absolute inset-0 rounded-full bg-[#161210]"
                      />
                    )}
                    <span className="relative z-10">
                      {frame.code} · {frame.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Широкоформатный кинокадр Пролога */}
          <div className="lg:order-1 lg:col-span-6">
            <m.div
              initial={reduceMotion ? false : { opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.65, delay: 0.14, ease: SMOOTH_EASE }}
              className="relative aspect-[4/3.6] w-full overflow-hidden rounded-[26px] border border-[#161210]/10 bg-[#161210] shadow-[0_24px_54px_-24px_rgba(22,18,16,0.3)]"
            >
              <WipeImageStage
                image={prologueImage}
                direction="horizontal"
                className="h-full w-full"
              />

              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-3 z-20 rounded-[18px] border border-[#F6F1E9]/22"
              />

              {/* Верхний таймкод сцены */}
              <div className="absolute left-5 top-5 z-30 flex items-center gap-2 rounded-full border border-[#F6F1E9]/25 bg-[#161210]/72 px-3.5 py-1 font-sans text-[10px] uppercase tracking-[0.22em] text-[#F6F1E9]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#D7C3AE]" />
                <span>{activePrologue.code} · NOIR FILM</span>
              </div>

              {/* Нижняя подпись кадра с переключением */}
              <div className="absolute bottom-5 left-5 right-5 z-30 flex items-center justify-between gap-4 rounded-2xl border border-[#F6F1E9]/20 bg-[#161210]/78 px-5 py-3.5 text-[#F6F1E9]">
                <AnimatePresence mode="wait">
                  <m.div
                    key={activePrologue.id}
                    initial={reduceMotion ? false : { opacity: 0, y: 5 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={reduceMotion ? undefined : { opacity: 0, y: -5 }}
                    transition={{ duration: 0.22 }}
                  >
                    <p className="font-sans text-[10px] uppercase tracking-[0.2em] text-[#D7C3AE]">
                      {activePrologue.label}
                    </p>
                    <p className="mt-0.5 font-serif text-lg">
                      {activePrologue.title} —{" "}
                      <span className="font-sans text-xs text-[#E7DDD0]/90">
                        {activePrologue.detail}
                      </span>
                    </p>
                  </m.div>
                </AnimatePresence>

                <button
                  type="button"
                  onClick={() =>
                    setPrologueIdx((prev) => (prev + 1) % prologueFrames.length)
                  }
                  aria-label="Следующий кадр пролога"
                  className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full border border-[#F6F1E9]/30 bg-[#F6F1E9]/10 text-sm text-[#F6F1E9] transition-colors hover:bg-[#F6F1E9] hover:text-[#161210]"
                >
                  →
                </button>
              </div>
            </m.div>
          </div>
        </div>
      </section>

      {/* ===================================================================== */}
      {/* СЦЕНА 02 · ТЁМНЫЙ КИНОЗАЛ: ФИЛОСОФИЯ, ИСТОРИЯ + РАСКАДРОВКА РИТУАЛА   */}
      {/* ===================================================================== */}
      <SectionScrollTransition yOffset={34} scaleFrom={0.98} duration={0.72}>
        <section
          id="about-story"
          className="scroll-mt-20 bg-[#161210] py-20 text-[#F6F1E9] lg:py-28"
        >
          <div className="mx-auto max-w-[1380px] px-5 sm:px-8 lg:px-12">
            {/* Две главы: Философия и История */}
            <div className="grid grid-cols-1 gap-12 lg:grid-cols-2 lg:gap-16">
              <SmoothBlockReveal y={20}>
                <div className="border-t border-[#F6F1E9]/18 pt-6">
                  <p className="font-sans text-[10.5px] uppercase tracking-[0.26em] text-[#D7C3AE]">
                    01 · Философия
                  </p>
                  <RevealMaskTitle
                    text={content.philosophyTitle}
                    className="mt-3 font-serif text-[clamp(2rem,3.6vw,3.1rem)] font-light leading-[1.08] text-[#F6F1E9]"
                  />
                  <p className="mt-5 max-w-[48ch] font-sans text-[15px] leading-[1.72] text-[#E6DDD1]/85">
                    {content.philosophyText}
                  </p>
                </div>
              </SmoothBlockReveal>

              <SmoothBlockReveal y={20} delay={0.1}>
                <div className="border-t border-[#F6F1E9]/18 pt-6">
                  <p className="font-sans text-[10.5px] uppercase tracking-[0.26em] text-[#D7C3AE]">
                    02 · История
                  </p>
                  <RevealMaskTitle
                    text={content.storyTitle}
                    className="mt-3 font-serif text-[clamp(2rem,3.6vw,3.1rem)] font-light leading-[1.08] text-[#F6F1E9]"
                  />
                  <p className="mt-5 max-w-[48ch] font-sans text-[15px] leading-[1.72] text-[#E6DDD1]/85">
                    {content.storyText}
                  </p>
                </div>
              </SmoothBlockReveal>
            </div>

            <ArchitecturalRule tone="light" className="my-14 lg:my-20" />

            {/* Интерактивная раскадровка рождения чашки (00:00 → 02:45) */}
            <div>
              <div className="mb-8 flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
                <div>
                  <p className="font-sans text-[10.5px] uppercase tracking-[0.26em] text-[#D7C3AE]">
                    Раскадровка ритуала · 00:00 — 02:45
                  </p>
                  <h2 className="mt-2 font-serif text-[clamp(1.8rem,3.2vw,2.8rem)] font-light text-[#F6F1E9]">
                    Как рождается одна чашка
                  </h2>
                </div>

                {/* Таймлайн-переключатель */}
                <div className="flex flex-wrap gap-2">
                  {ritualFrames.map((frame, idx) => {
                    const active = idx === ritualIdx;
                    return (
                      <button
                        key={frame.id}
                        type="button"
                        onClick={() => setRitualIdx(idx)}
                        aria-pressed={active}
                        className={`relative isolate cursor-pointer overflow-hidden rounded-full border px-4 py-2 font-sans text-[10.5px] uppercase tracking-[0.16em] transition-colors ${
                          active
                            ? "border-[#F6F1E9] text-[#161210]"
                            : "border-[#F6F1E9]/20 bg-[#221C18] text-[#E6DDD1] hover:border-[#D7C3AE]"
                        }`}
                      >
                        {active && (
                          <m.span
                            layoutId="ritualTimecodePill"
                            transition={{
                              type: "spring",
                              stiffness: 330,
                              damping: 30,
                            }}
                            className="absolute inset-0 rounded-full bg-[#F6F1E9]"
                          />
                        )}
                        <span className="relative z-10">
                          {frame.timecode} · {frame.title}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Линия прогресса ролика */}
              <div className="mb-8 h-[2px] w-full overflow-hidden rounded-full bg-[#F6F1E9]/15">
                <m.div
                  initial={false}
                  animate={{ scaleX: ritualProgress }}
                  transition={{ duration: 0.45, ease: STUDIO_EASE }}
                  className="h-full w-full origin-left bg-[#D7C3AE]"
                />
              </div>

              <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
                <div className="lg:col-span-7">
                  <div className="relative aspect-[16/10] w-full overflow-hidden rounded-[22px] border border-[#F6F1E9]/12 bg-[#221C18]">
                    <WipeImageStage
                      image={ritualImage}
                      direction="horizontal"
                      className="h-full w-full"
                    />
                    <div className="absolute bottom-4 left-4 z-30 rounded-full border border-[#F6F1E9]/25 bg-[#161210]/76 px-4 py-1.5 font-sans text-[10px] uppercase tracking-[0.22em] text-[#D7C3AE]">
                      {activeRitual.timecode} · {activeRitual.detail}
                    </div>
                  </div>
                </div>

                <div className="lg:col-span-5 lg:pl-4">
                  <AnimatePresence mode="wait">
                    <m.div
                      key={activeRitual.id}
                      initial={reduceMotion ? false : { opacity: 0, y: 12 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={reduceMotion ? undefined : { opacity: 0, y: -10 }}
                      transition={{ duration: 0.3, ease: SMOOTH_EASE }}
                    >
                      <p className="font-sans text-[11px] uppercase tracking-[0.24em] text-[#D7C3AE]">
                        Таймкод {activeRitual.timecode}
                      </p>
                      <h3 className="mt-3 font-serif text-[clamp(1.8rem,2.8vw,2.6rem)] font-light leading-[1.1] text-[#F6F1E9]">
                        {activeRitual.title}
                      </h3>
                      <p className="mt-4 font-sans text-[15px] leading-[1.7] text-[#E6DDD1]/85">
                        {activeRitual.caption}
                      </p>

                      <div className="mt-7 flex items-center gap-3">
                        <button
                          type="button"
                          onClick={() =>
                            setRitualIdx(
                              (prev) =>
                                (prev - 1 + ritualFrames.length) %
                                ritualFrames.length,
                            )
                          }
                          aria-label="Предыдущий шаг ритуала"
                          className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-[#F6F1E9]/25 text-[#F6F1E9] transition-colors hover:bg-[#F6F1E9] hover:text-[#161210]"
                        >
                          <ChevronLeft className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setRitualIdx(
                              (prev) => (prev + 1) % ritualFrames.length,
                            )
                          }
                          aria-label="Следующий шаг ритуала"
                          className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-[#F6F1E9]/25 text-[#F6F1E9] transition-colors hover:bg-[#F6F1E9] hover:text-[#161210]"
                        >
                          <ChevronRight className="h-4 w-4" />
                        </button>
                        <span className="ml-2 font-sans text-[11px] uppercase tracking-[0.2em] text-[#D7C3AE]/85">
                          0{ritualIdx + 1} / 0{ritualFrames.length}
                        </span>
                      </div>
                    </m.div>
                  </AnimatePresence>
                </div>
              </div>
            </div>
          </div>
        </section>
      </SectionScrollTransition>

      {/* ===================================================================== */}
      {/* СЦЕНА 03 · СТАНДАРТЫ МАСТЕРСКОЙ (мягкий нахлёст песочного листа)      */}
      {/* ===================================================================== */}
      <div className="relative z-10 -mt-6 rounded-t-[28px] bg-[#EFE8DC] shadow-[0_-18px_40px_-20px_rgba(22,18,16,0.28)]">
        <SectionScrollTransition yOffset={30} scaleFrom={0.985} duration={0.68}>
          <section
            id="about-metrics"
            className="mx-auto max-w-[1380px] scroll-mt-20 px-5 py-16 sm:px-8 lg:px-12 lg:py-24"
          >
            <p className="mb-3 font-sans text-[11px] uppercase tracking-[0.26em] text-[#7A624B]">
              03 · Стандарты NOIR
            </p>
            <RevealMaskTitle
              text="Точность в каждой детали"
              className="font-serif text-[clamp(2rem,3.6vw,3.3rem)] font-light leading-[1.06] text-[#161210]"
            />

            <ArchitecturalRule className="my-9" />

            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4 lg:gap-8">
              {CRAFT_METRICS.map((item, idx) => (
                <SmoothBlockReveal key={item.label} y={20} delay={idx * 0.06}>
                  <div className="flex h-full flex-col justify-between rounded-[22px] border border-[#161210]/10 bg-[#FAF6F0] p-6">
                    <p className="font-serif text-[clamp(2.4rem,3.8vw,3.4rem)] font-light leading-none text-[#161210]">
                      {item.value}
                    </p>
                    <div className="mt-6 border-t border-[#161210]/10 pt-4">
                      <p className="font-sans text-[11px] font-medium uppercase tracking-[0.2em] text-[#5B4837]">
                        {item.label}
                      </p>
                      <p className="mt-1.5 font-sans text-[13px] leading-relaxed text-[#5C534B]">
                        {item.note}
                      </p>
                    </div>
                  </div>
                </SmoothBlockReveal>
              ))}
            </div>
          </section>
        </SectionScrollTransition>
      </div>

      {/* ===================================================================== */}
      {/* СЦЕНА 04 · КИНОПРОСМОТРЩИК ПРОСТРАНСТВА (БЕЗ фильтров фактур)         */}
      {/* ===================================================================== */}
      <SectionScrollTransition yOffset={34} scaleFrom={0.98} duration={0.72}>
        <section
          id="about-space"
          className="scroll-mt-20 bg-[#F6F1E9] py-16 lg:py-24"
        >
          <div className="mx-auto max-w-[1380px] px-5 sm:px-8 lg:px-12">
            <div className="mb-8 flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
              <div>
                <p className="mb-3 font-sans text-[11px] uppercase tracking-[0.26em] text-[#7A624B]">
                  04 · Пространство NOIR
                </p>
                <RevealMaskTitle
                  text={content.interiorTitle}
                  className="font-serif text-[clamp(2.1rem,4vw,3.5rem)] font-light leading-[1.05] text-[#161210]"
                />
              </div>

              <div className="flex flex-col items-start gap-4 lg:items-end">
                <p className="max-w-md font-sans text-[14.5px] leading-relaxed text-[#5C534B] lg:text-right">
                  {content.interiorLead}
                </p>

                <button
                  type="button"
                  onClick={() => setIsReelPlaying((prev) => !prev)}
                  aria-pressed={isReelPlaying}
                  className={`inline-flex cursor-pointer items-center gap-2 rounded-full border px-4 py-2 font-sans text-[10.5px] uppercase tracking-[0.18em] transition-colors ${
                    isReelPlaying
                      ? "border-[#161210] bg-[#161210] text-[#F6F1E9]"
                      : "border-[#161210]/18 bg-[#EFE8DC]/75 text-[#161210] hover:border-[#8C745D]"
                  }`}
                >
                  {isReelPlaying ? (
                    <>
                      <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Пауза кинопросмотра</span>
                    </>
                  ) : (
                    <>
                      <Play className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Кинопросмотр зала</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            <ArchitecturalRule className="mb-8" />

            {/* Главный экран кинопросмотрщика зала */}
            <div className="relative aspect-[16/10] w-full overflow-hidden rounded-[26px] border border-[#161210]/10 bg-[#161210] shadow-[0_24px_54px_-24px_rgba(22,18,16,0.28)] sm:aspect-[16/9]">
              <WipeImageStage
                image={spaceImage}
                direction="horizontal"
                className="h-full w-full"
              />

              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 bottom-0 z-20 h-32 bg-gradient-to-t from-[#161210]/85 to-transparent"
              />

              <div className="absolute bottom-5 left-5 right-5 z-30 flex flex-wrap items-end justify-between gap-4 text-[#F6F1E9] sm:bottom-7 sm:left-7 sm:right-7">
                <AnimatePresence mode="wait">
                  <m.div
                    key={`space-cap-${safeSpaceIdx}`}
                    initial={reduceMotion ? false : { opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={reduceMotion ? undefined : { opacity: 0, y: -6 }}
                    transition={{ duration: 0.25 }}
                  >
                    <p className="font-sans text-[10px] uppercase tracking-[0.22em] text-[#D7C3AE]">
                      Кадр 0{safeSpaceIdx + 1} / 0{gallery.length}
                    </p>
                    <p className="mt-1 font-serif text-[clamp(1.35rem,2.4vw,2.1rem)] font-light leading-tight">
                      {activeSpace.caption}
                    </p>
                  </m.div>
                </AnimatePresence>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setIsReelPlaying(false);
                      setSpaceIdx(
                        (prev) => (prev - 1 + gallery.length) % gallery.length,
                      );
                    }}
                    aria-label="Предыдущий кадр пространства"
                    className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-[#F6F1E9]/30 bg-[#161210]/60 text-[#F6F1E9] transition-colors hover:bg-[#F6F1E9] hover:text-[#161210]"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIsReelPlaying(false);
                      setSpaceIdx((prev) => (prev + 1) % gallery.length);
                    }}
                    aria-label="Следующий кадр пространства"
                    className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-[#F6F1E9]/30 bg-[#161210]/60 text-[#F6F1E9] transition-colors hover:bg-[#F6F1E9] hover:text-[#161210]"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>

            {/* Интерактивная плёнка кадров снизу */}
            <div className="mt-5 grid grid-cols-2 gap-3.5 sm:grid-cols-4 sm:gap-5">
              {gallery.map((item, idx) => {
                const active = idx === safeSpaceIdx;
                return (
                  <button
                    key={`${item.url}-${idx}`}
                    type="button"
                    onClick={() => {
                      setIsReelPlaying(false);
                      setSpaceIdx(idx);
                    }}
                    aria-pressed={active}
                    className={`group cursor-pointer overflow-hidden rounded-[16px] border p-2 text-left transition-all duration-300 ${
                      active
                        ? "border-[#161210] bg-[#FAF6F0] shadow-sm"
                        : "border-[#161210]/10 bg-[#FAF6F0]/60 opacity-75 hover:opacity-100 hover:border-[#8C745D]"
                    }`}
                  >
                    <div className="aspect-[16/10] w-full overflow-hidden rounded-[11px] bg-[#E5DDD0]">
                      <img
                        src={withBasePath(item.url)}
                        alt={item.caption}
                        loading="lazy"
                        decoding="async"
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
                      />
                    </div>
                    <p className="mt-2 truncate font-sans text-[11px] text-[#4F4740]">
                      0{idx + 1} · {item.caption}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>
        </section>
      </SectionScrollTransition>

      {/* ===================================================================== */}
      {/* СЦЕНА 05 · ФИНАЛЬНЫЙ ТИТР И ПРИГЛАШЕНИЕ                               */}
      {/* ===================================================================== */}
      <SectionScrollTransition yOffset={30} scaleFrom={0.985} duration={0.68}>
        <section
          id="about-finale"
          className="scroll-mt-20 border-t border-[#161210]/10 bg-[#EFE8DC]/50 py-16 lg:py-24"
        >
          <div className="mx-auto flex max-w-[1380px] flex-col items-start justify-between gap-8 px-5 sm:px-8 lg:flex-row lg:items-end lg:px-12">
            <div>
              <p className="mb-3 font-sans text-[11px] uppercase tracking-[0.26em] text-[#7A624B]">
                05 · Продолжение в чашке
              </p>
              <RevealMaskTitle
                text="Загляните в пространство NOIR"
                className="font-serif text-[clamp(2.1rem,4vw,3.6rem)] font-light leading-[1.05] text-[#161210]"
              />
            </div>

            <div className="flex flex-wrap items-center gap-4">
              <MagneticButton strength={0.26}>
                <Link
                  href="/menu"
                  className="inline-flex items-center gap-3 rounded-full bg-[#161210] px-7 py-3.5 font-sans text-xs font-medium uppercase tracking-[0.2em] text-[#F6F1E9] shadow-[0_12px_28px_-12px_rgba(22,18,16,0.45)] transition-colors duration-300 hover:bg-[#3A2C22]"
                >
                  <span>Перейти в меню</span>
                  <span aria-hidden="true">→</span>
                </Link>
              </MagneticButton>

              <Link
                href="/contacts"
                className="inline-flex items-center gap-2 rounded-full border border-[#161210]/20 bg-[#F6F1E9] px-6 py-3.5 font-sans text-xs uppercase tracking-[0.18em] text-[#161210] transition-colors hover:border-[#8C745D] hover:bg-[#FAF6F0]"
              >
                <span>Как нас найти</span>
              </Link>
            </div>
          </div>
        </section>
      </SectionScrollTransition>
    </main>
  );
}
