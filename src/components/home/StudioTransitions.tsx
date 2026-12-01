"use client";

import { m, useInView, useReducedMotion } from "motion/react";
import { type ReactNode, useEffect, useRef, useState } from "react";

const STUDIO_EASE: [number, number, number, number] = [0.76, 0, 0.24, 1];
const SMOOTH_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

export const HOME_CHAPTERS = [
  { id: "hero", num: "01", label: "Ателье" },
  { id: "act-ritual", num: "02", label: "Ритуал" },
  { id: "act-craft", num: "03", label: "Ремесло" },
  { id: "act-rhythm", num: "04", label: "Ритм дня" },
  { id: "act-visit", num: "05", label: "Пространство" },
] as const;

export type HomeChapterItem = (typeof HOME_CHAPTERS)[number];

/**
 * Быстрое неблокирующее открытие первого экрана (только transform).
 */
export function StudioCurtainIntro() {
  const reduceMotion = useReducedMotion();
  const [visible, setVisible] = useState(true);

  if (reduceMotion || !visible) {
    return null;
  }

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[58] overflow-hidden"
    >
      <m.div
        initial={{ scaleY: 1 }}
        animate={{ scaleY: 0 }}
        transition={{ duration: 0.48, delay: 0.04, ease: STUDIO_EASE }}
        className="absolute inset-x-0 top-0 h-1/2 origin-top bg-[#161210]"
      />
      <m.div
        initial={{ scaleY: 1 }}
        animate={{ scaleY: 0 }}
        transition={{ duration: 0.48, delay: 0.04, ease: STUDIO_EASE }}
        onAnimationComplete={() => setVisible(false)}
        className="absolute inset-x-0 bottom-0 h-1/2 origin-bottom bg-[#161210]"
      />
    </div>
  );
}

/**
 * Плавный шторный переход при клике по правому индексу глав ChapterRail.
 */
