"use client";

import { ArrowLeft } from "lucide-react";
import { AnimatePresence, m, useReducedMotion } from "motion/react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { withBasePath } from "@/lib/assets";
import type { PublicProductDTO } from "@/lib/db/types";
import {
  getStaticPublicProductBySlug,
  IS_STATIC_EXPORT,
  STATIC_CMS_EVENT,
} from "@/lib/staticCmsStore";

interface ProductDetailClientProps {
  product: PublicProductDTO;
  relatedProducts: PublicProductDTO[];
}

function computeFlavorProfile(p: PublicProductDTO): Array<{
  label: string;
  value: number;
}> {
  const txt = `${p.name} ${p.shortDescription} ${p.fullDescription} ${p.categorySlug}`.toLowerCase();
  let body = 62;
  let sweetness = 48;
  let freshness = 40;
  let intensity = 64;

  if (p.categorySlug === "classic-coffee" || txt.includes("эспрессо")) {
    body = 76;
    sweetness = 35;
    freshness = 46;
    intensity = 86;
  } else if (p.categorySlug === "signature-coffee" || p.categorySlug === "seasonal") {
    body = 84;
    sweetness = 72;
    freshness = 36;
    intensity = 68;
  } else if (p.categorySlug === "cold-coffee" || p.categorySlug === "lemonades") {
    body = 38;
    sweetness = 58;
    freshness = 92;
    intensity = 56;
  } else if (p.categorySlug === "tea-matcha") {
    body = 54;
    sweetness = 42;
    freshness = 78;
    intensity = 62;
  } else if (p.categorySlug === "cocoa-chocolate" || p.categorySlug === "desserts") {
    body = 88;
    sweetness = 82;
    freshness = 22;
    intensity = 74;
  } else {
    body = 78;
    sweetness = 52;
    freshness = 48;
    intensity = 60;
  }

  return [
    { label: "Текстура и плотность", value: body },
    { label: "Сладость", value: sweetness },
    { label: "Свежесть и цитрус", value: freshness },
    { label: "Насыщенность", value: intensity },
  ];
}

