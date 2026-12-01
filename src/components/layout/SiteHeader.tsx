"use client";

import { ArrowRight, Lock, X } from "lucide-react";
import { AnimatePresence, m, useReducedMotion } from "motion/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { ScrollProgressBar } from "@/components/motion/ScrollProgressBar";
import { withBasePath } from "@/lib/assets";
import { IS_STATIC_EXPORT, isStaticAdminAuthenticated } from "@/lib/staticCmsStore";

interface NavLinkItem {
  href: string;
  label: string;
  subtitle: string;
  number: string;
  previewImage: string;
  previewTag: string;
}

const PUBLIC_LINKS: NavLinkItem[] = [
  {
    href: "/",
    label: "Главная",
    subtitle: "Визитка и настроение дня",
    number: "01",
    previewImage: "/images/hero/hero-cappuccino-desktop.webp",
    previewTag: "Ателье вкуса",
  },
  {
    href: "/menu",
    label: "Меню",
    subtitle: "Напитки, завтраки, выпечка",
    number: "02",
    previewImage: "/images/editorial/beans-desktop.webp",
    previewTag: "Карта вкусов",
  },
  {
    href: "/about",
    label: "О нас",
    subtitle: "Философия и пространство",
    number: "03",
    previewImage: "/images/editorial/barista-desktop.webp",
    previewTag: "История и ритуал",
  },
  {
    href: "/contacts",
    label: "Контакты",
    subtitle: "Адрес, часы работы и визит",
    number: "04",
    previewImage: "/images/editorial/architecture-desktop.webp",
    previewTag: "Пространство и визит",
  },
];

const SMOOTH_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

interface SiteHeaderProps {
  brandName?: string;
}

/**
 * Единая фирменная навигация NOIR в новом редакционном стиле:
 * - Сохраняет высоту шапки (56px mobile / 76px desktop) на всех страницах.
 * - Desktop: парящая округлая боковая панель (460px) с живым превью-кадром при наведении на пункты.
 * - Mobile: полноэкранная выезжающая панель с округлыми карточками, safe-area и восстановлением скролла.
 * - Внизу панели — контрастная кнопка перехода в рабочую админ-панель CMS (/admin или /admin/login).
 */