export function SectionJumpCurtain({
  target,
  phase,
}: {
  target: HomeChapterItem | null;
  phase: "idle" | "in" | "out";
}) {
  const reduceMotion = useReducedMotion();

  if (reduceMotion || phase === "idle" || !target) {
    return null;
  }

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
        transition={{
          duration: isEntering ? 0.24 : 0.34,
          ease: STUDIO_EASE,
        }}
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
            Глава {target.num}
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
 * Сверхлёгкий плавный переход раздела при скролле:
 * - Работает только через IntersectionObserver (0 JS-нагрузки на каждый кадр скролла).
 * - Анимирует исключительно compositor-свойства (transform + opacity), без clip-path.
 * - amount: "some" гарантирует, что пока хотя бы 1px секции в кадре — она остаётся видимой,
 *   а при уходе за экран мягко готовится снова плавно появиться при повторном скролле.
 */
export function SectionScrollTransition({
  children,
  className = "",
  yOffset = 34,
  scaleFrom = 0.98,
  duration = 0.72,
}: {
  children: ReactNode;
  className?: string;
  yOffset?: number;
  scaleFrom?: number;
  duration?: number;
}) {
  const reduceMotion = useReducedMotion();
  const ref = useRef<HTMLDivElement | null>(null);
  const isInView = useInView(ref, { once: false, amount: "some" });

  return (
    <div ref={ref} className={className}>
      <m.div
        initial={
          reduceMotion
            ? false
            : { opacity: 0.08, y: yOffset, scale: scaleFrom }
        }
        animate={
          reduceMotion || isInView
            ? { opacity: 1, y: 0, scale: 1 }
            : { opacity: 0.08, y: yOffset, scale: scaleFrom }
        }
        transition={{ duration, ease: SMOOTH_EASE }}
      >
        {children}
      </m.div>
    </div>
  );
}

/**
 * Лёгкое каскадное появление отдельного элемента внутри раздела (только transform + opacity).
 */
export function SmoothBlockReveal({
  children,
  className = "",
  delay = 0,
  y = 22,
  x = 0,
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
  y?: number;
  x?: number;
}) {
  const reduceMotion = useReducedMotion();
  const ref = useRef<HTMLDivElement | null>(null);
  const isInView = useInView(ref, { once: false, amount: "some" });

  return (
    <div ref={ref} className={className}>
      <m.div
        initial={reduceMotion ? false : { opacity: 0, y, x }}
        animate={
          reduceMotion || isInView
            ? { opacity: 1, y: 0, x: 0 }
            : { opacity: 0, y, x }
        }
        transition={{ duration: 0.62, delay, ease: SMOOTH_EASE }}
        className="h-full w-full"
      >
        {children}
      </m.div>
    </div>
  );
}

interface RevealMaskTitleProps {
  text: string;
  className?: string;
  wordClassName?: string;
  delay?: number;
  as?: "h1" | "h2" | "h3" | "p" | "span";
}

/**
 * Плавное пословное появление заголовка (transform + opacity, лёгкое для Safari и мобильных).
 */
export function RevealMaskTitle({
  text,
  className = "",
  wordClassName = "",
  delay = 0,
  as = "h2",
}: RevealMaskTitleProps) {
  const reduceMotion = useReducedMotion();
  const containerRef = useRef<HTMLSpanElement | null>(null);
  const isInView = useInView(containerRef, { once: false, amount: "some" });
  const words = text.trim().split(/\s+/).filter(Boolean);

  const inner = reduceMotion ? (
    <>
      {words.map((word, idx) => (
        <span key={`${word}-${idx}`} className={`inline-block ${wordClassName}`}>
          {word}
          {idx < words.length - 1 ? "\u00A0" : ""}
        </span>
      ))}
    </>
  ) : (
    <span ref={containerRef} className="inline-block">
      {words.map((word, idx) => (
        <span
          key={`${word}-${idx}`}
          className="inline-block overflow-hidden align-bottom pb-[0.09em] -mb-[0.09em]"
        >
          <m.span
            initial={{ y: "100%", opacity: 0 }}
            animate={
              isInView ? { y: "0%", opacity: 1 } : { y: "100%", opacity: 0 }
            }
            transition={{
              duration: 0.58,
              delay: delay + idx * 0.05,
              ease: SMOOTH_EASE,
            }}
            className={`inline-block ${wordClassName}`}
          >
            {word}
            {idx < words.length - 1 ? "\u00A0" : ""}
          </m.span>
        </span>
      ))}
    </span>
  );

  if (as === "h1") return <h1 className={className}>{inner}</h1>;
  if (as === "h3") return <h3 className={className}>{inner}</h3>;
  if (as === "p") return <p className={className}>{inner}</p>;
  if (as === "span") return <span className={className}>{inner}</span>;
  return <h2 className={className}>{inner}</h2>;
}

interface ArchitecturalRuleProps {
  className?: string;
  delay?: number;
  tone?: "dark" | "light";
}

/**
 * Тонкая линия-разделитель, плавно раскрывающаяся при входе секции в кадр.
 */
export function ArchitecturalRule({
  className = "",
  delay = 0,
  tone = "dark",
}: ArchitecturalRuleProps) {
  const reduceMotion = useReducedMotion();
  const ref = useRef<HTMLDivElement | null>(null);
  const isInView = useInView(ref, { once: false, amount: "some" });
  const bg = tone === "light" ? "bg-[#F6F1E9]/25" : "bg-[#161210]/15";

  return (
    <div ref={ref} aria-hidden="true" className={`h-px w-full ${className}`}>
      <m.div
        initial={reduceMotion ? false : { scaleX: 0 }}
        animate={reduceMotion || isInView ? { scaleX: 1 } : { scaleX: 0 }}
        transition={{ duration: 0.65, delay, ease: SMOOTH_EASE }}
        className={`h-full w-full origin-left ${bg}`}
      />
    </div>
  );
}

export interface WipeImageData {
  key: string;
  src: string;
  alt: string;
  avifSrcSet?: string;
  webpSrcSet?: string;
  sizes?: string;
  imgClassName?: string;
}

interface WipeImageStageProps {
  image: WipeImageData;
  direction?: "horizontal" | "vertical";
  className?: string;
  pictureClassName?: string;
}

function StagePicture({
  image,
  pictureClassName = "block h-full w-full",
}: {
  image: WipeImageData;
  pictureClassName?: string;
}) {
  return (
    <picture className={pictureClassName}>
      {image.avifSrcSet && (
        <source
          type="image/avif"
          srcSet={image.avifSrcSet}
          sizes={image.sizes}
        />
      )}
      {image.webpSrcSet && (
        <source
          type="image/webp"
          srcSet={image.webpSrcSet}
          sizes={image.sizes}
        />
      )}
      <img
        src={image.src}
        alt={image.alt}
        loading="eager"
        decoding="async"
        className={image.imgClassName ?? "h-full w-full object-cover"}
      />
    </picture>
  );
}

/**
 * Бесшовная двухслойная смена фото в табах (Hero и Ритм дня):
 * использует только transform + opacity для максимальной плавности в Safari и на мобильных.
 */
export function WipeImageStage({
  image,
  direction = "horizontal",
  className = "relative h-full w-full overflow-hidden",
  pictureClassName = "block h-full w-full",
}: WipeImageStageProps) {
  const reduceMotion = useReducedMotion();
  const [layers, setLayers] = useState<{
    prev: WipeImageData | null;
    curr: WipeImageData;
  }>({ prev: null, curr: image });

  useEffect(() => {
    setLayers((state) => {
      if (state.curr.key === image.key) {
        if (
          state.curr.src === image.src &&
          state.curr.alt === image.alt &&
          state.curr.avifSrcSet === image.avifSrcSet &&
          state.curr.webpSrcSet === image.webpSrcSet &&
          state.curr.imgClassName === image.imgClassName
        ) {
          return state;
        }
        return { prev: state.prev, curr: image };
      }
      return { prev: state.curr, curr: image };
    });
  }, [image]);

  const activeKey = layers.curr.key;

  return (
    <div className={`relative overflow-hidden ${className}`}>
      {!reduceMotion && layers.prev && (
        <div
          aria-hidden="true"
          className="absolute inset-0 z-0 h-full w-full"
        >
          <StagePicture image={layers.prev} pictureClassName={pictureClassName} />
        </div>
      )}

      <m.div
        key={activeKey}
        initial={
          reduceMotion || !layers.prev
            ? false
            : direction === "horizontal"
              ? { opacity: 0, x: 24, scale: 1.04 }
              : { opacity: 0, y: 24, scale: 1.04 }
        }
        animate={{ opacity: 1, x: 0, y: 0, scale: 1 }}
        transition={{ duration: 0.48, ease: SMOOTH_EASE }}
        onAnimationComplete={() =>
          setLayers((state) =>
            state.curr.key === activeKey && state.prev
              ? { prev: null, curr: state.curr }
              : state,
          )
        }
        className="relative z-10 h-full w-full"
      >
        <StagePicture image={layers.curr} pictureClassName={pictureClassName} />
      </m.div>
    </div>
  );
}

/**
 * Компактный правый индекс глав (xl+) с точным определением текущей секции
 * по центру экрана (без багов частичных батчей IntersectionObserver при скролле вверх).
 */
export function ChapterRail({
  onNavigate,
}: {
  onNavigate?: (id: string) => void;
}) {
  const reduceMotion = useReducedMotion();
  const [activeId, setActiveId] = useState<string>("hero");

  useEffect(() => {
    let rafId = 0;

    const computeActiveChapter = () => {
      rafId = 0;
      const scrollY = window.scrollY;
      const viewportHeight = window.innerHeight;
      const docHeight = document.documentElement.scrollHeight;

      if (scrollY <= 40) {
        setActiveId((prev) => (prev === "hero" ? prev : "hero"));
        return;
      }

      if (scrollY + viewportHeight >= docHeight - 24) {
        const lastId = HOME_CHAPTERS[HOME_CHAPTERS.length - 1].id;
        setActiveId((prev) => (prev === lastId ? prev : lastId));
        return;
      }

      const probeY = viewportHeight * 0.42;
      let nextId: string = HOME_CHAPTERS[0].id;

      for (const ch of HOME_CHAPTERS) {
        const el = document.getElementById(ch.id);
        if (!el) continue;
        const rect = el.getBoundingClientRect();
        if (rect.top <= probeY) {
          nextId = ch.id;
        }
      }

      setActiveId((prev) => (prev === nextId ? prev : nextId));
    };

    const scheduleCheck = () => {
      if (rafId !== 0) return;
      rafId = window.requestAnimationFrame(computeActiveChapter);
    };

    computeActiveChapter();
    window.addEventListener("scroll", scheduleCheck, { passive: true });
    window.addEventListener("resize", scheduleCheck, { passive: true });

    return () => {
      if (rafId !== 0) window.cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", scheduleCheck);
      window.removeEventListener("resize", scheduleCheck);
    };
  }, []);

  const handleSelect = (id: string) => {
    setActiveId(id);
    if (onNavigate) {
      onNavigate(id);
      return;
    }
    const el = document.getElementById(id);
    if (!el) return;
    el.scrollIntoView({
      behavior: reduceMotion ? "auto" : "smooth",
      block: "start",
    });
  };

  return (
    <nav
      aria-label="Навигация по разделам витрины"
      className="fixed right-3.5 top-1/2 z-30 hidden -translate-y-1/2 flex-col items-end gap-3 xl:flex"
    >
      {HOME_CHAPTERS.map((ch) => {
        const isActive = activeId === ch.id;
        return (
          <button
            key={ch.id}
            type="button"
            onClick={() => handleSelect(ch.id)}
            aria-label={`Раздел ${ch.num}: ${ch.label}`}
            aria-current={isActive ? "true" : undefined}
            className="group relative flex items-center gap-2.5 rounded-full py-1 pl-2 pr-1 text-right transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#8C745D]"
          >
            <span
              className={`pointer-events-none translate-x-2 rounded-full border px-2.5 py-0.5 font-sans text-[10px] uppercase tracking-[0.18em] opacity-0 transition-all duration-200 group-hover:translate-x-0 group-hover:opacity-100 group-focus-visible:translate-x-0 group-focus-visible:opacity-100 ${
                isActive
                  ? "border-[#8C745D]/40 bg-[#F6F1E9]/95 text-[#161210]"
                  : "border-[#161210]/10 bg-[#F6F1E9]/95 text-[#72685F]"
              }`}
            >
              {ch.num} · {ch.label}
            </span>
            <span className="relative flex h-4 w-4 items-center justify-center rounded-full bg-[#F6F1E9]/90">
              <span
                className={`h-1.5 w-1.5 rounded-full transition-colors ${
                  isActive
                    ? "bg-[#8C745D]"
                    : "bg-[#8C745D]/40 group-hover:bg-[#8C745D]/80"
                }`}
              />
              {isActive && (
                <m.span
                  layoutId="chapterRailDot"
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