export function ProductDetailClient({
  product: initialProduct,
  relatedProducts: initialRelated,
}: ProductDetailClientProps) {
  const searchParams = useSearchParams();
  const reduceMotion = useReducedMotion();

  const [product, setProduct] = useState(initialProduct);
  const [relatedProducts, setRelatedProducts] = useState(initialRelated);

  useEffect(() => {
    if (!IS_STATIC_EXPORT) return;
    const sync = () => {
      const next = getStaticPublicProductBySlug(initialProduct.slug);
      if (next.product) setProduct(next.product);
      setRelatedProducts(next.related);
    };
    sync();
    window.addEventListener(STATIC_CMS_EVENT, sync);
    return () => window.removeEventListener(STATIC_CMS_EVENT, sync);
  }, [initialProduct.slug]);

  const defaultVar =
    product.variants.find((v) => v.isDefault) ?? product.variants[0];
  const [selectedVariantId, setSelectedVariantId] = useState<string>(
    defaultVar?.id ?? ""
  );

  const selectedVariant =
    product.variants.find((v) => v.id === selectedVariantId) ?? defaultVar;

  const currentPrice =
    selectedVariant?.finalPriceRub ?? product.basePriceRub;
  const originalPrice =
    selectedVariant?.priceRub ?? product.basePriceRub;
  const hasDiscount = Boolean(
    selectedVariant?.hasDiscount && currentPrice < originalPrice
  );

  const flavorBars = useMemo(() => computeFlavorProfile(product), [product]);

  const backHref = (() => {
    const qs = searchParams.toString();
    return qs ? `/menu?${qs}` : "/menu";
  })();

  return (
    <main className="min-h-svh bg-ivory pt-[calc(56px+env(safe-area-inset-top,0px))] pb-24 text-noir lg:pt-[76px]">
      <div className="mx-auto max-w-[1440px] px-5 pt-6 sm:px-8 lg:px-12 lg:pt-10 xl:px-16">
        <Link
          href={backHref}
          className="inline-flex min-h-[44px] items-center gap-2.5 text-[11px] font-medium uppercase tracking-[0.2em] text-mocha-ink transition-colors hover:text-noir"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Вернуться в меню</span>
        </Link>

        <div className="mt-5 grid grid-cols-1 gap-8 lg:mt-8 lg:grid-cols-[1.05fr_0.95fr] lg:items-start lg:gap-14">
          <m.div
            initial={reduceMotion ? false : { opacity: 0.9, scale: 0.985 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
            className="relative aspect-[4/3] w-full overflow-hidden border border-espresso/12 bg-sand/50 lg:sticky lg:top-[104px]"
          >
            <img
              src={withBasePath(product.imageUrl)}
              alt={product.name}
              width={960}
              height={720}
              style={{
                objectPosition: `${product.imageFocusX}% ${product.imageFocusY}%`,
              }}
              className="h-full w-full object-cover"
            />
          </m.div>

          <div className="flex flex-col">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[10.5px] font-medium uppercase tracking-[0.24em] text-mocha-ink">
                {product.categoryName}
              </span>
              {!product.isAvailable && (
                <span className="bg-noir px-2.5 py-0.5 text-[10px] font-medium uppercase tracking-[0.16em] text-ivory">
                  Временно нет в наличии
                </span>
              )}
              {product.isSeasonal && (
                <span className="bg-espresso px-2.5 py-0.5 text-[10px] font-medium uppercase tracking-[0.16em] text-ivory">
                  Сезонное
                </span>
              )}
              {product.isNew && (
                <span className="border border-espresso/20 bg-ivory px-2.5 py-0.5 text-[10px] font-medium uppercase tracking-[0.16em] text-noir">
                  Новинка
                </span>
              )}
              {product.isHit && (
                <span className="bg-sand px-2.5 py-0.5 text-[10px] font-medium uppercase tracking-[0.16em] text-noir">
                  Хит
                </span>
              )}
            </div>

            <h1 className="mt-3 font-serif text-[clamp(2.2rem,5.5vw,3.9rem)] font-normal leading-[1.03] tracking-[-0.022em] text-noir">
              {product.name}
            </h1>

            <div className="mt-5 flex flex-wrap items-baseline gap-3 border-y border-espresso/12 py-4">
              <AnimatePresence mode="wait" initial={false}>
                <m.span
                  key={`${selectedVariant?.id}-${currentPrice}`}
                  initial={reduceMotion ? false : { opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={reduceMotion ? undefined : { opacity: 0, y: -6 }}
                  transition={{ duration: 0.18 }}
                  className="font-serif text-[36px] font-normal leading-none text-noir"
                >
                  {currentPrice} ₽
                </m.span>
              </AnimatePresence>

              {hasDiscount && (
                <span className="text-[18px] text-espresso/65 line-through">
                  {originalPrice} ₽
                </span>
              )}

              <span className="ml-auto text-[12px] uppercase tracking-[0.16em] text-espresso/75">
                {selectedVariant?.label ?? product.defaultUnitLabel}
              </span>
            </div>

            {product.activePromotion && (
              <div className="mt-5 border border-espresso/20 bg-espresso px-5 py-4 text-ivory">
                <p className="text-[10px] font-medium uppercase tracking-[0.22em] text-sand">
                  Действующее предложение
                </p>
                <p className="mt-1 font-serif text-[22px] leading-snug">
                  {product.activePromotion.title}
                </p>
              </div>
            )}

            {product.variants.length > 0 && (
              <div className="mt-6">
                <p className="mb-3 text-[10.5px] font-medium uppercase tracking-[0.22em] text-mocha-ink">
                  Доступный объём / размер
                </p>
                <div className="flex flex-wrap gap-2.5">
                  {product.variants.map((variant) => {
                    const active = variant.id === selectedVariant?.id;
                    return (
                      <button
                        key={variant.id}
                        type="button"
                        onClick={() => setSelectedVariantId(variant.id)}
                        aria-pressed={active}
                        className={`relative min-h-[46px] cursor-pointer border px-5 py-2 text-[13px] transition-colors ${
                          active
                            ? "border-noir text-ivory"
                            : "border-espresso/20 bg-ivory text-noir hover:border-espresso/50"
                        }`}
                      >
                        {active && (
                          <m.span
                            layoutId={reduceMotion ? undefined : "productDetailVariant"}
                            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                            className="absolute inset-0 bg-noir"
                          />
                        )}
                        <span className="relative z-10 font-medium">{variant.label}</span>
                        <span
                          className={`relative z-10 ml-2 text-[12px] ${
                            active ? "text-sand/85" : "text-espresso/70"
                          }`}
                        >
                          {variant.finalPriceRub} ₽
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="mt-7">
              <p className="text-[15.5px] leading-[1.7] text-espresso/90">
                {product.fullDescription}
              </p>
            </div>

            {/* Профиль вкуса (анимированные сенсорные шкалы) */}
            <div className="mt-7 border-t border-espresso/12 pt-5">
              <h2 className="text-[10.5px] font-medium uppercase tracking-[0.22em] text-mocha-ink">
                Профиль вкуса NOIR
              </h2>
              <div className="mt-3.5 grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-x-6">
                {flavorBars.map((bar, idx) => (
                  <div key={bar.label}>
                    <div className="flex items-center justify-between text-[11.5px] text-espresso/82">
                      <span>{bar.label}</span>
                      <span className="font-mono text-[10.5px] text-mocha-ink">
                        {bar.value}%
                      </span>
                    </div>
                    <div className="mt-1.5 h-[3px] w-full overflow-hidden bg-espresso/12">
                      <m.div
                        initial={reduceMotion ? false : { scaleX: 0 }}
                        whileInView={{ scaleX: 1 }}
                        viewport={{ once: true, amount: 0.2 }}
                        transition={{
                          duration: 0.55,
                          delay: idx * 0.06,
                          ease: [0.22, 1, 0.36, 1],
                        }}
                        style={{ width: `${bar.value}%` }}
                        className="h-full origin-left bg-espresso"
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-7 border-t border-espresso/12 pt-5">
              <h2 className="text-[10.5px] font-medium uppercase tracking-[0.22em] text-mocha-ink">
                Состав и ингредиенты
              </h2>
              <p className="mt-2 text-[14px] leading-[1.6] text-espresso/82">
                {product.ingredients}
              </p>
            </div>

            {product.allergens && (
              <div className="mt-5 border-t border-espresso/12 pt-5">
                <h2 className="text-[10.5px] font-medium uppercase tracking-[0.22em] text-mocha-ink">
                  Известные аллергены
                </h2>
                <p className="mt-2 text-[13.5px] leading-[1.55] text-espresso/78">
                  {product.allergens}
                </p>
              </div>
            )}
          </div>
        </div>

        {relatedProducts.length > 0 && (
          <section className="mt-20 border-t border-espresso/12 pt-12">
            <h2 className="font-serif text-[28px] font-normal text-noir">
              Также из категории «{product.categoryName}»
            </h2>
            <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:gap-6">
              {relatedProducts.map((rel) => {
                const dv = rel.variants.find((x) => x.isDefault) ?? rel.variants[0];
                return (
                  <Link
                    key={rel.id}
                    href={`/menu/${rel.slug}`}
                    className="group block border-b border-espresso/12 pb-4"
                  >
                    <div className="aspect-[4/3] overflow-hidden border border-espresso/10 bg-sand/40">
                      <img
                        src={withBasePath(rel.imageUrl)}
                        alt={rel.name}
                        width={480}
                        height={360}
                        loading="lazy"
                        decoding="async"
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
                      />
                    </div>
                    <h3 className="mt-2.5 font-serif text-[20px] leading-tight text-noir">
                      {rel.name}
                    </h3>
                    <p className="mt-1 text-[13px] text-espresso/75">
                      {dv?.finalPriceRub ?? rel.basePriceRub} ₽
                    </p>
                  </Link>
                );
              })}
            </div>
          </section>
        )}
      </div>
    </main>
  );
}