export function SiteHeader({ brandName = "noir." }: SiteHeaderProps) {
  const pathname = usePathname() || "/";
  const reduceMotion = useReducedMotion();
  const [open, setOpen] = useState(false);
  const [adminHref, setAdminHref] = useState("/admin/login");
  const [hoveredHref, setHoveredHref] = useState<string | null>(null);

  const toggleBtnRef = useRef<HTMLButtonElement | null>(null);
  const drawerRef = useRef<HTMLElement | null>(null);
  const savedScrollYRef = useRef(0);
  const wasOpenRef = useRef(false);

  // Закрываем панель при смене маршрута
  useEffect(() => {
    setOpen(false);
    setHoveredHref(null);
  }, [pathname]);

  // Предзагружаем мини-превью разделов при открытии меню
  useEffect(() => {
    if (!open) return;
    PUBLIC_LINKS.forEach((item) => {
      const img = new window.Image();
      img.decoding = "async";
      img.src = withBasePath(item.previewImage);
    });
  }, [open]);

  // Проверяем наличие активной сессии при открытии меню, чтобы направлять сразу в /admin или /admin/login
  useEffect(() => {
    if (!open) return;
    if (IS_STATIC_EXPORT) {
      setAdminHref(isStaticAdminAuthenticated() ? "/admin" : "/admin/login");
      return;
    }
    let active = true;
    fetch("/api/auth/me", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { authenticated?: boolean } | null) => {
        if (active && data?.authenticated) {
          setAdminHref("/admin");
        } else if (active) {
          setAdminHref("/admin/login");
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [open]);

  // Блокировка прокрутки с восстановлением позиции (особенно важно для iOS Safari) + Escape + Focus-Trap
  useEffect(() => {
    if (open) {
      wasOpenRef.current = true;
      savedScrollYRef.current = window.scrollY;
      document.body.style.position = "fixed";
      document.body.style.top = `-${savedScrollYRef.current}px`;
      document.body.style.left = "0";
      document.body.style.right = "0";
      document.body.style.width = "100%";

      const focusTimer = window.setTimeout(() => {
        const firstLink = drawerRef.current?.querySelector<HTMLElement>("a, button");
        firstLink?.focus();
      }, 90);

      const handleKeyDown = (event: KeyboardEvent) => {
        if (event.key === "Escape") {
          event.preventDefault();
          setOpen(false);
          return;
        }
        if (event.key === "Tab" && drawerRef.current) {
          const focusables = Array.from(
            drawerRef.current.querySelectorAll<HTMLElement>(
              "a[href], button:not([disabled])",
            ),
          );
          if (focusables.length === 0) return;
          const first = focusables[0];
          const last = focusables[focusables.length - 1];
          if (event.shiftKey && document.activeElement === first) {
            event.preventDefault();
            last.focus();
          } else if (!event.shiftKey && document.activeElement === last) {
            event.preventDefault();
            first.focus();
          }
        }
      };

      window.addEventListener("keydown", handleKeyDown);
      return () => {
        window.clearTimeout(focusTimer);
        window.removeEventListener("keydown", handleKeyDown);
      };
    } else if (wasOpenRef.current) {
      wasOpenRef.current = false;
      const y = savedScrollYRef.current;
      document.body.style.position = "";
      document.body.style.top = "";
      document.body.style.left = "";
      document.body.style.right = "";
      document.body.style.width = "";
      window.scrollTo({ top: y, behavior: "instant" });
      toggleBtnRef.current?.focus();
    }
  }, [open]);

  const activeNavItem = useMemo(() => {
    const matched =
      PUBLIC_LINKS.find((item) =>
        item.href === "/"
          ? pathname === "/"
          : pathname.startsWith(item.href),
      ) ?? PUBLIC_LINKS[0];

    if (hoveredHref) {
      return (
        PUBLIC_LINKS.find((item) => item.href === hoveredHref) ?? matched
      );
    }
    return matched;
  }, [pathname, hoveredHref]);

  const cleanBrand = brandName.endsWith(".") ? brandName.slice(0, -1) : brandName;

  return (
    <>
      <header className="fixed inset-x-0 top-0 z-50 border-b border-[#161210]/10 bg-[#F6F1E9]/94 backdrop-blur-md pt-[env(safe-area-inset-top,0px)]">
        <div className="mx-auto flex h-[56px] max-w-[1600px] items-center justify-between px-5 sm:px-8 lg:h-[76px] lg:px-12 xl:px-16">
          <Link
            href="/"
            aria-label="noir. — на главную"
            onClick={() => setOpen(false)}
            className="font-serif text-[29px] font-medium leading-none tracking-[-0.03em] text-[#161210] transition-opacity duration-300 hover:opacity-75 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#8C745D] lg:text-[33px]"
          >
            {cleanBrand}
            <span className="text-[#8C745D]">.</span>
          </Link>

          <div className="flex items-center gap-4">
            <Link
              href="/menu"
              className="hidden rounded-full px-3.5 py-2 font-sans text-[11px] font-medium uppercase tracking-[0.18em] text-[#4F4740] transition-colors hover:bg-[#EFE8DC]/75 hover:text-[#161210] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#8C745D] sm:inline-block"
            >
              Меню
            </Link>

            <button
              ref={toggleBtnRef}
              type="button"
              onClick={() => setOpen((prev) => !prev)}
              aria-expanded={open}
              aria-controls="noir-navigation-drawer"
              aria-label={open ? "Закрыть навигацию" : "Открыть навигацию"}
              className="group -mr-2 inline-flex h-11 min-w-[44px] cursor-pointer items-center justify-center gap-3 rounded-full px-3 text-[#161210] transition-colors hover:bg-[#EFE8DC]/75 active:opacity-75 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#8C745D]"
            >
              <span className="hidden font-sans text-[11px] font-medium uppercase tracking-[0.18em] text-[#4F4740] transition-colors group-hover:text-[#161210] lg:inline">
                {open ? "Закрыть" : "Навигация"}
              </span>
              <span className="relative flex h-[13px] w-[22px] flex-col justify-between">
                <span
                  className={`block h-[1.25px] w-full bg-[#161210] transition-transform duration-300 [transition-timing-function:var(--ease-noir)] ${
                    open ? "translate-y-[6px] rotate-45" : ""
                  }`}
                />
                <span
                  className={`block h-[1.25px] bg-[#161210] transition-all duration-300 [transition-timing-function:var(--ease-noir)] ${
                    open
                      ? "w-full -translate-y-[5.75px] -rotate-45"
                      : "ml-auto w-[15px] group-hover:w-full"
                  }`}
                />
              </span>
            </button>
          </div>
        </div>
        <ScrollProgressBar />
      </header>

      <AnimatePresence>
        {open && (
          <>
            {/* Затемнение фона (клик закрывает панель) */}
            <m.div
              key="nav-backdrop"
              initial={reduceMotion ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={reduceMotion ? undefined : { opacity: 0 }}
              transition={{ duration: 0.24, ease: "easeOut" }}
              onClick={() => setOpen(false)}
              aria-hidden="true"
              className="fixed inset-0 z-[55] bg-[#161210]/52 backdrop-blur-[2px]"
            />

            {/* Парящая боковая студийная панель на Desktop (460px) и полноэкранная на Mobile */}
            <m.aside
              key="nav-drawer"
              ref={drawerRef}
              id="noir-navigation-drawer"
              role="dialog"
              aria-modal="true"
              aria-label="Навигация NOIR COFFEE"
              initial={reduceMotion ? false : { x: "100%", opacity: 0.92 }}
              animate={{ x: 0, opacity: 1 }}
              exit={reduceMotion ? undefined : { x: "100%", opacity: 0.92 }}
              transition={{ duration: 0.34, ease: SMOOTH_EASE }}
              className="fixed inset-y-0 right-0 z-[60] flex w-full flex-col justify-between overflow-y-auto border-l border-[#161210]/12 bg-[#F6F1E9] px-5 pt-[calc(20px+env(safe-area-inset-top,0px))] pb-[calc(24px+env(safe-area-inset-bottom,0px))] shadow-[-24px_0_70px_rgba(22,18,16,0.22)] sm:px-8 lg:inset-y-3 lg:right-3 lg:w-[460px] lg:rounded-[28px] lg:border lg:px-8 lg:py-7"
            >
              {/* Верхняя строка панели */}
              <div className="flex items-center justify-between border-b border-[#161210]/10 pb-4">
                <div className="flex items-center gap-3">
                  <span className="inline-block h-px w-6 bg-[#8C745D]" />
                  <span className="font-sans text-[10.5px] font-medium uppercase tracking-[0.26em] text-[#7A624B]">
                    {cleanBrand}. · Навигация
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="Закрыть панель"
                  className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-[#161210]/14 bg-[#FAF6F0] text-[#161210] transition-colors hover:border-[#161210] hover:bg-[#161210] hover:text-[#F6F1E9] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8C745D]"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>

              {/* Живое мини-превью раздела (обновляется при наведении на пункты меню) */}
              <div className="mt-5 hidden overflow-hidden rounded-[20px] border border-[#161210]/10 bg-[#161210] sm:block">
                <div className="relative aspect-[16/6.2] w-full overflow-hidden">
                  <AnimatePresence mode="wait">
                    <m.img
                      key={activeNavItem.href}
                      src={withBasePath(activeNavItem.previewImage)}
                      alt={activeNavItem.label}
                      initial={reduceMotion ? false : { opacity: 0, scale: 1.05 }}
                      animate={{ opacity: 0.88, scale: 1 }}
                      exit={reduceMotion ? undefined : { opacity: 0 }}
                      transition={{ duration: 0.32, ease: SMOOTH_EASE }}
                      className="h-full w-full object-cover"
                    />
                  </AnimatePresence>
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#161210]/80 via-[#161210]/15 to-transparent"
                  />
                  <div className="absolute bottom-3 left-4 right-4 flex items-center justify-between text-[#F6F1E9]">
                    <span className="font-sans text-[10px] uppercase tracking-[0.22em] text-[#D7C3AE]">
                      {activeNavItem.number} · {activeNavItem.previewTag}
                    </span>
                    <span className="font-serif text-[16px] italic text-[#F6F1E9]">
                      {activeNavItem.label}
                    </span>
                  </div>
                </div>
              </div>

              {/* Основные разделы с округлыми интерактивными строками */}
              <nav aria-label="Основные разделы" className="my-auto py-5">
                <ul className="space-y-2">
                  {PUBLIC_LINKS.map((item, idx) => {
                    const isActive =
                      item.href === "/"
                        ? pathname === "/"
                        : pathname.startsWith(item.href);

                    return (
                      <m.li
                        key={item.href}
                        initial={reduceMotion ? false : { opacity: 0, y: 12 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{
                          duration: 0.32,
                          delay: 0.05 + idx * 0.045,
                          ease: SMOOTH_EASE,
                        }}
                      >
                        <Link
                          href={item.href}
                          onClick={() => setOpen(false)}
                          onMouseEnter={() => setHoveredHref(item.href)}
                          onFocus={() => setHoveredHref(item.href)}
                          onMouseLeave={() => setHoveredHref(null)}
                          aria-current={isActive ? "page" : undefined}
                          className={`group flex items-center justify-between rounded-[20px] border px-4 py-3.5 transition-all duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8C745D] ${
                            isActive
                              ? "border-[#8C745D]/35 bg-[#EFE8DC]/90"
                              : "border-transparent bg-[#FAF6F0]/70 hover:border-[#161210]/12 hover:bg-[#FAF6F0]"
                          }`}
                        >
                          <div>
                            <div className="flex items-baseline gap-3">
                              <span className="font-sans text-[10px] font-medium tracking-[0.2em] text-[#7A624B]">
                                {item.number}
                              </span>
                              <span
                                className={`font-serif text-[clamp(1.75rem,5.5vw,2.25rem)] font-light leading-[1.06] tracking-[-0.02em] transition-colors ${
                                  isActive
                                    ? "italic text-[#5B4837]"
                                    : "text-[#161210] group-hover:text-[#5B4837]"
                                }`}
                              >
                                {item.label}
                                {isActive && (
                                  <span className="not-italic text-[#8C745D]">.</span>
                                )}
                              </span>
                            </div>
                            <p className="mt-1 pl-7 font-sans text-[12px] text-[#5C534B]">
                              {item.subtitle}
                            </p>
                          </div>

                          <span
                            aria-hidden="true"
                            className={`ml-3 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border transition-all duration-300 ${
                              isActive
                                ? "border-[#161210] bg-[#161210] text-[#F6F1E9]"
                                : "border-[#161210]/15 bg-[#F6F1E9] text-[#5B4837] group-hover:translate-x-0.5 group-hover:border-[#161210] group-hover:bg-[#161210] group-hover:text-[#F6F1E9]"
                            }`}
                          >
                            <ArrowRight className="h-3.5 w-3.5" />
                          </span>
                        </Link>
                      </m.li>
                    );
                  })}
                </ul>
              </nav>

              {/* Нижний блок: слоган + контрастная кнопка админ-панели CMS */}
              <div className="flex flex-col gap-4 border-t border-[#161210]/10 pt-5">
                <p className="font-sans text-[12.5px] leading-[1.55] text-[#5C534B]">
                  Кофе с характером. Пространство, где можно замедлиться.
                </p>

                <Link
                  href={adminHref}
                  onClick={() => setOpen(false)}
                  className="group flex min-h-[48px] items-center justify-between rounded-full bg-[#161210] px-5 font-sans text-[11px] font-medium uppercase tracking-[0.18em] text-[#F6F1E9] shadow-[0_10px_24px_-12px_rgba(22,18,16,0.45)] transition-colors duration-300 hover:bg-[#3A2C22] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8C745D]"
                >
                  <span className="inline-flex items-center gap-2.5">
                    <Lock className="h-3.5 w-3.5 text-[#D7C3AE]" aria-hidden="true" />
                    <span>Админ-панель CMS</span>
                  </span>
                  <span
                    aria-hidden="true"
                    className="text-[#D7C3AE] transition-transform duration-300 group-hover:translate-x-1"
                  >
                    →
                  </span>
                </Link>

                <div className="flex items-center justify-between px-1 font-sans text-[10px] uppercase tracking-[0.16em] text-[#7D7369]">
                  <span>
                    {IS_STATIC_EXPORT ? "Browser CMS активна" : "Защищённый вход"}
                  </span>
                  <span>Signature Edition</span>
                </div>
              </div>
            </m.aside>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
