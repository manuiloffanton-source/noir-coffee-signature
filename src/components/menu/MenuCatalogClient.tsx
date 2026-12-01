"use client";

import { Eye, Search, SlidersHorizontal, Sparkles, X } from "lucide-react";
import { AnimatePresence, m, useReducedMotion } from "motion/react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ArchitecturalRule,
  RevealMaskTitle,
  SectionScrollTransition,
} from "@/components/home/StudioTransitions";
import { withBasePath } from "@/lib/assets";
import type {
  CategoryRecord,
  PromotionRecord,
  PublicProductDTO,
} from "@/lib/db/types";
import {
  getStaticPublicMenu,
  IS_STATIC_EXPORT,
  STATIC_CMS_EVENT,
} from "@/lib/staticCmsStore";

interface MenuCatalogClientProps {
  categories: CategoryRecord[];
  products: PublicProductDTO[];
  promotions?: PromotionRecord[];
}

type QuickBadgeFilter = "all" | "hit" | "new" | "seasonal" | "promo";

const STORAGE_SCROLL_KEY = "noir_menu_scroll_y";
const SMOOTH_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

interface CategoryGroup {
  category: CategoryRecord;
  indexNum: string;
  items: PublicProductDTO[];
}

/**
 * Компактный правый индекс категорий (xl+) в режиме «Все категории»
 * с точным расчётом активной секции через requestAnimationFrame.
 */
