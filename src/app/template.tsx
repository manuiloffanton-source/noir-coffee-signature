"use client";

import { m, useReducedMotion } from "motion/react";
import { usePathname } from "next/navigation";

/**
 * Фирменный межстраничный переход NOIR:
 * Короткий деликатный вход новой композиции (280–340 ms) + мягкое раскрытие
 * кремово-кофейной вуали сверху без блокировки кликов и искусственных лоадеров.
 * Для /admin оставляется чистая моментальная отрисовка без декоративных задержек.
 */
export default function Template({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const reduceMotion = useReducedMotion();
  const isAdmin = pathname?.startsWith("/admin");

  if (reduceMotion || isAdmin) {
    return <>{children}</>;
  }

  return (
    <div className="relative">
      {/* Короткое раскрытие фирменной кремовой вуали без блокировки взаимодействия */}
      <m.div
        key={`veil-${pathname}`}
        aria-hidden="true"
        initial={{ scaleY: 1, opacity: 0.92 }}
        animate={{ scaleY: 0, opacity: 0 }}
        transition={{ duration: 0.34, ease: [0.22, 1, 0.36, 1] }}
        className="pointer-events-none fixed inset-0 z-[70] origin-top bg-ivory"
      />
      <m.div
        key={`page-${pathname}`}
        initial={{ opacity: 0.01, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
      >
        {children}
      </m.div>
    </div>
  );
}
