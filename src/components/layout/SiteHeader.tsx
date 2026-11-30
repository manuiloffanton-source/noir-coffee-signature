"use client";

import { Lock } from "lucide-react";
import { AnimatePresence, m } from "motion/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ScrollProgressBar } from "@/components/motion/ScrollProgressBar";
import { IS_STATIC_EXPORT, isStaticAdminAuthenticated } from "@/lib/staticCmsStore";

interface NavLinkItem {
  href: string;
  label: string;
  subtitle: string;
  number: string;
}

const PUBLIC_LINKS: NavLinkItem[] = [
  { href: "/", label: "Главная", subtitle: "Визитка и настроение дня", number: "01" },
  { href: "/menu", label: "Меню", subtitle: "Напитки, завтраки, выпечка", number: "02" },
  { href: "/about", label: "О нас", subtitle: "Философия и пространство", number: "03" },
  { href: "/contacts", label: "Контакты", subtitle: "Адрес, часы работы и визит", number: "04" },
];

interface SiteHeaderProps {
  brandName?: string;
}

/**
 * Единая фирменная навигация NOIR для всех публичных страниц:
 * - Слева логотип noir., справа компактная кнопка открытия меню (44×44px).
 * - Desktop: выезжающая справа боковая панель (420px) + затемнение, AnimatePresence, focus-trap, Escape.
 * - Mobile: полноэкранное выезжающее меню на Motion с крупной serif-типографикой, тонкими 1px линиями,
 *   поддержкой safe-area, восстановлением позиции прокрутки и без нижней навязчивой панели.
 * - Внизу панели — ненавязчивая ссылка «Администрирование» с иконкой замка (/admin или /admin/login).
 */