function MenuCategoryRail({
  groups,
  onJump,
}: {
  groups: CategoryGroup[];
  onJump: (slug: string) => void;
}) {
  const [activeSlug, setActiveSlug] = useState<string>(
    groups[0]?.category.slug ?? "",
  );

  useEffect(() => {
    if (groups.length === 0) return;
    setActiveSlug(groups[0].category.slug);

    let rafId = 0;
    const computeActive = () => {
      rafId = 0;
      const scrollY = window.scrollY;
      const vh = window.innerHeight;
      const docH = document.documentElement.scrollHeight;

      if (scrollY <= 80) {
        const first = groups[0]?.category.slug ?? "";
        setActiveSlug((prev) => (prev === first ? prev : first));
        return;
      }
      if (scrollY + vh >= docH - 28) {
        const last = groups[groups.length - 1]?.category.slug ?? "";
        setActiveSlug((prev) => (prev === last ? prev : last));
        return;
      }

      const probeY = vh * 0.38;
      let nextSlug = groups[0]?.category.slug ?? "";
      for (const g of groups) {
        const el = document.getElementById(`menu-cat-${g.category.slug}`);
        if (!el) continue;
        if (el.getBoundingClientRect().top <= probeY) {
          nextSlug = g.category.slug;
        }
      }
      setActiveSlug((prev) => (prev === nextSlug ? prev : nextSlug));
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
  }, [groups]);

  if (groups.length < 2) return null;

  return (
    <nav
      aria-label="Навигация по разделам меню"
      className="fixed right-3.5 top-1/2 z-30 hidden -translate-y-1/2 flex-col items-end gap-2.5 xl:flex"
    >
      {groups.map((g) => {
        const active = g.category.slug === activeSlug;
        return (
          <button
            key={g.category.id}
            type="button"
            onClick={() => {
              setActiveSlug(g.category.slug);
              onJump(g.category.slug);
            }}
            aria-label={`Категория ${g.indexNum}: ${g.category.name}`}
            aria-current={active ? "true" : undefined}
            className="group relative flex items-center gap-2.5 rounded-full py-1 pl-2 pr-1 text-right transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#8C745D]"
          >
            <span
              className={`pointer-events-none translate-x-2 rounded-full border px-2.5 py-0.5 font-sans text-[10px] uppercase tracking-[0.16em] opacity-0 transition-all duration-200 group-hover:translate-x-0 group-hover:opacity-100 group-focus-visible:translate-x-0 group-focus-visible:opacity-100 ${
                active
                  ? "border-[#8C745D]/45 bg-[#F6F1E9]/95 text-[#161210]"
                  : "border-[#161210]/10 bg-[#F6F1E9]/95 text-[#72685F]"
              }`}
            >
              {g.indexNum} · {g.category.name}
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
                  layoutId="menuRailDot"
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
 * Интерактивная редакционная страница меню NOIR (/menu) в эстетике главной страницы:
 * только меню — без рекламных вставок и сторонних блоков.
 * Сверхлёгкие GPU-переходы (transform + opacity), свободная сетка, быстрый просмотр позиции,
 * переключение объёмов с анимированной ценой и плавные фильтры.
 */
export function MenuCatalogClient({
  categories: initialCategories,
  products: initialProducts,
}: MenuCatalogClientProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const reduceMotion = useReducedMotion();

  const [categories, setCategories] = useState(initialCategories);
  const [products, setProducts] = useState(initialProducts);

  useEffect(() => {
    if (!IS_STATIC_EXPORT) return;
    const sync = () => {
      const next = getStaticPublicMenu();
      setCategories(next.categories);
      setProducts(next.products);
    };
    sync();
    window.addEventListener(STATIC_CMS_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(STATIC_CMS_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  const initialCategory = searchParams.get("category") ?? "all";
  const initialQuery = searchParams.get("q") ?? "";

  const [selectedCategory, setSelectedCategory] =
    useState<string>(initialCategory);
  const [searchQuery, setSearchQuery] = useState<string>(initialQuery);
  const [badgeFilter, setBadgeFilter] = useState<QuickBadgeFilter>("all");
  const [cardVariantMap, setCardVariantMap] = useState<Record<string, string>>(
    {},
  );
  const [quickViewProduct, setQuickViewProduct] =
    useState<PublicProductDTO | null>(null);

  // Синхронизация состояния с URL при навигации «Назад»
  useEffect(() => {
    setSelectedCategory(searchParams.get("category") ?? "all");
    setSearchQuery(searchParams.get("q") ?? "");
  }, [searchParams]);

  // Закрытие быстрого просмотра по Escape
  useEffect(() => {
    if (!quickViewProduct) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setQuickViewProduct(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [quickViewProduct]);

  // Восстановление позиции прокрутки после возврата из /menu/[slug]
  useEffect(() => {
    try {
      const saved = sessionStorage.getItem(STORAGE_SCROLL_KEY);
      if (saved) {
        const y = Number(saved);
        sessionStorage.removeItem(STORAGE_SCROLL_KEY);
        if (!Number.isNaN(y) && y > 0) {
          requestAnimationFrame(() => window.scrollTo(0, y));
        }
      }
    } catch {
      // Игнорируем ограничения приватного режима
    }
  }, []);

  const updateFiltersInUrl = useCallback(
    (nextCat: string, nextQ: string) => {
      const params = new URLSearchParams();
      if (nextCat && nextCat !== "all") params.set("category", nextCat);
      if (nextQ.trim()) params.set("q", nextQ.trim());
      const qs = params.toString();
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    },
    [pathname, router],
  );

  const handleSelectCategory = (slug: string) => {
    setSelectedCategory(slug);
    updateFiltersInUrl(slug, searchQuery);
  };

  const handleSearchChange = (value: string) => {
    setSearchQuery(value);
    updateFiltersInUrl(selectedCategory, value);
  };

  const handleJumpToCategory = (slug: string) => {
    const el = document.getElementById(`menu-cat-${slug}`);
    if (!el) return;
    const offset = window.innerWidth >= 1024 ? 148 : 124;
    const top = Math.max(
      0,
      el.getBoundingClientRect().top + window.scrollY - offset,
    );
    window.scrollTo({
      top,
      behavior: reduceMotion ? "auto" : "smooth",
    });
  };

  const categoryCounts = useMemo(() => {
    const map = new Map<string, number>();
    for (const p of products) {
      map.set(p.categorySlug, (map.get(p.categorySlug) ?? 0) + 1);
    }
    return map;
  }, [products]);

  const badgeCounts = useMemo(
    () => ({
      all: products.length,
      hit: products.filter((p) => p.isHit).length,
      new: products.filter((p) => p.isNew).length,
      seasonal: products.filter((p) => p.isSeasonal).length,
      promo: products.filter((p) => Boolean(p.activePromotion)).length,
    }),
    [products],
  );

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return products.filter((p) => {
      if (selectedCategory !== "all" && p.categorySlug !== selectedCategory) {
        return false;
      }
      if (badgeFilter === "hit" && !p.isHit) return false;
      if (badgeFilter === "new" && !p.isNew) return false;
      if (badgeFilter === "seasonal" && !p.isSeasonal) return false;
      if (badgeFilter === "promo" && !p.activePromotion) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.shortDescription.toLowerCase().includes(q) ||
        p.ingredients.toLowerCase().includes(q) ||
        p.categoryName.toLowerCase().includes(q)
      );
    });
  }, [products, selectedCategory, badgeFilter, searchQuery]);

  // Группировка по категориям для воздушной редакционной подачи в режиме «Все категории»
  const groupedCategories: CategoryGroup[] = useMemo(() => {
    const bySlug = new Map<string, PublicProductDTO[]>();
    for (const p of filteredProducts) {
      const list = bySlug.get(p.categorySlug) ?? [];
      list.push(p);
      bySlug.set(p.categorySlug, list);
    }

    const result: CategoryGroup[] = [];
    categories.forEach((cat) => {
      const items = bySlug.get(cat.slug);
      if (items && items.length > 0) {
        result.push({
          category: cat,
          indexNum: String(result.length + 1).padStart(2, "0"),
          items,
        });
      }
    });
    return result;
  }, [categories, filteredProducts]);

  const activeCategoryMeta = useMemo(
    () => categories.find((c) => c.slug === selectedCategory) ?? null,
    [categories, selectedCategory],
  );

  const rememberScroll = () => {
    try {
      sessionStorage.setItem(
        STORAGE_SCROLL_KEY,
        String(Math.round(window.scrollY)),
      );
    } catch {
      // ignore
    }
  };

  const backQueryString = useMemo(() => {
    const params = new URLSearchParams();
    if (selectedCategory !== "all") params.set("category", selectedCategory);
    if (searchQuery.trim()) params.set("q", searchQuery.trim());
    const s = params.toString();
    return s ? `?${s}` : "";
  }, [selectedCategory, searchQuery]);

  const resetAllFilters = () => {
    setSelectedCategory("all");
    setSearchQuery("");
    setBadgeFilter("all");
    updateFiltersInUrl("all", "");
  };

  const showGrouped =
    selectedCategory === "all" &&
    !searchQuery.trim() &&
    badgeFilter === "all" &&
    groupedCategories.length > 0;

  const renderProductCard = (product: PublicProductDTO, idx: number) => {
    const chosenId = cardVariantMap[product.id];
    const defVar =
      product.variants.find((v) => v.id === chosenId) ??
      product.variants.find((v) => v.isDefault) ??
      product.variants[0];
    const origPrice = defVar?.priceRub ?? product.basePriceRub;
    const finalPrice = defVar?.finalPriceRub ?? origPrice;
    const hasDiscount = Boolean(defVar?.hasDiscount && finalPrice < origPrice);
    const isAboveFold = idx < 3;

    return (
      <m.article
        key={product.id}
        whileHover={reduceMotion ? undefined : { y: -4 }}
        transition={{ duration: 0.28, ease: SMOOTH_EASE }}
        className={`group flex flex-col justify-between overflow-hidden rounded-[22px] border border-[#161210]/10 bg-[#FAF6F0] p-4 shadow-[0_12px_32px_-24px_rgba(22,18,16,0.28)] transition-colors duration-300 hover:border-[#8C745D]/40 hover:bg-[#FCF9F4] sm:p-5 ${
          !product.isAvailable ? "opacity-65" : ""
        }`}
      >
        <div>
          {/* Фото-рамка со встроенным быстрым просмотром */}
          <div className="relative aspect-[4/3.1] w-full overflow-hidden rounded-[16px] bg-[#E8E0D4]">
            <Link
              href={`/menu/${product.slug}${backQueryString}`}
              onClick={rememberScroll}
              className="block h-full w-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8C745D]"
            >
              <img
                src={withBasePath(product.imageUrl)}
                alt={product.name}
                width={720}
                height={558}
                loading={isAboveFold ? "eager" : "lazy"}
                decoding="async"
                style={{
                  objectPosition: `${product.imageFocusX}% ${product.imageFocusY}%`,
                }}
                className="h-full w-full object-cover transition-transform duration-700 [transition-timing-function:cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.05]"
              />
            </Link>

            {/* Деликатные бейджи */}
            <div className="pointer-events-none absolute left-3 top-3 flex flex-wrap gap-1.5">
              {!product.isAvailable && (
                <span className="rounded-full bg-[#161210]/88 px-2.5 py-1 font-sans text-[9.5px] font-medium uppercase tracking-[0.16em] text-[#F6F1E9]">
                  Нет в наличии
                </span>
              )}
              {product.isAvailable && product.isSeasonal && (
                <span className="rounded-full bg-[#161210]/85 px-2.5 py-1 font-sans text-[9.5px] font-medium uppercase tracking-[0.16em] text-[#E7D3BC]">
                  Сезон
                </span>
              )}
              {product.isAvailable && product.isNew && (
                <span className="rounded-full bg-[#F6F1E9]/95 px-2.5 py-1 font-sans text-[9.5px] font-medium uppercase tracking-[0.16em] text-[#161210]">
                  Новинка
                </span>
              )}
              {product.isAvailable && product.isHit && !product.isSeasonal && (
                <span className="rounded-full bg-[#EFE8DC]/95 px-2.5 py-1 font-sans text-[9.5px] font-medium uppercase tracking-[0.16em] text-[#5B4837]">
                  Хит
                </span>
              )}
              {product.isAvailable && hasDiscount && (
                <span className="rounded-full bg-[#8C745D] px-2.5 py-1 font-sans text-[9.5px] font-medium uppercase tracking-[0.16em] text-[#F6F1E9]">
                  Спеццена
                </span>
              )}
            </div>

            {/* Кнопка быстрого просмотра вкуса и состава */}
            <button
              type="button"
              onClick={() => setQuickViewProduct(product)}
              aria-label={`Быстрый просмотр: ${product.name}`}
              className="absolute bottom-3 right-3 inline-flex h-9 items-center gap-1.5 rounded-full border border-[#F6F1E9]/25 bg-[#161210]/78 px-3 font-sans text-[10px] uppercase tracking-[0.16em] text-[#F6F1E9] opacity-95 transition-all duration-300 hover:bg-[#161210] lg:opacity-0 lg:translate-y-1 lg:group-hover:translate-y-0 lg:group-hover:opacity-100 focus-visible:opacity-100"
            >
              <Eye className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Состав</span>
            </button>
          </div>

          {/* Мета и заголовок */}
          <div className="mt-4 flex items-center justify-between gap-2">
            <span className="truncate font-sans text-[10px] uppercase tracking-[0.2em] text-[#7A624B]">
              {product.categoryName}
            </span>
            <span className="shrink-0 font-sans text-[11px] text-[#7D7369]">
              {defVar?.label ?? product.defaultUnitLabel}
            </span>
          </div>

          <Link
            href={`/menu/${product.slug}${backQueryString}`}
            onClick={rememberScroll}
            className="mt-1.5 block focus-visible:outline-none focus-visible:underline"
          >
            <h3 className="font-serif text-[23px] font-light leading-[1.14] tracking-[-0.015em] text-[#161210] transition-colors group-hover:text-[#5B4837] sm:text-[26px]">
              {product.name}
            </h3>
            <p className="mt-2 line-clamp-2 font-sans text-[13px] leading-[1.55] text-[#5C534B]">
              {product.shortDescription}
            </p>
          </Link>
        </div>

        {/* Интерактивный выбор объёма + анимированная цена */}
        <div className="mt-5 border-t border-[#161210]/10 pt-4">
          {product.variants.length > 1 && (
            <div className="mb-3.5 flex flex-wrap gap-1.5">
              {product.variants.slice(0, 4).map((v) => {
                const activeVar = v.id === defVar?.id;
                return (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() =>
                      setCardVariantMap((prev) => ({
                        ...prev,
                        [product.id]: v.id,
                      }))
                    }
                    aria-pressed={activeVar}
                    className={`cursor-pointer rounded-full border px-3 py-1 font-sans text-[10.5px] tracking-[0.06em] transition-colors ${
                      activeVar
                        ? "border-[#161210] bg-[#161210] text-[#F6F1E9]"
                        : "border-[#161210]/15 bg-[#EFE8DC]/60 text-[#5C534B] hover:border-[#8C745D] hover:text-[#161210]"
                    }`}
                  >
                    {v.label}
                  </button>
                );
              })}
            </div>
          )}

          <div className="flex items-center justify-between gap-3">
            <div className="flex items-baseline gap-2">
              <div className="relative h-6 overflow-hidden">
                <AnimatePresence mode="wait" initial={false}>
                  <m.span
                    key={`${product.id}-${defVar?.id ?? "base"}-${finalPrice}`}
                    initial={reduceMotion ? false : { y: 10, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    exit={reduceMotion ? undefined : { y: -10, opacity: 0 }}
                    transition={{ duration: 0.2, ease: SMOOTH_EASE }}
                    className="inline-block font-sans text-[16px] font-medium text-[#161210]"
                  >
                    {finalPrice} ₽
                  </m.span>
                </AnimatePresence>
              </div>
              {hasDiscount && (
                <span className="font-sans text-[12.5px] text-[#7D7369] line-through">
                  {origPrice} ₽
                </span>
              )}
            </div>

            <Link
              href={`/menu/${product.slug}${backQueryString}`}
              onClick={rememberScroll}
              className="inline-flex items-center gap-1.5 font-sans text-[10.5px] font-medium uppercase tracking-[0.18em] text-[#5B4837] transition-all duration-300 hover:text-[#161210] group-hover:translate-x-0.5"
            >
              <span>Подробнее</span>
              <span aria-hidden="true">→</span>
            </Link>
          </div>
        </div>
      </m.article>
    );
  };

  // Выбранный вариант внутри окна быстрого просмотра
  const quickViewVar = useMemo(() => {
    if (!quickViewProduct) return null;
    const chosenId = cardVariantMap[quickViewProduct.id];
    return (
      quickViewProduct.variants.find((v) => v.id === chosenId) ??
      quickViewProduct.variants.find((v) => v.isDefault) ??
      quickViewProduct.variants[0] ??
      null
    );
  }, [quickViewProduct, cardVariantMap]);

  return (
    <main className="relative min-h-svh overflow-x-clip bg-[#F6F1E9] pt-[calc(56px+env(safe-area-inset-top,0px))] pb-24 text-[#161210] lg:pt-[76px]">
      {/* Правый индекс категорий при показе полного меню */}
      {showGrouped && (
        <MenuCategoryRail
          groups={groupedCategories}
          onJump={handleJumpToCategory}
        />
      )}

      {/* ===================================================================== */}
      {/* РЕДАКЦИОННАЯ ШАПКА МЕНЮ (только меню, воздух и чистая типографика)    */}
      {/* ===================================================================== */}
      <section className="mx-auto max-w-[1380px] px-5 pt-10 pb-8 sm:px-8 lg:px-12 lg:pt-14 lg:pb-10">
        <div className="grid grid-cols-1 items-end gap-8 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <m.div
              initial={reduceMotion ? false : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, ease: SMOOTH_EASE }}
              className="mb-4 flex items-center gap-3"
            >
              <span className="inline-block h-px w-8 bg-[#8C745D]" />
              <span className="font-sans text-[11px] uppercase tracking-[0.26em] text-[#7A624B]">
                NOIR Digital Menu · {products.length} позиций
              </span>
            </m.div>

            <h1 className="font-serif text-[clamp(2.7rem,5.8vw,4.9rem)] font-light leading-[0.98] tracking-[-0.025em] text-[#161210]">
              <RevealMaskTitle
                as="span"
                text="Карта"
                className="inline"
              />{" "}
              <RevealMaskTitle
                as="span"
                text="вкусов."
                delay={0.08}
                className="inline italic text-[#5B4837]"
              />
            </h1>
          </div>

          {/* Воздушный поиск + фильтры-чипсы */}
          <div className="lg:col-span-5">
            <label htmlFor="menu-search-input" className="sr-only">
              Поиск по названию, составу или категории
            </label>
            <div className="relative flex items-center rounded-full border border-[#161210]/16 bg-[#FAF6F0] px-4 transition-colors focus-within:border-[#161210] focus-within:bg-[#FCF9F4]">
              <Search
                className="pointer-events-none h-4 w-4 shrink-0 text-[#7A624B]"
                aria-hidden="true"
              />
              <input
                id="menu-search-input"
                type="search"
                value={searchQuery}
                onChange={(e) => handleSearchChange(e.target.value)}
                placeholder="Поиск: раф, матча, круассан, кардамон…"
                className="min-h-[48px] w-full bg-transparent px-3 font-sans text-[14px] text-[#161210] placeholder:text-[#7D7369] focus:outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => handleSearchChange("")}
                  aria-label="Очистить поиск"
                  className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-[#5C534B] transition-colors hover:bg-[#EFE8DC] hover:text-[#161210]"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>

            {/* Быстрые фильтры настроения */}
            <div className="no-scrollbar mt-3.5 flex items-center gap-1.5 overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible">
              <span className="inline-flex shrink-0 items-center gap-1.5 pr-1 font-sans text-[10px] uppercase tracking-[0.2em] text-[#7D7369]">
                <SlidersHorizontal className="h-3 w-3" aria-hidden="true" />
              </span>
              {(
                [
                  { id: "all", label: `Все (${badgeCounts.all})` },
                  { id: "hit", label: `Хиты (${badgeCounts.hit})` },
                  { id: "new", label: `Новинки (${badgeCounts.new})` },
                  { id: "seasonal", label: `Сезон (${badgeCounts.seasonal})` },
                  { id: "promo", label: `Спеццена (${badgeCounts.promo})` },
                ] as const
              ).map((chip) => {
                const active = badgeFilter === chip.id;
                return (
                  <button
                    key={chip.id}
                    type="button"
                    onClick={() => setBadgeFilter(chip.id)}
                    aria-pressed={active}
                    className={`relative isolate shrink-0 cursor-pointer overflow-hidden rounded-full border px-3.5 py-1.5 font-sans text-[10.5px] font-medium uppercase tracking-[0.14em] transition-colors ${
                      active
                        ? "border-[#161210] text-[#F6F1E9]"
                        : "border-[#161210]/14 bg-[#EFE8DC]/70 text-[#5C534B] hover:border-[#8C745D] hover:text-[#161210]"
                    }`}
                  >
                    {active && (
                      <m.span
                        layoutId={
                          reduceMotion ? undefined : "menuBadgeFilterPill"
                        }
                        transition={{
                          type: "spring",
                          stiffness: 340,
                          damping: 30,
                        }}
                        className="absolute inset-0 rounded-full bg-[#161210]"
                      />
                    )}
                    <span className="relative z-10 whitespace-nowrap">
                      {chip.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* ===================================================================== */}
      {/* ЛИПКАЯ НАВИГАЦИЯ КАТЕГОРИЙ (единая чистая полоса для Mobile и Desktop)*/}
      {/* ===================================================================== */}
      <div className="sticky top-[calc(56px+env(safe-area-inset-top,0px))] z-30 border-y border-[#161210]/10 bg-[#F6F1E9]/94 backdrop-blur-md lg:top-[76px]">
        <div className="mx-auto max-w-[1380px] px-5 sm:px-8 lg:px-12">
          <nav
            aria-label="Категории меню"
            className="no-scrollbar flex items-center gap-2 overflow-x-auto py-3.5"
          >
            <button
              type="button"
              onClick={() => handleSelectCategory("all")}
              aria-pressed={selectedCategory === "all"}
              className={`relative isolate shrink-0 cursor-pointer overflow-hidden rounded-full border px-4 py-2 font-sans text-[11px] font-medium uppercase tracking-[0.16em] transition-colors ${
                selectedCategory === "all"
                  ? "border-[#161210] text-[#F6F1E9]"
                  : "border-[#161210]/14 bg-[#EFE8DC]/60 text-[#5C534B] hover:border-[#8C745D] hover:text-[#161210]"
              }`}
            >
              {selectedCategory === "all" && (
                <m.span
                  layoutId={reduceMotion ? undefined : "menuCategoryPill"}
                  transition={{ type: "spring", stiffness: 330, damping: 30 }}
                  className="absolute inset-0 rounded-full bg-[#161210]"
                />
              )}
              <span className="relative z-10 whitespace-nowrap">
                Всё меню · {products.length}
              </span>
            </button>

            {categories.map((cat) => {
              const active = selectedCategory === cat.slug;
              const count = categoryCounts.get(cat.slug) ?? 0;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => handleSelectCategory(cat.slug)}
                  aria-pressed={active}
                  className={`relative isolate shrink-0 cursor-pointer overflow-hidden rounded-full border px-4 py-2 font-sans text-[11px] font-medium uppercase tracking-[0.16em] transition-colors ${
                    active
                      ? "border-[#161210] text-[#F6F1E9]"
                      : "border-[#161210]/14 bg-[#EFE8DC]/60 text-[#5C534B] hover:border-[#8C745D] hover:text-[#161210]"
                  }`}
                >
                  {active && (
                    <m.span
                      layoutId={reduceMotion ? undefined : "menuCategoryPill"}
                      transition={{
                        type: "spring",
                        stiffness: 330,
                        damping: 30,
                      }}
                      className="absolute inset-0 rounded-full bg-[#161210]"
                    />
                  )}
                  <span className="relative z-10 whitespace-nowrap">
                    {cat.name}{" "}
                    <span className="opacity-65">({count})</span>
                  </span>
                </button>
              );
            })}
          </nav>
        </div>
      </div>

      {/* ===================================================================== */}
      {/* ВОЗДУШНАЯ СЕТКА МЕНЮ (полная ширина 1380px, без тесноты)              */}
      {/* ===================================================================== */}
      <section
        aria-label="Позиции меню"
        className="mx-auto max-w-[1380px] px-5 pt-10 sm:px-8 lg:px-12 lg:pt-14"
      >
        <AnimatePresence mode="wait" initial={false}>
          {filteredProducts.length === 0 ? (
            <m.div
              key="empty"
              initial={reduceMotion ? false : { opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduceMotion ? undefined : { opacity: 0, y: -10 }}
              transition={{ duration: 0.28, ease: SMOOTH_EASE }}
              className="rounded-[26px] border border-[#161210]/12 bg-[#EFE8DC]/55 px-6 py-16 text-center"
            >
              <Sparkles
                className="mx-auto mb-4 h-6 w-6 text-[#8C745D]"
                aria-hidden="true"
              />
              <p className="font-serif text-[30px] font-light text-[#161210]">
                По этому фильтру ничего не нашлось
              </p>
              <p className="mt-2 font-sans text-[14px] text-[#5C534B]">
                Попробуйте очистить поиск или переключить раздел меню.
              </p>
              <button
                type="button"
                onClick={resetAllFilters}
                className="mt-7 inline-flex cursor-pointer items-center gap-2 rounded-full bg-[#161210] px-7 py-3.5 font-sans text-[11px] font-medium uppercase tracking-[0.2em] text-[#F6F1E9] transition-colors hover:bg-[#3A2C22]"
              >
                Показать всё меню
              </button>
            </m.div>
          ) : showGrouped ? (
            <m.div
              key="grouped-all"
              initial={reduceMotion ? false : { opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduceMotion ? undefined : { opacity: 0, y: -10 }}
              transition={{ duration: 0.3, ease: SMOOTH_EASE }}
              className="space-y-16 lg:space-y-24"
            >
              {groupedCategories.map((group, groupIdx) => {
                const sectionContent = (
                  <div
                    id={`menu-cat-${group.category.slug}`}
                    className="scroll-mt-36"
                  >
                    <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
                      <div>
                        <p className="mb-2 font-sans text-[10.5px] uppercase tracking-[0.26em] text-[#7A624B]">
                          {group.indexNum} · {group.items.length} поз.
                        </p>
                        {groupIdx === 0 ? (
                          <h2 className="font-serif text-[clamp(1.9rem,3.4vw,3rem)] font-light leading-[1.06] text-[#161210]">
                            {group.category.name}
                          </h2>
                        ) : (
                          <RevealMaskTitle
                            text={group.category.name}
                            className="font-serif text-[clamp(1.9rem,3.4vw,3rem)] font-light leading-[1.06] text-[#161210]"
                          />
                        )}
                      </div>
                      {group.category.description && (
                        <p className="max-w-md font-sans text-[13.5px] leading-relaxed text-[#5C534B]">
                          {group.category.description}
                        </p>
                      )}
                    </div>

                    <ArchitecturalRule className="mb-8" />

                    <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 lg:gap-8">
                      {group.items.map((product, idx) =>
                        renderProductCard(product, idx),
                      )}
                    </div>
                  </div>
                );

                if (groupIdx === 0) {
                  return (
                    <div key={group.category.id}>{sectionContent}</div>
                  );
                }

                return (
                  <SectionScrollTransition
                    key={group.category.id}
                    yOffset={28}
                    scaleFrom={0.985}
                    duration={0.65}
                  >
                    {sectionContent}
                  </SectionScrollTransition>
                );
              })}
            </m.div>
          ) : (
            <m.div
              key={`${selectedCategory}:${badgeFilter}:${searchQuery.trim().toLowerCase()}`}
              initial={reduceMotion ? false : { opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduceMotion ? undefined : { opacity: 0, y: -10 }}
              transition={{ duration: 0.3, ease: SMOOTH_EASE }}
            >
              <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
                <div>
                  <p className="mb-2 font-sans text-[10.5px] uppercase tracking-[0.26em] text-[#7A624B]">
                    Найдено позиций · {filteredProducts.length}
                  </p>
                  <h2 className="font-serif text-[clamp(1.9rem,3.4vw,3rem)] font-light leading-[1.06] text-[#161210]">
                    {activeCategoryMeta
                      ? activeCategoryMeta.name
                      : "Выборка меню"}
                  </h2>
                </div>
                <div className="flex flex-wrap items-center gap-4">
                  {activeCategoryMeta?.description && (
                    <p className="max-w-md font-sans text-[13.5px] leading-relaxed text-[#5C534B]">
                      {activeCategoryMeta.description}
                    </p>
                  )}
                  {(selectedCategory !== "all" ||
                    badgeFilter !== "all" ||
                    searchQuery.trim()) && (
                    <button
                      type="button"
                      onClick={resetAllFilters}
                      className="cursor-pointer border-b border-[#161210]/25 pb-0.5 font-sans text-[10.5px] uppercase tracking-[0.18em] text-[#5B4837] transition-colors hover:border-[#161210] hover:text-[#161210]"
                    >
                      Сбросить фильтры
                    </button>
                  )}
                </div>
              </div>

              <ArchitecturalRule className="mb-8" />

              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 lg:gap-8">
                {filteredProducts.map((product, idx) =>
                  renderProductCard(product, idx),
                )}
              </div>
            </m.div>
          )}
        </AnimatePresence>
      </section>

      {/* ===================================================================== */}
      {/* ПЛАВНАЯ ПАНЕЛЬ БЫСТРОГО ПРОСМОТРА ПОЗИЦИИ (состав, объёмы, цена)      */}
      {/* ===================================================================== */}
      <AnimatePresence>
        {quickViewProduct && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label={quickViewProduct.name}
            className="fixed inset-0 z-50 flex items-end justify-center p-0 sm:items-center sm:p-6"
          >
            <m.div
              initial={reduceMotion ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={reduceMotion ? undefined : { opacity: 0 }}
              transition={{ duration: 0.22 }}
              onClick={() => setQuickViewProduct(null)}
              className="absolute inset-0 bg-[#161210]/60 backdrop-blur-[2px]"
            />

            <m.div
              initial={
                reduceMotion
                  ? false
                  : { opacity: 0, y: 28, scale: 0.97 }
              }
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={
                reduceMotion
                  ? undefined
                  : { opacity: 0, y: 20, scale: 0.97 }
              }
              transition={{ duration: 0.3, ease: SMOOTH_EASE }}
              className="relative z-10 max-h-[88svh] w-full max-w-[760px] overflow-y-auto rounded-t-[28px] border border-[#161210]/12 bg-[#F6F1E9] p-5 shadow-2xl sm:rounded-[28px] sm:p-8"
            >
              <button
                type="button"
                onClick={() => setQuickViewProduct(null)}
                aria-label="Закрыть просмотр позиции"
                className="absolute right-4 top-4 z-20 inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-[#161210]/14 bg-[#F6F1E9]/90 text-[#161210] transition-colors hover:bg-[#161210] hover:text-[#F6F1E9]"
              >
                <X className="h-4 w-4" />
              </button>

              <div className="grid grid-cols-1 gap-6 sm:grid-cols-12 sm:items-center">
                <div className="sm:col-span-5">
                  <div className="aspect-[4/4.3] overflow-hidden rounded-[20px] bg-[#E8E0D4]">
                    <img
                      src={withBasePath(quickViewProduct.imageUrl)}
                      alt={quickViewProduct.name}
                      style={{
                        objectPosition: `${quickViewProduct.imageFocusX}% ${quickViewProduct.imageFocusY}%`,
                      }}
                      className="h-full w-full object-cover"
                    />
                  </div>
                </div>

                <div className="sm:col-span-7">
                  <p className="font-sans text-[10.5px] uppercase tracking-[0.24em] text-[#7A624B]">
                    {quickViewProduct.categoryName}
                  </p>
                  <h2 className="mt-2 pr-8 font-serif text-[30px] font-light leading-[1.08] text-[#161210] sm:text-[36px]">
                    {quickViewProduct.name}
                  </h2>
                  <p className="mt-3 font-sans text-[14px] leading-relaxed text-[#4F4740]">
                    {quickViewProduct.fullDescription ||
                      quickViewProduct.shortDescription}
                  </p>

                  {quickViewProduct.ingredients && (
                    <div className="mt-4 rounded-2xl border border-[#161210]/10 bg-[#EFE8DC]/70 p-4">
                      <p className="font-sans text-[10px] uppercase tracking-[0.2em] text-[#7A624B]">
                        Состав
                      </p>
                      <p className="mt-1 font-sans text-[13px] leading-relaxed text-[#2C2520]">
                        {quickViewProduct.ingredients}
                      </p>
                      {quickViewProduct.allergens && (
                        <p className="mt-2 font-sans text-[11.5px] text-[#7A624B]">
                          Аллергены: {quickViewProduct.allergens}
                        </p>
                      )}
                    </div>
                  )}

                  {quickViewProduct.variants.length > 1 && (
                    <div className="mt-5 flex flex-wrap gap-2">
                      {quickViewProduct.variants.map((v) => {
                        const active = v.id === quickViewVar?.id;
                        return (
                          <button
                            key={v.id}
                            type="button"
                            onClick={() =>
                              setCardVariantMap((prev) => ({
                                ...prev,
                                [quickViewProduct.id]: v.id,
                              }))
                            }
                            aria-pressed={active}
                            className={`cursor-pointer rounded-full border px-3.5 py-1.5 font-sans text-[11px] tracking-[0.06em] transition-colors ${
                              active
                                ? "border-[#161210] bg-[#161210] text-[#F6F1E9]"
                                : "border-[#161210]/15 bg-[#EFE8DC]/60 text-[#5C534B] hover:border-[#8C745D]"
                            }`}
                          >
                            {v.label} · {v.finalPriceRub} ₽
                          </button>
                        );
                      })}
                    </div>
                  )}

                  <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-[#161210]/10 pt-5">
                    <div className="flex items-baseline gap-2.5">
                      <span className="font-serif text-[28px] font-light text-[#161210]">
                        {quickViewVar?.finalPriceRub ??
                          quickViewProduct.basePriceRub}{" "}
                        ₽
                      </span>
                      {quickViewVar?.hasDiscount &&
                        quickViewVar.finalPriceRub < quickViewVar.priceRub && (
                          <span className="font-sans text-[14px] text-[#7D7369] line-through">
                            {quickViewVar.priceRub} ₽
                          </span>
                        )}
                    </div>

                    <Link
                      href={`/menu/${quickViewProduct.slug}${backQueryString}`}
                      onClick={() => {
                        rememberScroll();
                        setQuickViewProduct(null);
                      }}
                      className="inline-flex items-center gap-2.5 rounded-full bg-[#161210] px-6 py-3 font-sans text-[11px] font-medium uppercase tracking-[0.18em] text-[#F6F1E9] transition-colors hover:bg-[#3A2C22]"
                    >
                      <span>Страница позиции</span>
                      <span aria-hidden="true">→</span>
                    </Link>
                  </div>
                </div>
              </div>
            </m.div>
          </div>
        )}
      </AnimatePresence>
    </main>
  );
}
