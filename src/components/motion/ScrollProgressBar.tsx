"use client";

import { m, useReducedMotion, useScroll, useSpring } from "motion/react";

/**
 * Тонкая линия прогресса чтения (2px) под фиксированной шапкой NOIR.
 */
export function ScrollProgressBar() {
  const reduceMotion = useReducedMotion();
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 240,
    damping: 32,
    restDelta: 0.001,
  });

  if (reduceMotion) return null;

  return (
    <m.div
      aria-hidden="true"
      style={{ scaleX }}
      className="pointer-events-none absolute inset-x-0 bottom-0 h-[1.5px] origin-left bg-mocha/85"
    />
  );
}
