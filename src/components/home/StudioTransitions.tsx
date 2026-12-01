"use client";

import {
  m,
  useInView,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from "motion/react";
import { type ReactNode, useEffect, useRef, useState } from "react";

const STUDIO_EASE: [number, number, number, number] = [0.76, 0, 0.24, 1];
const REVEAL_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

export const HOME_CHAPTERS = [
  { id: "hero", num: "01", label: "Ателье" },
  { id: "act-ritual", num: "02", label: "Ритуал" },
  { id: "act-craft", num: "03", label: "Ремесло" },
  { id: "act-rhythm", num: "04", label: "Ритм дня" },
  { id: "act-visit", num: "05", label: "Пространство" },
] as const;

export type HomeChapterItem = (typeof HOME_CHAPTERS)[number];

/**
 * Кинематографическое вступительное раскрытие шторки на главном экране.
 * Всегда имеет pointer-events-none и не блокирует клики или скролл.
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
        transition={{ duration: 0.58, delay: 0.08, ease: STUDIO_EASE }}
        className="absolute inset-x-0 top-0 h-1/2 origin-top bg-[#161210] will-change-transform"
      />
      <m.div
        initial={{ scaleY: 1 }}
        animate={{ scaleY: 0 }}
        transition={{ duration: 0.58, delay: 0.08, ease: STUDIO_EASE }}
        onAnimationComplete={() => setVisible(false)}
        className="absolute inset-x-0 bottom-0 h-1/2 origin-bottom bg-[#161210] will-change-transform"
      />
      <m.div
        initial={{ scaleX: 0, opacity: 0.9 }}
        animate={{ scaleX: 1, opacity: 0 }}
        transition={{ duration: 0.52, ease: REVEAL_EASE }}
        className="absolute inset-x-0 top-1/2 h-px -translate-y-1/2 origin-center bg-[#8C745D]/75 will-change-transform"
      />
    </div>
  );
}

/**
 * Шторный переход между главами при клике по ChapterRail или межсекционному шву.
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
          duration: isEntering ? 0.26 : 0.36,
          ease: STUDIO_EASE,
        }}
        className={`flex h-full w-full flex-col items-center justify-center bg-[#161210] px-6 text-center text-[#F6F1E9] will-change-transform ${
          isEntering ? "origin-bottom" : "origin-top"
        }`}
      >
        <m.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: isEntering ? 1 : 0, y: isEntering ? 0 : -12 }}
          transition={{ duration: 0.22, ease: REVEAL_EASE }}
          className="flex flex-col items-center"
        >
          <span className="font-sans text-[11px] uppercase tracking-[0.3em] text-[#D7C3AE]">
            Глава {target.num}
          </span>
          <span className="mt-3 font-serif text-[clamp(2rem,4vw,3.4rem)] font-light tracking-tight text-[#F6F1E9]">
            {target.label}
          </span>
          <span className="mt-4 block h-px w-24 bg-[#8C745D]" />
        </m.div>
      </m.div>
    </div>
  );
}

/**
 * Уводит выходящий раздел в глубину при прокрутке к следующей главе.
 */
export function SectionDepthExit({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  const reduceMotion = useReducedMotion();
  const ref = useRef<HTMLDivElement | null>(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start start", "end start"],
  });
  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 120,
    damping: 26,
    mass: 0.4,
  });

  const scale = useTransform(smoothProgress, [0.55, 1], [1, 0.945]);
  const opacity = useTransform(smoothProgress, [0.6, 1], [1, 0.42]);
  const y = useTransform(smoothProgress, [0.5, 1], [0, 36]);

  return (
    <div ref={ref} className={`relative ${className}`}>
      <m.div
        style={reduceMotion ? undefined : { scale, opacity, y }}
        className="will-change-transform"
      >
        {children}
      </m.div>
    </div>
  );
}

/**
 * Поднимает и раскрывает входящий раздел как студийный архитектурный лист.
 */