export function SiteHeader({ brandName = "noir." }: SiteHeaderProps) {
  const pathname = usePathname() || "/";
  const [open, setOpen] = useState(false);
  const [adminHref, setAdminHref] = useState("/admin/login");

  const toggleBtnRef = useRef<HTMLButtonElement | null>(null);
  const drawerRef = useRef<HTMLElement | null>(null);
  const savedScrollYRef = useRef(0);
  const wasOpenRef = useRef(false);

  // Закрываем панель при смене маршрута
  useEffect(() => {
    setOpen(false);
  }, [pathname]);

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
            drawerRef.current.querySelectorAll<HTMLElement>("a[href], button:not([disabled])")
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
      window.scrollTo(0, y);
      toggleBtnRef.current?.focus();
    }
  }, [open]);

  const cleanBrand = brandName.endsWith(".") ? brandName.slice(0, -1) : brandName;

  return (
    <>
      <header className="fixed inset-x-0 top-0 z-50 border-b border-espresso/12 bg-ivory/94 backdrop-blur-md pt-[env(safe-area-inset-top,0px)]">
        <div className="mx-auto flex h-[56px] max-w-[1600px] items-center justify-between px-5 sm:px-8 lg:h-[76px] lg:px-12 xl:px-16">
          <Link
            href="/"
            aria-label="noir. — на главную"
            onClick={() => setOpen(false)}
            className="font-serif text-[29px] font-medium leading-none tracking-[-0.03em] text-noir transition-opacity duration-300 hover:opacity-75 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-espresso/50 lg:text-[33px]"
          >
            {cleanBrand}
            <span className="text-mocha">.</span>
          </Link>

          <div className="flex items-center gap-5">
            <Link
              href="/menu"
              className="hidden text-[11.5px] font-medium uppercase tracking-[0.18em] text-espresso/85 transition-colors hover:text-noir focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-espresso/50 sm:inline-block"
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
              className="group -mr-2 inline-flex h-11 min-w-[44px] cursor-pointer items-center justify-center gap-3 px-2 text-noir transition-opacity active:opacity-65 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-espresso/50"
            >
              <span className="hidden text-[11.5px] font-medium uppercase tracking-[0.18em] text-espresso lg:inline">
                {open ? "Закрыть" : "Навигация"}
              </span>
              <span className="relative flex h-[13px] w-[22px] flex-col justify-between">
                <span
                  className={`block h-[1.25px] w-full bg-noir transition-transform duration-300 [transition-timing-function:var(--ease-noir)] ${
                    open ? "translate-y-[6px] rotate-45" : ""
                  }`}
                />
                <span
                  className={`block h-[1.25px] bg-noir transition-all duration-300 [transition-timing-function:var(--ease-noir)] ${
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
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.24, ease: "easeOut" }}
              onClick={() => setOpen(false)}
              aria-hidden="true"
              className="fixed inset-0 z-[55] bg-noir/42 backdrop-blur-[2px]"
            />

            {/* Единая выезжающая панель: на Desktop — боковая справа (430px), на Mobile — полноэкранная */}
            <m.aside
              key="nav-drawer"
              ref={drawerRef}
              id="noir-navigation-drawer"
              role="dialog"
              aria-modal="true"
              aria-label="Навигация NOIR COFFEE"
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ duration: 0.34, ease: [0.22, 1, 0.36, 1] }}
              className="fixed inset-y-0 right-0 z-[60] flex w-full flex-col justify-between border-l border-espresso/14 bg-ivory px-6 pt-[calc(24px+env(safe-area-inset-top,0px))] pb-[calc(28px+env(safe-area-inset-bottom,0px))] shadow-[-20px_0_60px_rgba(20,19,17,0.14)] sm:px-9 lg:w-[440px] lg:px-11 lg:py-9"
            >
              {/* Верхняя строка панели */}
              <div className="flex items-center justify-between border-b border-espresso/12 pb-4">
                <div className="flex items-center gap-2.5">
                  <span className="h-1.5 w-1.5 rounded-full bg-mocha" aria-hidden="true" />
                  <span className="text-[10.5px] font-medium uppercase tracking-[0.26em] text-mocha-ink">
                    Навигация
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="Закрыть панель"
                  className="inline-flex h-11 w-11 cursor-pointer items-center justify-center text-noir transition-opacity hover:opacity-65 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-espresso/50"
                >
                  <span className="relative block h-4 w-4">
                    <span className="absolute top-1/2 left-0 h-[1.25px] w-full -translate-y-1/2 rotate-45 bg-noir" />
                    <span className="absolute top-1/2 left-0 h-[1.25px] w-full -translate-y-1/2 -rotate-45 bg-noir" />
                  </span>
                </button>
              </div>

              {/* Основные разделы с последовательным раскрытием */}
              <nav aria-label="Основные разделы" className="my-auto py-4">
                <ul className="divide-y divide-espresso/14 border-y border-espresso/14">
                  {PUBLIC_LINKS.map((item, idx) => {
                    const isActive =
                      item.href === "/"
                        ? pathname === "/"
                        : pathname.startsWith(item.href);

                    return (
                      <m.li
                        key={item.href}
                        initial={{ opacity: 0, x: 18 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{
                          duration: 0.34,
                          delay: 0.06 + idx * 0.045,
                          ease: [0.22, 1, 0.36, 1],
                        }}
                      >
                        <Link
                          href={item.href}
                          onClick={() => setOpen(false)}
                          aria-current={isActive ? "page" : undefined}
                          className="group flex min-h-[68px] items-center justify-between py-4 transition-colors active:bg-sand/30 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-espresso/50"
                        >
                          <div>
                            <div className="flex items-baseline gap-3">
                              <span className="text-[10px] font-medium tracking-[0.2em] text-mocha-ink">
                                {item.number}
                              </span>
                              <span
                                className={`font-serif text-[clamp(1.85rem,6vw,2.45rem)] leading-[1.06] tracking-[-0.02em] transition-colors ${
                                  isActive
                                    ? "italic text-espresso"
                                    : "text-noir group-hover:text-espresso"
                                }`}
                              >
                                {item.label}
                                {isActive && (
                                  <span className="not-italic text-mocha">.</span>
                                )}
                              </span>
                            </div>
                            <p className="mt-1 pl-6 text-[12px] text-espresso/68">
                              {item.subtitle}
                            </p>
                          </div>

                          <span
                            aria-hidden="true"
                            className="ml-4 inline-flex items-center text-mocha-ink transition-transform duration-300 group-hover:translate-x-1.5"
                          >
                            <svg
                              width="22"
                              height="11"
                              viewBox="0 0 28 12"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="1.2"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            >
                              <circle cx="2" cy="6" r="1.2" fill="currentColor" stroke="none" />
                              <path d="M5.5 6h20.5" />
                              <path d="m21.5 1.75 4.75 4.25-4.75 4.25" />
                            </svg>
                          </span>
                        </Link>
                      </m.li>
                    );
                  })}
                </ul>
              </nav>

              {/* Нижняя строка: слоган + ненавязчивое «Администрирование» с иконкой замка */}
              <div className="flex flex-col gap-5 border-t border-espresso/12 pt-5">
                <p className="text-[12.5px] leading-[1.55] text-espresso/75">
                  Кофе с характером. Пространство, где можно замедлиться.
                </p>

                <div className="flex flex-col gap-3">
                  <Link
                    href={adminHref}
                    onClick={() => setOpen(false)}
                    className="group flex min-h-[48px] items-center justify-between border border-espresso/18 bg-sand/30 px-4 text-[11px] font-medium uppercase tracking-[0.18em] text-noir transition-colors hover:border-noir hover:bg-sand/55 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-espresso/50"
                  >
                    <span className="inline-flex items-center gap-2.5">
                      <Lock className="h-3.5 w-3.5 text-mocha-ink" aria-hidden="true" />
                      <span>Админ-панель CMS</span>
                    </span>
                    <span
                      aria-hidden="true"
                      className="text-mocha-ink transition-transform duration-300 group-hover:translate-x-1"
                    >
                      →
                    </span>
                  </Link>

                  <div className="flex items-center justify-between text-[10.5px] tracking-[0.12em] text-espresso/60">
                    <span>{IS_STATIC_EXPORT ? "Browser CMS активна" : "Защищённый вход"}</span>
                    <span>Signature Edition</span>
                  </div>
                </div>
              </div>
            </m.aside>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
