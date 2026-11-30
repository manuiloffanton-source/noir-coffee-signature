"use client";

import type {
  AdminDashboardBootstrap,
  CategoryWithCount,
  MediaAssetWithUsage,
} from "@/components/admin/types";
import {
  SEED_ABOUT_CONTENT,
  SEED_CATEGORIES,
  SEED_CONTACTS_CONTENT,
  SEED_HOME_CONTENT,
  SEED_PRODUCTS,
  SEED_PROMOTIONS,
  SEED_SETTINGS,
} from "@/lib/db/seedData";
import type {
  AboutPageContent,
  AdminAuditLogRecord,
  CategoryRecord,
  ContactsPageContent,
  HomePageContent,
  MediaAssetRecord,
  PageContentMap,
  ProductRecord,
  PromotionRecord,
  PublicProductDTO,
  SiteSettingsRecord,
} from "@/lib/db/types";
import {
  applyPromotionsToProduct,
  isPromotionCurrentlyActive,
} from "@/lib/promotions";
import {
  categoryInputSchema,
  productInputSchema,
  promotionInputSchema,
  settingsInputSchema,
} from "@/lib/validation";

export const IS_STATIC_EXPORT =
  process.env.NEXT_PUBLIC_STATIC_EXPORT === "true";

export const STATIC_CMS_STORAGE_KEY = "noir_signature_cms_v1";
export const STATIC_CMS_EVENT = "noir-cms-updated";
export const STATIC_AUTH_KEY = "noir_static_admin_session_v1";
export const STATIC_CRED_KEY = "noir_static_admin_pass_v1";
export const STATIC_DEMO_EMAIL = "noir@demo.ru";
export const STATIC_DEMO_DEFAULT_PASS = "noirnoir";

export function isStaticAdminAuthenticated(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return window.localStorage.getItem(STATIC_AUTH_KEY) === STATIC_DEMO_EMAIL;
  } catch {
    return false;
  }
}

export function loginStaticAdmin(email: string, password: string): boolean {
  if (typeof window === "undefined") return false;
  const cleanEmail = email.trim().toLowerCase();
  let expectedPass = STATIC_DEMO_DEFAULT_PASS;
  try {
    expectedPass =
      window.localStorage.getItem(STATIC_CRED_KEY) || STATIC_DEMO_DEFAULT_PASS;
  } catch {
    // fallback
  }
  if (cleanEmail === STATIC_DEMO_EMAIL && password === expectedPass) {
    try {
      window.localStorage.setItem(STATIC_AUTH_KEY, STATIC_DEMO_EMAIL);
    } catch {
      // ignore
    }
    return true;
  }
  return false;
}

export function logoutStaticAdmin() {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(STATIC_AUTH_KEY);
  } catch {
    // ignore
  }
}

export function changeStaticAdminPassword(
  currentPassword: string,
  newPassword: string
): { ok: boolean; error?: string } {
  if (typeof window === "undefined") return { ok: false, error: "Недоступно" };
  let expectedPass = STATIC_DEMO_DEFAULT_PASS;
  try {
    expectedPass =
      window.localStorage.getItem(STATIC_CRED_KEY) || STATIC_DEMO_DEFAULT_PASS;
  } catch {
    // fallback
  }
  if (currentPassword !== expectedPass) {
    return { ok: false, error: "Текущий пароль указан неверно." };
  }
  if (newPassword.length < 8) {
    return { ok: false, error: "Новый пароль должен быть не короче 8 символов." };
  }
  try {
    window.localStorage.setItem(STATIC_CRED_KEY, newPassword);
  } catch {
    return { ok: false, error: "Не удалось сохранить пароль в браузере." };
  }
  return { ok: true };
}

export interface StaticCmsState {
  categories: CategoryRecord[];
  products: ProductRecord[];
  promotions: PromotionRecord[];
  media: MediaAssetRecord[];
  content: PageContentMap;
  settings: SiteSettingsRecord;
  auditLogs: AdminAuditLogRecord[];
}

