"use client";

import { m, useInView, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";

const STUDIO_EASE: [number, number, number, number] = [0.76, 0, 0.24, 1];
const REVEAL_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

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

const CHAPTERS = [
  { id: "hero", num: "01", label: "Ателье" },
  { id: "act-ritual", num: "02", label: "Ритуал" },
  { id: "act-craft", num: "03", label: "Ремесло" },
  { id: "act-rhythm", num: "04", label: "Ритм дня" },
  { id: "act-visit", num: "05", label: "Пространство" },
] as const;

/**
 * Боковой индекс глав витрины для десктопа (xl+), мягко подсвечивающий текущий акт.
 */
export function ChapterRail() {
  const reduceMotion = useReducedMotion();
  const [activeId, setActiveId] = useState<string>("hero");

  useEffect(() => {
    const elements = CHAPTERS.map((ch) => document.getElementById(ch.id)).filter(
      (el): el is HTMLElement => Boolean(el),
    );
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
        rootMargin: "-40% 0px -45% 0px",
        threshold: [0, 0.25, 0.5],
      },
    );

    elements.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  const scrollToChapter = (id: string) => {
    const el = document.getElementById(id);
    if (!el) return;
    el.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
  };

  return (
    <nav
      aria-label="Навигация по разделам витрины"
      className="fixed right-3.5 top-1/2 z-30 hidden -translate-y-1/2 flex-col items-end gap-3 xl:flex"
    >
      {CHAPTERS.map((ch) => {
        const isActive = activeId === ch.id;
        return (
          <button
            key={ch.id}
            type="button"
            onClick={() => scrollToChapter(ch.id)}
            aria-label={`Раздел ${ch.num}: ${ch.label}`}
            aria-current={isActive ? "true" : undefined}
            className="group flex items-center gap-2.5 rounded-full py-1 pl-2 pr-1 text-right transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#8C745D]"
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
            <span className="relative flex h-4 w-4 items-center justify-center">
              <span
                className={`h-1.5 w-1.5 rounded-full transition-colors ${
                  isActive
                    ? "bg-[#8C745D]"
                    : "bg-[#8C745D]/35 group-hover:bg-[#8C745D]/75"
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
