"use client";

import { Search, X } from "lucide-react";
import { AnimatePresence, m, useReducedMotion } from "motion/react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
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
  promotions: PromotionRecord[];
}

const STORAGE_SCROLL_KEY = "noir_menu_scroll_y";

/**
 * Интерактивный цифровой каталог NOIR Digital Menu (/menu).
 * - Mobile First: липкая лента категорий с layoutId-индикатором (скролл только внутри ленты),
 *   поиск по названию и составу, 2-колоночная сетка на >=360px и 1-колоночная на 320px.
 * - Desktop: sticky боковая панель категорий слева + витрина сезонных акций + 3-колоночный каталог.
 * - Сохраняет категорию и поиск в URL (?category=&q=) и позицию прокрутки при возврате из /menu/[slug].
 */
type QuickBadgeFilter = "all" | "hit" | "new" | "seasonal" | "promo";

export function MenuCatalogClient({
  categories: initialCategories,
  products: initialProducts,
  promotions: initialPromotions,
}: MenuCatalogClientProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const reduceMotion = useReducedMotion();

  const [categories, setCategories] = useState(initialCategories);
  const [products, setProducts] = useState(initialProducts);
  const [promotions, setPromotions] = useState(initialPromotions);

  useEffect(() => {
    if (!IS_STATIC_EXPORT) return;
    const sync = () => {
      const next = getStaticPublicMenu();
      setCategories(next.categories);
      setProducts(next.products);
      setPromotions(next.promotions);
    };
    sync();
    window.addEventListener(STATIC_CMS_EVENT, sync);
    return () => window.removeEventListener(STATIC_CMS_EVENT, sync);
  }, []);

  const initialCategory = searchParams.get("category") ?? "all";
  const initialQuery = searchParams.get("q") ?? "";

  const [selectedCategory, setSelectedCategory] = useState<string>(initialCategory);
  const [searchQuery, setSearchQuery] = useState<string>(initialQuery);
  const [badgeFilter, setBadgeFilter] = useState<QuickBadgeFilter>("all");
  const [cardVariantMap, setCardVariantMap] = useState<Record<string, string>>({});

  // Синхронизируем состояние с URL при навигации «Назад»
  useEffect(() => {
    setSelectedCategory(searchParams.get("category") ?? "all");
    setSearchQuery(searchParams.get("q") ?? "");
  }, [searchParams]);

  // Восстановление позиции прокрутки после возврата со страницы продукта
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

  const updateFiltersInUrl = (nextCat: string, nextQ: string) => {
    const params = new URLSearchParams();
    if (nextCat && nextCat !== "all") params.set("category", nextCat);
    if (nextQ.trim()) params.set("q", nextQ.trim());
    const qs = params.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  };

  const handleSelectCategory = (slug: string) => {
    setSelectedCategory(slug);
    updateFiltersInUrl(slug, searchQuery);
  };

  const handleSearchChange = (value: string) => {
    setSearchQuery(value);
    updateFiltersInUrl(selectedCategory, value);
  };

  const categoryCounts = useMemo(() => {
    const map = new Map<string, number>();
    for (const p of products) {
      map.set(p.categorySlug, (map.get(p.categorySlug) ?? 0) + 1);
    }
    return map;
  }, [products]);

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
        p.ingredients.toLowerCase().includes(q)
      );
    });
  }, [products, selectedCategory, badgeFilter, searchQuery]);

  const badgeCounts = useMemo(
    () => ({
      all: products.length,
      hit: products.filter((p) => p.isHit).length,
      new: products.filter((p) => p.isNew).length,
      seasonal: products.filter((p) => p.isSeasonal).length,
      promo: products.filter((p) => Boolean(p.activePromotion)).length,
    }),
    [products]
  );

  const menuPromotions = useMemo(
    () => promotions.filter((pr) => pr.showInMenu),
    [promotions]
  );

  const activeCategoryMeta = useMemo(
    () => categories.find((c) => c.slug === selectedCategory) ?? null,
    [categories, selectedCategory]
  );

  const rememberScroll = () => {
    try {
      sessionStorage.setItem(STORAGE_SCROLL_KEY, String(Math.round(window.scrollY)));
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

  return (
    <main className="min-h-svh bg-ivory pt-[calc(56px+env(safe-area-inset-top,0px))] pb-20 text-noir lg:pt-[76px]">
      {/* Шапка страницы меню */}
      <section className="border-b border-espresso/12 px-5 pt-9 pb-8 sm:px-8 lg:px-12 lg:pt-14 lg:pb-12 xl:px-16">
        <div className="mx-auto flex max-w-[1520px] flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div>
            <div className="mb-3 flex items-center gap-2.5">
              <span className="h-1.5 w-1.5 rounded-full bg-mocha" aria-hidden="true" />
              <span className="h-px w-6 bg-mocha/65" aria-hidden="true" />
              <span className="text-[10.5px] font-medium uppercase tracking-[0.26em] text-mocha-ink">
                NOIR Digital Menu · {products.length} позиций
              </span>
            </div>
            <h1 className="font-serif text-[clamp(2.5rem,7.5vw,4.9rem)] font-normal leading-[0.98] tracking-[-0.025em] text-noir">
              Найди свой{" "}
              <span className="italic text-espresso">
                вкус<span className="not-italic text-mocha">.</span>
              </span>
            </h1>
          </div>

          {/* Удобный поиск + быстрые чипсы-фильтры */}
          <div className="w-full lg:max-w-[440px]">
            <label htmlFor="menu-search-input" className="sr-only">
              Поиск по названию или составу
            </label>
            <div className="relative flex items-center border border-espresso/18 bg-ivory focus-within:border-noir">
              <Search
                className="pointer-events-none ml-3.5 h-4 w-4 shrink-0 text-mocha-ink"
                aria-hidden="true"
              />
              <input
                id="menu-search-input"
                type="search"
                value={searchQuery}
                onChange={(e) => handleSearchChange(e.target.value)}
                placeholder="Поиск: раф, матча, кардамон, авокадо…"
                className="min-h-[46px] w-full bg-transparent px-3 text-[14px] text-noir placeholder:text-espresso/48 focus:outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => handleSearchChange("")}
                  aria-label="Очистить поиск"
                  className="mr-2 inline-flex h-8 w-8 cursor-pointer items-center justify-center text-espresso/65 hover:text-noir"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>

            <div className="mt-3 flex gap-1.5 overflow-x-auto no-scrollbar pb-1">
              {(
                [
                  { id: "all", label: `Все (${badgeCounts.all})` },
                  { id: "hit", label: `Хиты (${badgeCounts.hit})` },
                  { id: "new", label: `Новинки (${badgeCounts.new})` },
                  { id: "seasonal", label: `Сезон (${badgeCounts.seasonal})` },
                  { id: "promo", label: `Акции (${badgeCounts.promo})` },
                ] as const
              ).map((chip) => {
                const active = badgeFilter === chip.id;
                return (
                  <button
                    key={chip.id}
                    type="button"
                    onClick={() => setBadgeFilter(chip.id)}
                    className={`relative shrink-0 cursor-pointer border px-2.5 py-1.5 text-[10px] font-medium uppercase tracking-[0.13em] transition-colors ${
                      active
                        ? "border-noir text-ivory"
                        : "border-espresso/16 bg-sand/25 text-espresso hover:border-espresso/45"
                    }`}
                  >
                    {active && (
                      <m.span
                        layoutId={reduceMotion ? undefined : "menuBadgeFilterPill"}
                        transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                        className="absolute inset-0 bg-noir"
                      />
                    )}
                    <span className="relative z-10">{chip.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Редакционная витрина активных акций (только при их наличии) */}
        {menuPromotions.length > 0 && selectedCategory === "all" && !searchQuery && (
          <div className="mx-auto mt-8 grid max-w-[1520px] grid-cols-1 gap-4 lg:grid-cols-2">
            {menuPromotions.map((promo) => (
              <div
                key={promo.id}
                className={`flex items-center justify-between gap-4 border p-4 sm:p-5 ${
                  promo.accentTone === "espresso"
                    ? "border-espresso bg-espresso text-ivory"
                    : "border-espresso/16 bg-sand/45 text-noir"
                }`}
              >
                <div className="min-w-0">
                  <p className="text-[10px] font-medium uppercase tracking-[0.24em] opacity-78">
                    Акция
                  </p>
                  <p className="mt-1 font-serif text-[22px] leading-tight sm:text-[25px]">
                    {promo.title}
                  </p>
                  <p className="mt-1 text-[12.5px] leading-[1.45] opacity-85">
                    {promo.subtitle}
                  </p>
                </div>
                {promo.coverImageUrl && (
                  <img
                    src={withBasePath(promo.coverImageUrl)}
                    alt=""
                    width={120}
                    height={90}
                    loading="lazy"
                    decoding="async"
                    className="h-16 w-20 shrink-0 border border-current/15 object-cover sm:h-20 sm:w-28"
                  />
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Липкая горизонтальная полоса категорий для Mobile/Tablet (< lg) */}
      <div className="sticky top-[calc(56px+env(safe-area-inset-top,0px))] z-30 border-b border-espresso/12 bg-ivory/96 backdrop-blur-md lg:hidden">
        <nav
          aria-label="Категории меню"
          className="no-scrollbar flex items-center gap-2 overflow-x-auto px-4 py-3 sm:px-8"
        >
          <button
            type="button"
            onClick={() => handleSelectCategory("all")}
            className={`relative shrink-0 cursor-pointer px-3.5 py-2 text-[11px] font-medium uppercase tracking-[0.14em] transition-colors ${
              selectedCategory === "all" ? "text-ivory" : "text-espresso/82"
            }`}
          >
            {selectedCategory === "all" && (
              <m.span
                layoutId={reduceMotion ? undefined : "mobile-cat-pill"}
                transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                className="absolute inset-0 rounded-[2px] bg-noir"
              />
            )}
            <span className="relative z-10 whitespace-nowrap">
              Все ({products.length})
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
                className={`relative shrink-0 cursor-pointer px-3.5 py-2 text-[11px] font-medium uppercase tracking-[0.14em] transition-colors ${
                  active ? "text-ivory" : "text-espresso/82"
                }`}
              >
                {active && (
                  <m.span
                    layoutId={reduceMotion ? undefined : "mobile-cat-pill"}
                    transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                    className="absolute inset-0 rounded-[2px] bg-noir"
                  />
                )}
                <span className="relative z-10 whitespace-nowrap">
                  {cat.name} ({count})
                </span>
              </button>
            );
          })}
        </nav>
      </div>

      {/* Основная сетка каталога: боковой список категорий (Desktop) + карточки продуктов */}
      <div className="mx-auto grid max-w-[1520px] grid-cols-1 gap-10 px-4 pt-8 sm:px-8 lg:grid-cols-[260px_1fr] lg:px-12 lg:pt-12 xl:grid-cols-[290px_1fr] xl:px-16">
        {/* Боковая навигация категорий (Desktop) */}
        <aside className="hidden lg:block">
          <div className="sticky top-[104px]">
            <p className="mb-4 text-[10.5px] font-medium uppercase tracking-[0.24em] text-mocha-ink">
              Категории
            </p>
            <nav aria-label="Категории каталога" className="border-t border-espresso/12">
              <button
                type="button"
                onClick={() => handleSelectCategory("all")}
                className={`flex w-full cursor-pointer items-center justify-between border-b border-espresso/10 py-3 text-left text-[13.5px] transition-colors ${
                  selectedCategory === "all"
                    ? "font-medium text-noir"
                    : "text-espresso/75 hover:text-noir"
                }`}
              >
                <span className="flex items-center gap-2">
                  {selectedCategory === "all" && (
                    <span className="h-1.5 w-1.5 rounded-full bg-mocha" />
                  )}
                  <span>Все позиции</span>
                </span>
                <span className="text-[11px] text-espresso/55">{products.length}</span>
              </button>

              {categories.map((cat) => {
                const active = selectedCategory === cat.slug;
                const count = categoryCounts.get(cat.slug) ?? 0;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => handleSelectCategory(cat.slug)}
                    className={`flex w-full cursor-pointer items-center justify-between gap-2 border-b border-espresso/10 py-3 text-left text-[13.5px] transition-colors ${
                      active
                        ? "font-medium text-noir"
                        : "text-espresso/75 hover:text-noir"
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      {active && (
                        <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-mocha" />
                      )}
                      <span>{cat.name}</span>
                    </span>
                    <span className="shrink-0 text-[11px] text-espresso/55">{count}</span>
                  </button>
                );
              })}
            </nav>
          </div>
        </aside>

        {/* Область карточек */}
        <section aria-label="Список напитков и блюд">
          {activeCategoryMeta ? (
            <div className="mb-7 border-b border-espresso/12 pb-5">
              <h2 className="font-serif text-[clamp(1.75rem,4vw,2.6rem)] font-normal leading-tight text-noir">
                {activeCategoryMeta.name}
              </h2>
              {activeCategoryMeta.description && (
                <p className="mt-1.5 max-w-[54ch] text-[13.5px] leading-[1.55] text-espresso/78">
                  {activeCategoryMeta.description}
                </p>
              )}
            </div>
          ) : (
            <h2 className="sr-only">Все позиции каталога</h2>
          )}

          {filteredProducts.length === 0 ? (
            <div className="border border-espresso/14 bg-sand/25 px-6 py-14 text-center">
              <p className="font-serif text-[28px] text-noir">
                По вашему запросу ничего не найдено
              </p>
              <p className="mt-2 text-[14px] text-espresso/75">
                Попробуйте изменить поисковый запрос или выбрать другую категорию.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSelectedCategory("all");
                  setSearchQuery("");
                  updateFiltersInUrl("all", "");
                }}
                className="mt-6 inline-flex min-h-[44px] cursor-pointer items-center bg-noir px-6 text-[11px] font-medium uppercase tracking-[0.2em] text-ivory"
              >
                Показать всё меню
              </button>
            </div>
          ) : (
            <AnimatePresence mode="popLayout" initial={false}>
              {/* 1 колонка на 320px, 2 колонки от 360px (min-[360px]:grid-cols-2), 3 колонки на xl */}
              <m.div
                key={`${selectedCategory}:${searchQuery.trim().toLowerCase()}`}
                initial={reduceMotion ? false : { opacity: 0.25 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.22, ease: "easeOut" }}
                className="grid grid-cols-1 gap-x-3.5 gap-y-7 min-[360px]:grid-cols-2 sm:gap-x-6 sm:gap-y-9 md:grid-cols-3"
              >
                {filteredProducts.map((product, idx) => {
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
                      whileHover={reduceMotion ? undefined : { y: -3 }}
                      transition={{ duration: 0.22 }}
                      className={`group flex flex-col justify-between border-b border-espresso/12 pb-5 ${
                        !product.isAvailable ? "opacity-70" : ""
                      }`}
                    >
                      <Link
                        href={`/menu/${product.slug}${backQueryString}`}
                        onClick={rememberScroll}
                        className="block focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-espresso"
                      >
                        <div className="relative aspect-[4/3] w-full overflow-hidden border border-espresso/10 bg-sand/50">
                          <img
                            src={withBasePath(product.imageUrl)}
                            alt={product.name}
                            width={720}
                            height={540}
                            loading={isAboveFold ? "eager" : "lazy"}
                            decoding={isAboveFold ? "sync" : "async"}
                            fetchPriority={idx === 0 ? "high" : "auto"}
                            style={{
                              objectPosition: `${product.imageFocusX}% ${product.imageFocusY}%`,
                            }}
                            className="h-full w-full object-cover transition-transform duration-700 [transition-timing-function:var(--ease-noir)] group-hover:scale-[1.04]"
                          />

                          {/* Бейджи статуса */}
                          <div className="absolute top-2 left-2 flex flex-wrap gap-1">
                            {!product.isAvailable && (
                              <span className="bg-noir/88 px-2 py-0.5 text-[9.5px] font-medium uppercase tracking-[0.14em] text-ivory">
                                Нет в наличии
                              </span>
                            )}
                            {product.isAvailable && product.isSeasonal && (
                              <span className="bg-espresso/92 px-2 py-0.5 text-[9.5px] font-medium uppercase tracking-[0.14em] text-ivory">
                                Сезонное
                              </span>
                            )}
                            {product.isAvailable && product.isNew && (
                              <span className="bg-ivory/95 px-2 py-0.5 text-[9.5px] font-medium uppercase tracking-[0.14em] text-noir">
                                Новинка
                              </span>
                            )}
                            {product.isAvailable && product.isHit && !product.isSeasonal && (
                              <span className="bg-sand/95 px-2 py-0.5 text-[9.5px] font-medium uppercase tracking-[0.14em] text-noir">
                                Хит
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="mt-3 flex items-baseline justify-between gap-2">
                          <span className="truncate text-[9.5px] font-medium uppercase tracking-[0.16em] text-mocha-ink sm:text-[10px]">
                            {product.categoryName}
                          </span>
                          <span className="shrink-0 text-[10.5px] text-espresso/75">
                            {defVar?.label ?? product.defaultUnitLabel}
                          </span>
                        </div>

                        <h3 className="mt-1.5 font-serif text-[20px] font-normal leading-[1.14] tracking-[-0.015em] text-noir transition-colors group-hover:text-espresso sm:text-[24px]">
                          {product.name}
                        </h3>

                        <p className="mt-1.5 line-clamp-2 text-[12px] leading-[1.48] text-espresso/80 sm:text-[13px]">
                          {product.shortDescription}
                        </p>
                      </Link>

                      <div className="mt-3 space-y-2.5">
                        {product.variants.length > 1 && (
                          <div className="flex flex-wrap gap-1.5">
                            {product.variants.slice(0, 3).map((v) => {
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
                                  className={`cursor-pointer border px-2 py-0.5 text-[10px] tracking-[0.06em] transition-colors ${
                                    activeVar
                                      ? "border-noir bg-noir text-ivory"
                                      : "border-espresso/18 bg-transparent text-espresso/75 hover:border-espresso/45"
                                  }`}
                                >
                                  {v.label}
                                </button>
                              );
                            })}
                          </div>
                        )}

                        <div className="flex items-baseline justify-between gap-2">
                          <div className="flex items-baseline gap-2">
                            <span className="text-[14px] font-medium text-noir sm:text-[15px]">
                              {finalPrice} ₽
                            </span>
                            {hasDiscount && (
                              <span className="text-[12px] text-espresso/70 line-through">
                                {origPrice} ₽
                              </span>
                            )}
                          </div>

                          <Link
                            href={`/menu/${product.slug}${backQueryString}`}
                            onClick={rememberScroll}
                            className="text-[10px] font-medium uppercase tracking-[0.16em] text-mocha-ink transition-transform duration-300 group-hover:translate-x-0.5 hover:text-noir"
                          >
                            Подробнее →
                          </Link>
                        </div>
                      </div>
                    </m.article>
                  );
                })}
              </m.div>
            </AnimatePresence>
          )}
        </section>
      </div>
    </main>
  );
}