function makeUuid(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `noir-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function buildSeedMedia(
  categories: CategoryRecord[],
  products: ProductRecord[],
  promotions: PromotionRecord[],
  content: PageContentMap
): MediaAssetRecord[] {
  const seen = new Map<string, string>();
  const addUrl = (url: string, alt: string) => {
    if (!url || !url.startsWith("/") || seen.has(url)) return;
    seen.set(url, alt);
  };

  addUrl(content.home.heroImageDesktopUrl, "Капучино с латте-артом (Desktop)");
  addUrl(content.home.heroImageMobileUrl, "Капучино с латте-артом (Mobile)");
  addUrl(content.home.storyImageUrl, "Бариста NOIR за ручным проливом");
  addUrl(content.about.extractionImageUrl, "Экстракция эспрессо NOIR COFFEE");
  addUrl(content.about.baristaImageUrl, "Бариста NOIR за барной стойкой");
  addUrl(content.contacts.interiorImageUrl, "Интерьер кофейни NOIR COFFEE");
  for (const g of content.about.galleryImages) {
    addUrl(g.url, g.caption);
  }
  for (const c of categories) {
    addUrl(c.imageUrl, c.name);
  }
  for (const p of products) {
    addUrl(p.imageUrl, p.name);
  }
  for (const pr of promotions) {
    addUrl(pr.coverImageUrl, pr.title);
  }

  const now = new Date().toISOString();
  return Array.from(seen.entries()).map(([url, alt], i) => ({
    id: `seed-media-${i + 1}`,
    storageKey: url.split("/").pop() || `asset-${i + 1}`,
    url,
    thumbUrl: url,
    altText: alt,
    mimeType: "image/webp",
    sizeBytes: 42000,
    width: 720,
    height: 540,
    focusX: 50,
    focusY: 50,
    sourceKind: "seed",
    createdAt: now,
    updatedAt: now,
  }));
}

function createInitialState(seed?: Partial<StaticCmsState>): StaticCmsState {
  const categories = structuredClone(seed?.categories ?? SEED_CATEGORIES);
  const products = structuredClone(seed?.products ?? SEED_PRODUCTS);
  const promotions = structuredClone(seed?.promotions ?? SEED_PROMOTIONS);
  const content: PageContentMap = structuredClone(
    seed?.content ?? {
      home: SEED_HOME_CONTENT,
      about: SEED_ABOUT_CONTENT,
      contacts: SEED_CONTACTS_CONTENT,
    }
  );
  const settings = structuredClone(seed?.settings ?? SEED_SETTINGS);
  const media = structuredClone(
    seed?.media && seed.media.length > 0
      ? seed.media
      : buildSeedMedia(categories, products, promotions, content)
  );
  const auditLogs = structuredClone(seed?.auditLogs ?? []);

  return {
    categories,
    products,
    promotions,
    media,
    content,
    settings,
    auditLogs,
  };
}

function readState(seed?: Partial<StaticCmsState>): StaticCmsState {
  if (typeof window === "undefined") {
    return createInitialState(seed);
  }
  try {
    const raw = window.localStorage.getItem(STATIC_CMS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<StaticCmsState>;
      if (
        Array.isArray(parsed.categories) &&
        Array.isArray(parsed.products) &&
        parsed.content &&
        parsed.settings
      ) {
        return createInitialState(parsed);
      }
    }
  } catch {
    // Повреждённые данные заменяем чистым состоянием
  }
  const initial = createInitialState(seed);
  try {
    window.localStorage.setItem(STATIC_CMS_STORAGE_KEY, JSON.stringify(initial));
  } catch {
    // Игнорируем ограничения квоты в приватном режиме
  }
  return initial;
}

function writeState(next: StaticCmsState) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STATIC_CMS_STORAGE_KEY, JSON.stringify(next));
  } catch {
    throw new Error(
      "Превышен лимит локального хранилища браузера. Удалите лишние загруженные изображения или используйте более компактные фото."
    );
  }
  window.dispatchEvent(new CustomEvent(STATIC_CMS_EVENT));
}

function pushLog(
  state: StaticCmsState,
  action: string,
  entityType: string,
  entityId: string,
  details: Record<string, unknown> = {}
) {
  state.auditLogs = [
    {
      id: makeUuid(),
      actorEmail: "owner@noir.coffee",
      action,
      entityType,
      entityId,
      details,
      createdAt: new Date().toISOString(),
    },
    ...state.auditLogs,
  ].slice(0, 30);
}

function computeMediaUsageCount(state: StaticCmsState, url: string): number {
  let count = 0;
  for (const p of state.products) {
    if (p.imageUrl === url) count++;
  }
  for (const c of state.categories) {
    if (c.imageUrl === url) count++;
  }
  for (const pr of state.promotions) {
    if (pr.coverImageUrl === url) count++;
  }
  if (
    state.content.home.heroImageDesktopUrl === url ||
    state.content.home.heroImageMobileUrl === url ||
    state.content.home.storyImageUrl === url ||
    state.content.about.baristaImageUrl === url ||
    state.content.about.extractionImageUrl === url ||
    state.content.contacts.interiorImageUrl === url
  ) {
    count++;
  }
  for (const g of state.content.about.galleryImages) {
    if (g.url === url) count++;
  }
  return count;
}

export function getStaticAdminBootstrap(
  seed?: Partial<StaticCmsState>
): AdminDashboardBootstrap {
  const state = readState(seed);
  const counts = new Map<string, number>();
  for (const p of state.products) {
    if (!p.isArchived) {
      counts.set(p.categoryId, (counts.get(p.categoryId) ?? 0) + 1);
    }
  }
  const nowMs = Date.now();
  const categories: CategoryWithCount[] = [...state.categories]
    .sort((a, b) => a.displayOrder - b.displayOrder)
    .map((c) => ({
      ...c,
      productsCount: counts.get(c.id) ?? 0,
    }));

  const media: MediaAssetWithUsage[] = state.media.map((m) => ({
    ...m,
    usageCount: computeMediaUsageCount(state, m.url),
  }));

  return {
    dbDriver: "sqlite",
    adminUser: {
      userId: "browser-owner",
      email: STATIC_DEMO_EMAIL,
      role: "owner",
      exp: 0,
    },
    stats: {
      totalProducts: state.products.filter((p) => !p.isArchived).length,
      availableProducts: state.products.filter((p) => !p.isArchived && p.isAvailable)
        .length,
      archivedProducts: state.products.filter((p) => p.isArchived).length,
      categoriesCount: categories.length,
      visibleCategoriesCount: categories.filter((c) => c.isVisible).length,
      activePromotionsCount: state.promotions.filter((pr) =>
        isPromotionCurrentlyActive(pr, nowMs)
      ).length,
      mediaCount: media.length,
      isDemoContacts: state.settings.isDemoContacts,
    },
    auditLogs: state.auditLogs,
    categories,
    products: [...state.products].sort((a, b) => a.displayOrder - b.displayOrder),
    promotions: state.promotions,
    media,
    content: state.content,
    settings: state.settings,
  };
}

export function getStaticPublicMenu(): {
  categories: CategoryRecord[];
  products: PublicProductDTO[];
  promotions: PromotionRecord[];
  settings: SiteSettingsRecord;
} {
  const state = readState();
  const categories = state.categories
    .filter((c) => c.isVisible)
    .sort((a, b) => a.displayOrder - b.displayOrder);
  const catMap = new Map(categories.map((c) => [c.id, c]));
  const nowMs = Date.now();
  const activePromos = state.promotions.filter((pr) =>
    isPromotionCurrentlyActive(pr, nowMs)
  );
  const products = state.products
    .filter((p) => !p.isArchived && catMap.has(p.categoryId))
    .sort((a, b) => a.displayOrder - b.displayOrder)
    .map((p) => {
      const cat = catMap.get(p.categoryId)!;
      return applyPromotionsToProduct(p, cat.name, cat.slug, activePromos);
    });

  return {
    categories,
    products,
    promotions: activePromos,
    settings: state.settings,
  };
}

export function getStaticPublicHome(): {
  home: HomePageContent;
  homePromotion: PromotionRecord | null;
  products: PublicProductDTO[];
  settings: SiteSettingsRecord;
} {
  const state = readState();
  const menu = getStaticPublicMenu();
  const activeHomePromos = menu.promotions
    .filter((pr) => pr.showOnHome)
    .sort((a, b) => a.priority - b.priority || a.displayOrder - b.displayOrder);
  return {
    home: state.content.home,
    homePromotion: activeHomePromos[0] ?? null,
    products: menu.products,
    settings: state.settings,
  };
}

export function getStaticPublicAbout(): {
  about: AboutPageContent;
  settings: SiteSettingsRecord;
} {
  const state = readState();
  return {
    about: state.content.about,
    settings: state.settings,
  };
}

export function getStaticPublicContacts(): {
  contacts: ContactsPageContent;
  settings: SiteSettingsRecord;
} {
  const state = readState();
  return {
    contacts: state.content.contacts,
    settings: state.settings,
  };
}

export function getStaticPublicProductBySlug(slug: string): {
  product: PublicProductDTO | null;
  related: PublicProductDTO[];
  settings: SiteSettingsRecord;
} {
  const menu = getStaticPublicMenu();
  const product = menu.products.find((p) => p.slug === slug) ?? null;
  const related = product
    ? menu.products
        .filter((p) => p.categoryId === product.categoryId && p.id !== product.id)
        .slice(0, 3)
    : [];
  return { product, related, settings: menu.settings };
}

export type StaticApiResult = {
  ok: boolean;
  status: number;
  data: Record<string, unknown>;
};

function err(status: number, error: string, extra?: Record<string, unknown>): StaticApiResult {
  return { ok: false, status, data: { error, ...extra } };
}

function ok(status: number, data: Record<string, unknown>): StaticApiResult {
  return { ok: true, status, data };
}

export async function compressImageInBrowser(
  file: File
): Promise<{
  fullUrl: string;
  thumbUrl: string;
  width: number;
  height: number;
  sizeBytes: number;
  mimeType: string;
}> {
  if (!file.type.startsWith("image/")) {
    throw new Error("Поддерживаются только изображения (JPEG, PNG, WebP, AVIF).");
  }
  if (file.size > 10 * 1024 * 1024) {
    throw new Error("Максимальный размер файла — 10 МБ.");
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("Не удалось декодировать изображение."));
      el.src = objectUrl;
    });

    const encodeAtMax = (maxW: number, quality: number) => {
      const scale = Math.min(1, maxW / Math.max(1, img.naturalWidth));
      const w = Math.max(1, Math.round(img.naturalWidth * scale));
      const h = Math.max(1, Math.round(img.naturalHeight * scale));
      const canvas = document.createElement("canvas");
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("Canvas 2D недоступен.");
      ctx.drawImage(img, 0, 0, w, h);
      const dataUrl = canvas.toDataURL("image/webp", quality);
      return { dataUrl, w, h };
    };

    const full = encodeAtMax(960, 0.82);
    const thumb = encodeAtMax(420, 0.76);
    const mimeMatch = full.dataUrl.match(/^data:([^;]+);/);

    return {
      fullUrl: full.dataUrl,
      thumbUrl: thumb.dataUrl,
      width: full.w,
      height: full.h,
      sizeBytes: Math.round((full.dataUrl.length * 3) / 4),
      mimeType: mimeMatch?.[1] ?? "image/webp",
    };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export async function handleStaticMediaUpload(
  file: File,
  meta: { altText: string; focusX: number; focusY: number }
): Promise<StaticApiResult> {
  try {
    const encoded = await compressImageInBrowser(file);
    const state = readState();
    const now = new Date().toISOString();
    const id = makeUuid();
    const record: MediaAssetRecord = {
      id,
      storageKey: `upload-${id.slice(0, 8)}.webp`,
      url: encoded.fullUrl,
      thumbUrl: encoded.thumbUrl,
      altText: meta.altText.trim() || file.name.replace(/\.[^.]+$/, ""),
      mimeType: encoded.mimeType,
      sizeBytes: encoded.sizeBytes,
      width: encoded.width,
      height: encoded.height,
      focusX: Math.max(0, Math.min(100, meta.focusX || 50)),
      focusY: Math.max(0, Math.min(100, meta.focusY || 50)),
      sourceKind: "upload",
      createdAt: now,
      updatedAt: now,
    };
    state.media = [record, ...state.media];
    pushLog(state, "upload_media", "media", record.id, { bytes: record.sizeBytes });
    writeState(state);
    return ok(201, { asset: { ...record, usageCount: 0 } });
  } catch (e) {
    return err(400, e instanceof Error ? e.message : "Ошибка загрузки фото.");
  }
}

export function handleStaticAdminRequest(
  rawPath: string,
  method = "GET",
  body?: unknown
): StaticApiResult {
  const url = new URL(rawPath, "https://noir.local");
  const p = url.pathname;
  const upper = method.toUpperCase();
  const state = readState();
  const boot = getStaticAdminBootstrap(state);

  if (p === "/api/admin/overview" && upper === "GET") {
    return ok(200, {
      dbDriver: boot.dbDriver,
      stats: boot.stats,
      auditLogs: boot.auditLogs,
      adminUser: boot.adminUser,
    });
  }

  // PRODUCTS
  if (p === "/api/admin/products") {
    if (upper === "GET") {
      return ok(200, { products: boot.products, categories: boot.categories });
    }
    if (upper === "POST") {
      const parsed = productInputSchema.safeParse(body);
      if (!parsed.success) {
        return err(400, parsed.error.issues[0]?.message ?? "Ошибка валидации позиции.");
      }
      if (state.products.some((x) => x.slug === parsed.data.slug)) {
        return err(409, "Позиция с таким slug уже существует.");
      }
      const now = new Date().toISOString();
      const id = makeUuid();
      const created: ProductRecord = {
        id,
        slug: parsed.data.slug,
        categoryId: parsed.data.categoryId,
        name: parsed.data.name,
        shortDescription: parsed.data.shortDescription,
        fullDescription: parsed.data.fullDescription,
        ingredients: parsed.data.ingredients,
        allergens: parsed.data.allergens ?? null,
        imageUrl: parsed.data.imageUrl,
        imageFocusX: parsed.data.imageFocusX,
        imageFocusY: parsed.data.imageFocusY,
        basePriceRub: parsed.data.basePriceRub,
        defaultUnitLabel: parsed.data.defaultUnitLabel,
        isAvailable: parsed.data.isAvailable,
        isArchived: parsed.data.isArchived,
        isNew: parsed.data.isNew,
        isHit: parsed.data.isHit,
        isSeasonal: parsed.data.isSeasonal,
        displayOrder: parsed.data.displayOrder,
        createdAt: now,
        updatedAt: now,
        variants: parsed.data.variants.map((v, idx) => ({
          id: v.id || makeUuid(),
          productId: id,
          label: v.label,
          sizeValue: v.sizeValue,
          priceRub: v.priceRub,
          isDefault: v.isDefault,
          displayOrder: v.displayOrder ?? idx,
        })),
        galleryImages: [],
      };
      state.products.push(created);
      pushLog(state, "create_product", "product", id, {
        name: created.name,
        price: created.basePriceRub,
      });
      writeState(state);
      return ok(201, { product: created });
    }
  }

  if (p.startsWith("/api/admin/products/")) {
    const id = decodeURIComponent(p.slice("/api/admin/products/".length));
    const idx = state.products.findIndex((x) => x.id === id);
    if (idx === -1) return err(404, "Позиция не найдена.");

    if (upper === "PATCH") {
      const parsed = productInputSchema.partial().safeParse(body);
      if (!parsed.success) {
        return err(400, parsed.error.issues[0]?.message ?? "Ошибка валидации полей.");
      }
      const existing = state.products[idx];
      const nextVariants = parsed.data.variants
        ? parsed.data.variants.map((v, i) => ({
            id: v.id || makeUuid(),
            productId: existing.id,
            label: v.label,
            sizeValue: v.sizeValue,
            priceRub: v.priceRub,
            isDefault: v.isDefault,
            displayOrder: v.displayOrder ?? i,
          }))
        : existing.variants;
      const updated: ProductRecord = {
        ...existing,
        ...parsed.data,
        allergens:
          parsed.data.allergens !== undefined
            ? parsed.data.allergens
            : existing.allergens,
        variants: nextVariants,
        updatedAt: new Date().toISOString(),
      };
      state.products[idx] = updated;
      pushLog(state, "update_product", "product", id, {
        name: updated.name,
        price: updated.basePriceRub,
      });
      writeState(state);
      return ok(200, { product: updated });
    }

    if (upper === "DELETE") {
      const hard = url.searchParams.get("hard") === "true";
      const existing = state.products[idx];
      if (hard) {
        state.products.splice(idx, 1);
      } else {
        state.products[idx] = {
          ...existing,
          isArchived: true,
          updatedAt: new Date().toISOString(),
        };
      }
      pushLog(state, hard ? "delete_product" : "archive_product", "product", id, {
        name: existing.name,
      });
      writeState(state);
      return ok(200, { ok: true });
    }
  }

  // CATEGORIES
  if (p === "/api/admin/categories") {
    if (upper === "GET") return ok(200, { categories: boot.categories });
    if (upper === "POST") {
      const parsed = categoryInputSchema.safeParse(body);
      if (!parsed.success) {
        return err(400, parsed.error.issues[0]?.message ?? "Проверьте поля категории.");
      }
      if (state.categories.some((c) => c.slug === parsed.data.slug)) {
        return err(409, "Категория с таким slug уже существует.");
      }
      const now = new Date().toISOString();
      const created: CategoryRecord = {
        id: makeUuid(),
        ...parsed.data,
        createdAt: now,
        updatedAt: now,
      };
      state.categories.push(created);
      pushLog(state, "create_category", "category", created.id, { name: created.name });
      writeState(state);
      return ok(201, { category: created });
    }
  }

  if (p.startsWith("/api/admin/categories/")) {
    const id = decodeURIComponent(p.slice("/api/admin/categories/".length));
    const idx = state.categories.findIndex((c) => c.id === id);
    if (idx === -1) return err(404, "Категория не найдена.");

    if (upper === "PATCH") {
      const parsed = categoryInputSchema.partial().safeParse(body);
      if (!parsed.success) {
        return err(400, parsed.error.issues[0]?.message ?? "Ошибка валидации категории.");
      }
      state.categories[idx] = {
        ...state.categories[idx],
        ...parsed.data,
        updatedAt: new Date().toISOString(),
      };
      pushLog(state, "update_category", "category", id, {
        name: state.categories[idx].name,
      });
      writeState(state);
      return ok(200, { category: state.categories[idx] });
    }

    if (upper === "DELETE") {
      const reassignTo = url.searchParams.get("reassignTo");
      const linkedCount = state.products.filter((x) => x.categoryId === id).length;
      if (linkedCount > 0) {
        if (!reassignTo || reassignTo === id) {
          return err(
            409,
            `В категории ${linkedCount} поз. Выберите категорию для переноса перед удалением.`,
            { productsCount: linkedCount }
          );
        }
        state.products = state.products.map((x) =>
          x.categoryId === id ? { ...x, categoryId: reassignTo } : x
        );
      }
      state.categories.splice(idx, 1);
      pushLog(state, "delete_category", "category", id, { reassignTo });
      writeState(state);
      return ok(200, { ok: true });
    }
  }

  // PROMOTIONS
  if (p === "/api/admin/promotions") {
    if (upper === "GET") {
      return ok(200, {
        promotions: state.promotions,
        products: state.products.filter((x) => !x.isArchived),
      });
    }
    if (upper === "POST") {
      const parsed = promotionInputSchema.safeParse(body);
      if (!parsed.success) {
        return err(400, parsed.error.issues[0]?.message ?? "Проверьте параметры акции.");
      }
      if (state.promotions.some((x) => x.slug === parsed.data.slug)) {
        return err(409, "Акция с таким slug уже существует.");
      }
      const now = new Date().toISOString();
      const id = makeUuid();
      const created: PromotionRecord = {
        id,
        slug: parsed.data.slug,
        title: parsed.data.title,
        subtitle: parsed.data.subtitle,
        description: parsed.data.description,
        coverImageUrl: parsed.data.coverImageUrl,
        accentTone: parsed.data.accentTone,
        startsAt: parsed.data.startsAt,
        endsAt: parsed.data.endsAt,
        status: parsed.data.status,
        discountType: parsed.data.discountType,
        discountValue: parsed.data.discountValue,
        priority: parsed.data.priority,
        displayOrder: parsed.data.displayOrder,
        showOnHome: parsed.data.showOnHome,
        showInMenu: parsed.data.showInMenu,
        createdAt: now,
        updatedAt: now,
        products: parsed.data.products.map((item) => ({
          promotionId: id,
          productId: item.productId,
          specialPriceRub: item.specialPriceRub ?? null,
        })),
      };
      state.promotions.unshift(created);
      pushLog(state, "create_promotion", "promotion", id, { title: created.title });
      writeState(state);
      return ok(201, { promotion: created });
    }
  }

  if (p.startsWith("/api/admin/promotions/")) {
    const id = decodeURIComponent(p.slice("/api/admin/promotions/".length));
    const idx = state.promotions.findIndex((x) => x.id === id);
    if (idx === -1) return err(404, "Акция не найдена.");

    if (upper === "PATCH") {
      const existing = state.promotions[idx];
      const merged = {
        ...existing,
        products: existing.products.map((item) => ({
          productId: item.productId,
          specialPriceRub: item.specialPriceRub,
        })),
        ...(typeof body === "object" && body !== null ? body : {}),
      };
      const parsed = promotionInputSchema.safeParse(merged);
      if (!parsed.success) {
        return err(400, parsed.error.issues[0]?.message ?? "Ошибка валидации акции.");
      }
      const updated: PromotionRecord = {
        ...existing,
        ...parsed.data,
        products: parsed.data.products.map((item) => ({
          promotionId: id,
          productId: item.productId,
          specialPriceRub: item.specialPriceRub ?? null,
        })),
        updatedAt: new Date().toISOString(),
      };
      state.promotions[idx] = updated;
      pushLog(state, "update_promotion", "promotion", id, {
        title: updated.title,
        status: updated.status,
      });
      writeState(state);
      return ok(200, { promotion: updated });
    }

    if (upper === "DELETE") {
      state.promotions.splice(idx, 1);
      pushLog(state, "delete_promotion", "promotion", id);
      writeState(state);
      return ok(200, { ok: true });
    }
  }

  // MEDIA
  if (p === "/api/admin/media" && upper === "GET") {
    return ok(200, { assets: boot.media });
  }

  if (p.startsWith("/api/admin/media/")) {
    const id = decodeURIComponent(p.slice("/api/admin/media/".length));
    const idx = state.media.findIndex((m) => m.id === id);
    if (idx === -1) return err(404, "Медиа-файл не найден.");

    if (upper === "PATCH") {
      const b = (body ?? {}) as { focusX?: number; focusY?: number; altText?: string };
      state.media[idx] = {
        ...state.media[idx],
        focusX: Math.max(0, Math.min(100, Number(b.focusX ?? 50))),
        focusY: Math.max(0, Math.min(100, Number(b.focusY ?? 50))),
        altText:
          typeof b.altText === "string"
            ? b.altText.trim().slice(0, 140)
            : state.media[idx].altText,
        updatedAt: new Date().toISOString(),
      };
      pushLog(state, "update_media_focus", "media", id);
      writeState(state);
      return ok(200, { asset: state.media[idx] });
    }

    if (upper === "DELETE") {
      const asset = state.media[idx];
      if (asset.sourceKind === "seed") {
        return err(400, "Базовые seed-изображения защищены от удаления.");
      }
      const usage = computeMediaUsageCount(state, asset.url);
      if (usage > 0) {
        return err(409, `Изображение используется в ${usage} элементах сайта.`);
      }
      state.media.splice(idx, 1);
      pushLog(state, "delete_media", "media", id);
      writeState(state);
      return ok(200, { ok: true });
    }
  }

  // CONTENT
  if (p === "/api/admin/content") {
    if (upper === "GET") return ok(200, { ...state.content });
    if (upper === "PUT") {
      const b = (body ?? {}) as { pageKey?: keyof PageContentMap; content?: unknown };
      if (
        (b.pageKey !== "home" && b.pageKey !== "about" && b.pageKey !== "contacts") ||
        !b.content ||
        typeof b.content !== "object"
      ) {
        return err(400, "Некорректные данные страницы.");
      }
      state.content = {
        ...state.content,
        [b.pageKey]: b.content,
      };
      pushLog(state, "update_page_content", "page_content", b.pageKey);
      writeState(state);
      return ok(200, { pageKey: b.pageKey, content: state.content[b.pageKey] });
    }
  }

  // SETTINGS
  if (p === "/api/admin/settings") {
    if (upper === "GET") return ok(200, { settings: state.settings });
    if (upper === "PUT") {
      const parsed = settingsInputSchema.safeParse(body);
      if (!parsed.success) {
        return err(400, parsed.error.issues[0]?.message ?? "Проверьте поля настроек.");
      }
      state.settings = {
        ...parsed.data,
        updatedAt: new Date().toISOString(),
      };
      pushLog(state, "update_settings", "site_settings", "1");
      writeState(state);
      return ok(200, { settings: state.settings });
    }
    if (upper === "PATCH") {
      return err(
        400,
        "В браузерной версии GitHub Pages смена серверного пароля не требуется."
      );
    }
  }

  return err(404, "Неизвестный маршрут CMS.");
}

export function resetStaticCmsStore() {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(STATIC_CMS_STORAGE_KEY);
  window.dispatchEvent(new CustomEvent(STATIC_CMS_EVENT));
}

export function exportStaticCmsJson(): string {
  return JSON.stringify(readState(), null, 2);
}