export function SectionSheetReveal({
  children,
  className = "",
  variant = "sheet",
  overlapDark = false,
}: {
  children: ReactNode;
  className?: string;
  variant?: "sheet" | "frame" | "curtain";
  overlapDark?: boolean;
}) {
  const reduceMotion = useReducedMotion();
  const ref = useRef<HTMLDivElement | null>(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start end", "start 28%"],
  });
  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 125,
    damping: 26,
    mass: 0.45,
  });

  const sheetClip = useTransform(
    smoothProgress,
    [0, 1],
    ["inset(4% 3% 0% 3% round 28px)", "inset(0% 0% 0% 0% round 0px)"],
  );
  const curtainClip = useTransform(
    smoothProgress,
    [0, 1],
    ["inset(0% 4.5% 0% 4.5% round 28px)", "inset(0% 0% 0% 0% round 0px)"],
  );
  const frameClip = useTransform(
    smoothProgress,
    [0, 1],
    ["inset(6% 4% 0% 4% round 26px)", "inset(0% 0% 0% 0% round 0px)"],
  );

  const sheetY = useTransform(smoothProgress, [0, 1], [44, 0]);
  const sheetScale = useTransform(smoothProgress, [0, 1], [0.965, 1]);
  const curtainScale = useTransform(smoothProgress, [0, 1], [0.97, 1]);

  const clipPath =
    variant === "curtain"
      ? curtainClip
      : variant === "frame"
        ? frameClip
        : sheetClip;

  const overlapClasses = overlapDark
    ? "relative z-20 -mt-10 rounded-t-[30px] bg-[#F6F1E9] shadow-[0_-24px_60px_-20px_rgba(22,18,16,0.34)]"
    : "";

  return (
    <div ref={ref} className={`${overlapClasses} ${className}`}>
      <m.div
        style={
          reduceMotion
            ? undefined
            : variant === "curtain"
              ? { clipPath, scale: curtainScale }
              : variant === "frame"
                ? { clipPath }
                : { clipPath, y: sheetY, scale: sheetScale }
        }
        className="will-change-[clip-path,transform]"
      >
        {children}
      </m.div>
    </div>
  );
}

interface SectionTransitionSeamProps {
  fromNum: string;
  fromLabel: string;
  toNum: string;
  toLabel: string;
  targetId: string;
  onJump?: (id: string) => void;
  tone?: "ivory" | "dark" | "sand";
  className?: string;
}

/**
 * Интерактивный скролл-управляемый шов-переход на стыке двух соседних разделов.
 */
