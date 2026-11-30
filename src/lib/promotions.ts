import type {
  AppliedPromotionInfo,
  EnrichedVariant,
  ProductRecord,
  PromotionRecord,
  PublicProductDTO,
} from "./db/types";

/**
 * Преобразует текущее время к миллисекундам с учётом часового пояса заведения,
 * чтобы расчёт актуальности акций не зависел от локальных часов устройства посетителя.
 * Оба параметра startsAt/endsAt хранятся в ISO UTC, поэтому сравнение выполняется
 * в единой UTC-шкале сервера (а строковый формат в админке переводится с учётом timezone).
 */
export function isPromotionCurrentlyActive(
  promo: PromotionRecord,
  nowMs: number = Date.now()
): boolean {
  if (promo.status === "draft" || promo.status === "paused" || promo.status === "ended" || promo.status === "archived") {
    return false;
  }
  const startMs = Date.parse(promo.startsAt);
  const endMs = Date.parse(promo.endsAt);
  if (Number.isNaN(startMs) || Number.isNaN(endMs)) return false;
  return nowMs >= startMs && nowMs <= endMs;
}

/**
 * Автоматически вычисляет отображаемый статус акции для админ-панели.
 */
export function computePromotionLiveBadge(
  promo: PromotionRecord,
  nowMs: number = Date.now()
): "active" | "scheduled" | "ended" | "draft" | "paused" | "archived" {
  if (promo.status === "draft" || promo.status === "paused" || promo.status === "archived") {
    return promo.status;
  }
  const startMs = Date.parse(promo.startsAt);
  const endMs = Date.parse(promo.endsAt);
  if (Number.isNaN(startMs) || Number.isNaN(endMs)) return promo.status;
  if (nowMs > endMs) return "ended";
  if (nowMs < startMs) return "scheduled";
  return "active";
}

/**
 * Однозначное правило применения акции к цене (без суммирования скидок, защита от отрицательных цен).
 */
export function computeDiscountedPrice(
  originalPriceRub: number,
  promo: PromotionRecord,
  linkSpecialPriceRub: number | null
): number {
  let finalPrice = originalPriceRub;

  if (promo.discountType === "percent") {
    const pct = Math.max(0, Math.min(95, promo.discountValue));
    finalPrice = Math.round((originalPriceRub * (100 - pct)) / 100);
  } else if (promo.discountType === "fixed_amount") {
    finalPrice = Math.max(0, originalPriceRub - Math.max(0, promo.discountValue));
  } else if (promo.discountType === "special_price") {
    const special = linkSpecialPriceRub ?? promo.discountValue;
    // Для вариантов большего объёма пропорционально сохраняем разницу, но не ниже 0
    finalPrice = Math.max(0, Math.min(originalPriceRub, special));
  }

  return Math.max(0, finalPrice);
}

/**
 * Обогащает продукт активной акцией по правилу наивысшего приоритета
 * (меньшее значение `priority` побеждает; при равенстве — меньший `displayOrder`).
 */
export function applyPromotionsToProduct(
  product: ProductRecord,
  categoryName: string,
  categorySlug: string,
  activePromotions: PromotionRecord[]
): PublicProductDTO {
  const sorted = [...activePromotions].sort(
    (a, b) => a.priority - b.priority || a.displayOrder - b.displayOrder
  );

  let chosenPromo: PromotionRecord | null = null;
  let linkSpecial: number | null = null;

  for (const promo of sorted) {
    const link = promo.products.find((p) => p.productId === product.id);
    if (link) {
      chosenPromo = promo;
      linkSpecial = link.specialPriceRub;
      break;
    }
  }

  const baseOriginal =
    product.variants.find((v) => v.isDefault)?.priceRub ??
    product.variants[0]?.priceRub ??
    product.basePriceRub;

  let activePromotion: AppliedPromotionInfo | null = null;
  if (chosenPromo) {
    const finalBase = computeDiscountedPrice(baseOriginal, chosenPromo, linkSpecial);
    if (finalBase < baseOriginal) {
      activePromotion = {
        promotionId: chosenPromo.id,
        slug: chosenPromo.slug,
        title: chosenPromo.title,
        discountType: chosenPromo.discountType,
        discountValue: chosenPromo.discountValue,
        originalPriceRub: baseOriginal,
        finalPriceRub: finalBase,
      };
    }
  }

  const variants: EnrichedVariant[] = product.variants.map((v) => {
    if (!chosenPromo || !activePromotion) {
      return {
        ...v,
        finalPriceRub: v.priceRub,
        hasDiscount: false,
      };
    }
    let finalPrice = v.priceRub;
    if (chosenPromo.discountType === "special_price") {
      // Сохраняем абсолютную скидку базового объёма для всех вариантов без отрицательных значений
      const delta = baseOriginal - activePromotion.finalPriceRub;
      finalPrice = Math.max(0, v.priceRub - delta);
    } else {
      finalPrice = computeDiscountedPrice(v.priceRub, chosenPromo, linkSpecial);
    }
    return {
      ...v,
      finalPriceRub: finalPrice,
      hasDiscount: finalPrice < v.priceRub,
    };
  });

  return {
    ...product,
    categoryName,
    categorySlug,
    activePromotion,
    variants,
  };
}
