"use client";

import {
  m,
  useMotionValue,
  useReducedMotion,
  useSpring,
} from "motion/react";
import type { ReactNode } from "react";

interface MagneticButtonProps {
  children: ReactNode;
  className?: string;
  strength?: number;
}

/**
 * Тактильная магнитная обёртка для кнопок NOIR:
 * на десктопе мягко притягивается к курсору с двойной глубиной для внутреннего слоя.
 */
export function MagneticButton({
  children,
  className = "",
  strength = 0.24,
}: MagneticButtonProps) {
  const reduceMotion = useReducedMotion();
  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);
  const innerRawX = useMotionValue(0);
  const innerRawY = useMotionValue(0);

  const springConfig = { stiffness: 260, damping: 18, mass: 0.6 };
  const x = useSpring(rawX, springConfig);
  const y = useSpring(rawY, springConfig);
  const innerX = useSpring(innerRawX, springConfig);
  const innerY = useSpring(innerRawY, springConfig);

  function handlePointerMove(e: React.PointerEvent<HTMLDivElement>) {
    if (reduceMotion || e.pointerType === "touch") return;
    const rect = e.currentTarget.getBoundingClientRect();
    const dx = e.clientX - (rect.left + rect.width / 2);
    const dy = e.clientY - (rect.top + rect.height / 2);
    rawX.set(dx * strength);
    rawY.set(dy * strength);
    innerRawX.set(dx * strength * 0.45);
    innerRawY.set(dy * strength * 0.45);
  }

  function handlePointerLeave() {
    rawX.set(0);
    rawY.set(0);
    innerRawX.set(0);
    innerRawY.set(0);
  }

  return (
    <m.div
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      style={reduceMotion ? undefined : { x, y }}
      whileTap={reduceMotion ? undefined : { scale: 0.97 }}
      className={`inline-block will-change-transform ${className}`}
    >
      <m.div
        style={reduceMotion ? undefined : { x: innerX, y: innerY }}
        className="w-full"
      >
        {children}
      </m.div>
    </m.div>
  );
}