export function SectionTransitionSeam({
  fromNum,
  fromLabel,
  toNum,
  toLabel,
  targetId,
  onJump,
  tone = "ivory",
  className = "",
}: SectionTransitionSeamProps) {
  const reduceMotion = useReducedMotion();
  const seamRef = useRef<HTMLDivElement | null>(null);
  const { scrollYProgress } = useScroll({
    target: seamRef,
    offset: ["start end", "end start"],
  });
  const smooth = useSpring(scrollYProgress, {
    stiffness: 130,
    damping: 26,
    mass: 0.35,
  });

  const lineScaleX = useTransform(smooth, [0.1, 0.7], [0.15, 1]);
  const leftX = useTransform(smooth, [0, 1], [-18, 10]);
  const rightX = useTransform(smooth, [0, 1], [18, -10]);
  const compassRotate = useTransform(smooth, [0, 1], [0, 180]);

  const palette =
    tone === "dark"
      ? {
          wrap: "bg-[#161210] text-[#D7C3AE] border-[#F6F1E9]/10",
          line: "bg-[#8C745D]/45",
          btn: "border-[#F6F1E9]/25 bg-[#221B17] text-[#F6F1E9] hover:border-[#D7C3AE] hover:bg-[#D7C3AE] hover:text-[#161210]",
          muted: "text-[#C5B19D]",
        }
      : tone === "sand"
        ? {
            wrap: "bg-[#EFE8DC]/75 text-[#5C534B] border-[#161210]/10",
            line: "bg-[#8C745D]/45",
            btn: "border-[#161210]/20 bg-[#F6F1E9] text-[#161210] hover:border-[#161210] hover:bg-[#161210] hover:text-[#F6F1E9]",
            muted: "text-[#6D6257]",
          }
        : {
            wrap: "bg-transparent text-[#5C534B] border-[#161210]/10",
            line: "bg-[#8C745D]/40",
            btn: "border-[#161210]/18 bg-[#F6F1E9] text-[#161210] hover:border-[#161210] hover:bg-[#161210] hover:text-[#F6F1E9]",
            muted: "text-[#7A624B]",
          };

  const handleClick = () => {
    if (onJump) {
      onJump(targetId);
      return;
    }
    const el = document.getElementById(targetId);
    if (!el) return;
    el.scrollIntoView({
      behavior: reduceMotion ? "auto" : "smooth",
      block: "start",
    });
  };

  return (
    <div
      ref={seamRef}
      className={`border-y py-4 sm:py-5 ${palette.wrap} ${className}`}
    >
      <div className="mx-auto flex max-w-[1380px] items-center gap-3 px-5 sm:gap-5 sm:px-8 lg:px-12">
        <m.span
          style={reduceMotion ? undefined : { x: leftX }}
          className={`shrink-0 font-sans text-[10px] uppercase tracking-[0.22em] will-change-transform ${palette.muted}`}
        >
          {fromNum} · {fromLabel}
        </m.span>

        <div className="relative flex flex-1 items-center justify-center">
          <div className="h-px w-full overflow-hidden bg-current/10">
            <m.div
              style={reduceMotion ? undefined : { scaleX: lineScaleX }}
              className={`h-full w-full origin-left ${palette.line} will-change-transform`}
            />
          </div>

          <button
            type="button"
            onClick={handleClick}
            aria-label={`Перейти к разделу ${toNum}: ${toLabel}`}
            className={`group absolute flex h-9 w-9 items-center justify-center rounded-full border shadow-sm transition-colors duration-300 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#8C745D] ${palette.btn}`}
          >
            <m.span
              aria-hidden="true"
              style={reduceMotion ? undefined : { rotate: compassRotate }}
              className="pointer-events-none absolute inset-1 rounded-full border border-dashed border-current/35"
            />
            <span aria-hidden="true" className="relative z-10 text-xs leading-none">
              ↓
            </span>
          </button>
        </div>

        <m.button
          type="button"
          onClick={handleClick}
          style={reduceMotion ? undefined : { x: rightX }}
          className="shrink-0 font-sans text-[10px] uppercase tracking-[0.22em] transition-opacity hover:opacity-75 will-change-transform"
        >
          {toNum} · {toLabel}
        </m.button>
      </div>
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
 * Пословное масочное появление заголовка с лёгким поворотом, как в шоукейсах диджитал-студий.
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
  const isInView = useInView(containerRef, { once: true, amount: "some" });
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
            initial={{ y: "108%", rotate: 1.5, opacity: 0 }}
            animate={
              isInView
                ? { y: "0%", rotate: 0, opacity: 1 }
                : { y: "108%", rotate: 1.5, opacity: 0 }
            }
            transition={{
              duration: 0.66,
              delay: delay + idx * 0.06,
              ease: REVEAL_EASE,
            }}
            className={`inline-block origin-bottom-left will-change-transform ${wordClassName}`}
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
 * Архитектурная линия-разделитель, прорисовывающаяся слева направо при входе в кадр.
 */
export function ArchitecturalRule({
  className = "",
  delay = 0,
  tone = "dark",
}: ArchitecturalRuleProps) {
  const reduceMotion = useReducedMotion();
  const bg = tone === "light" ? "bg-[#F6F1E9]/25" : "bg-[#161210]/15";

  return (
    <m.div
      aria-hidden="true"
      initial={reduceMotion ? false : { scaleX: 0 }}
      whileInView={reduceMotion ? undefined : { scaleX: 1 }}
      viewport={{ once: true, amount: 0.4 }}
      transition={{ duration: 0.72, delay, ease: REVEAL_EASE }}
      className={`h-px w-full origin-left ${bg} ${className}`}
    />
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
 * Двухслойный кадр для бесшовного студийного шторного перехода между сценами:
 * предыдущий кадр остаётся на подложке z-0, пока новый раскрывается через clip-path.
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
  const startClip =
    direction === "horizontal"
      ? "inset(0% 0% 0% 100%)"
      : "inset(100% 0% 0% 0%)";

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
            : { clipPath: startClip, scale: 1.09 }
        }
        animate={{ clipPath: "inset(0% 0% 0% 0%)", scale: 1 }}
        transition={{ duration: 0.62, ease: STUDIO_EASE }}
        onAnimationComplete={() =>
          setLayers((state) =>
            state.curr.key === activeKey && state.prev
              ? { prev: null, curr: state.curr }
              : state,
          )
        }
        className="relative z-10 h-full w-full will-change-[clip-path,transform]"
      >
        <StagePicture image={layers.curr} pictureClassName={pictureClassName} />
      </m.div>

      {!reduceMotion && layers.prev && (
        <m.div
          key={`glint-${activeKey}`}
          aria-hidden="true"
          initial={
            direction === "horizontal"
              ? { x: "100%", opacity: 0.85 }
              : { y: "100%", opacity: 0.85 }
          }
          animate={
            direction === "horizontal"
              ? { x: "-100%", opacity: 0 }
              : { y: "-100%", opacity: 0 }
          }
          transition={{ duration: 0.62, ease: STUDIO_EASE }}
          className={
            direction === "horizontal"
              ? "pointer-events-none absolute inset-0 z-20 bg-gradient-to-r from-transparent via-[#F6F1E9]/20 to-transparent will-change-transform"
              : "pointer-events-none absolute inset-0 z-20 bg-gradient-to-t from-transparent via-[#F6F1E9]/20 to-transparent will-change-transform"
          }
        />
      )}
    </div>
  );
}

/**
 * Боковой индекс глав витрины для десктопа (xl+) с вертикальной линией прогресса.
 */
export function ChapterRail({
  onNavigate,
}: {
  onNavigate?: (id: string) => void;
}) {
  const reduceMotion = useReducedMotion();
  const [activeId, setActiveId] = useState<string>("hero");
  const { scrollYProgress } = useScroll();
  const railScaleY = useSpring(scrollYProgress, {
    stiffness: 160,
    damping: 28,
  });

  useEffect(() => {
    const elements = HOME_CHAPTERS.map((ch) =>
      document.getElementById(ch.id),
    ).filter((el): el is HTMLElement => Boolean(el));
    if (!elements.length) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const intersecting = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (intersecting[0]?.target.id) {
          setActiveId(intersecting[0].target.id);
        }
      },
      {
        rootMargin: "-35% 0px -45% 0px",
        threshold: [0, 0.25, 0.5],
      },
    );

    elements.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  const handleSelect = (id: string) => {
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
      <div className="relative flex flex-col items-end gap-3">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-3 right-[11px] top-3 w-px bg-[#8C745D]/20"
        >
          <m.span
            style={reduceMotion ? undefined : { scaleY: railScaleY }}
            className="block h-full w-full origin-top bg-[#8C745D]/75 will-change-transform"
          />
        </div>

        {HOME_CHAPTERS.map((ch) => {
          const isActive = activeId === ch.id;
          return (
            <button
              key={ch.id}
              type="button"
              onClick={() => handleSelect(ch.id)}
              aria-label={`Раздел ${ch.num}: ${ch.label}`}
              aria-current={isActive ? "true" : undefined}
              className="group relative z-10 flex items-center gap-2.5 rounded-full py-1 pl-2 pr-1 text-right transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#8C745D]"
            >
              <span
                className={`pointer-events-none translate-x-2 rounded-full border px-2.5 py-0.5 font-sans text-[10px] uppercase tracking-[0.18em] opacity-0 backdrop-blur-sm transition-all duration-300 group-hover:translate-x-0 group-hover:opacity-100 group-focus-visible:translate-x-0 group-focus-visible:opacity-100 ${
                  isActive
                    ? "border-[#8C745D]/40 bg-[#F6F1E9]/95 text-[#161210]"
                    : "border-[#161210]/10 bg-[#F6F1E9]/90 text-[#72685F]"
                }`}
              >
                {ch.num} · {ch.label}
              </span>
              <span className="relative flex h-4 w-4 items-center justify-center rounded-full bg-[#F6F1E9]">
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
      </div>
    </nav>
  );
}
