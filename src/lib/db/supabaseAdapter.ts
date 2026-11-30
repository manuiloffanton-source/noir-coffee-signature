import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type {
  CategoryRecord,
  MediaAssetRecord,
  PageContentMap,
  ProductRecord,
  PromotionRecord,
  SiteSettingsRecord,
} from "./types";

/**
 * Клиент Supabase (публичный anon или серверный service_role).
 * service_role ключ используется ИСКЛЮЧИТЕЛЬНО на сервере после проверки requireAdmin()
 * и никогда не передаётся в клиентский бандл.
 */
export function hasSupabaseConfig(): boolean {
  const driver = process.env.NOIR_DB_DRIVER ?? "auto";
  if (driver === "sqlite") return false;
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );
}

export function createSupabasePublicClient(): SupabaseClient {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    { auth: { persistSession: false, autoRefreshToken: false } }
  );
}

export function createSupabaseServiceClient(): SupabaseClient {
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!serviceKey) {
    throw new Error("SUPABASE_SERVICE_ROLE_KEY не задан на сервере.");
  }
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

function mapCategory(r: Record<string, unknown>): CategoryRecord {
  return {
    id: String(r.id),
    slug: String(r.slug),
    name: String(r.name),
    description: String(r.description ?? ""),
    imageUrl: String(r.image_url ?? ""),
    displayOrder: Number(r.display_order),
    isVisible: Boolean(r.is_visible),
    createdAt: String(r.created_at),
    updatedAt: String(r.updated_at),
  };
}

export const supabaseRepo = {
  async listCategories(includeHidden: boolean): Promise<CategoryRecord[]> {
    const client = includeHidden
      ? createSupabaseServiceClient()
      : createSupabasePublicClient();
    let q = client
      .from("categories")
      .select("*")
      .order("display_order", { ascending: true });
    if (!includeHidden) q = q.eq("is_visible", true);
    const { data, error } = await q;
    if (error) throw new Error(error.message);
    return (data ?? []).map((r) => mapCategory(r as Record<string, unknown>));
  },

  async listProducts(includeArchived: boolean): Promise<ProductRecord[]> {
    const client = includeArchived
      ? createSupabaseServiceClient()
      : createSupabasePublicClient();
    let q = client
      .from("products")
      .select("*, product_variants(*), product_images(*)")
      .order("display_order", { ascending: true });
    if (!includeArchived) q = q.eq("is_archived", false);
    const { data, error } = await q;
    if (error) throw new Error(error.message);
    return (data ?? []).map((row) => {
      const r = row as Record<string, unknown>;
      const vars = ((r.product_variants as Array<Record<string, unknown>>) ?? []).map((v) => ({
        id: String(v.id),
        productId: String(v.product_id),
        label: String(v.label),
        sizeValue: String(v.size_value),
        priceRub: Number(v.price_rub),
        isDefault: Boolean(v.is_default),
        displayOrder: Number(v.display_order),
      }));
      const imgs = ((r.product_images as Array<Record<string, unknown>>) ?? []).map((i) => ({
        id: String(i.id),
        productId: String(i.product_id),
        imageUrl: String(i.image_url),
        altText: String(i.alt_text ?? ""),
        displayOrder: Number(i.display_order),
      }));
      return {
        id: String(r.id),
        slug: String(r.slug),
        categoryId: String(r.category_id),
        name: String(r.name),
        shortDescription: String(r.short_description),
        fullDescription: String(r.full_description),
        ingredients: String(r.ingredients),
        allergens: r.allergens === null ? null : String(r.allergens),
        imageUrl: String(r.image_url),
        imageFocusX: Number(r.image_focus_x ?? 50),
        imageFocusY: Number(r.image_focus_y ?? 50),
        basePriceRub: Number(r.base_price_rub),
        defaultUnitLabel: String(r.default_unit_label),
        isAvailable: Boolean(r.is_available),
        isArchived: Boolean(r.is_archived),
        isNew: Boolean(r.is_new),
        isHit: Boolean(r.is_hit),
        isSeasonal: Boolean(r.is_seasonal),
        displayOrder: Number(r.display_order),
        createdAt: String(r.created_at),
        updatedAt: String(r.updated_at),
        variants: vars,
        galleryImages: imgs,
      };
    });
  },

  async listPromotions(): Promise<PromotionRecord[]> {
    const client = createSupabaseServiceClient();
    const { data, error } = await client
      .from("promotions")
      .select("*, promotion_products(*)")
      .order("priority", { ascending: true });
    if (error) throw new Error(error.message);
    return (data ?? []).map((row) => {
      const r = row as Record<string, unknown>;
      return {
        id: String(r.id),
        slug: String(r.slug),
        title: String(r.title),
        subtitle: String(r.subtitle ?? ""),
        description: String(r.description ?? ""),
        coverImageUrl: String(r.cover_image_url ?? ""),
        accentTone: String(r.accent_tone) as PromotionRecord["accentTone"],
        startsAt: String(r.starts_at),
        endsAt: String(r.ends_at),
        status: String(r.status) as PromotionRecord["status"],
        discountType: String(r.discount_type) as PromotionRecord["discountType"],
        discountValue: Number(r.discount_value),
        priority: Number(r.priority),
        displayOrder: Number(r.display_order),
        showOnHome: Boolean(r.show_on_home),
        showInMenu: Boolean(r.show_in_menu),
        createdAt: String(r.created_at),
        updatedAt: String(r.updated_at),
        products: ((r.promotion_products as Array<Record<string, unknown>>) ?? []).map((lp) => ({
          promotionId: String(lp.promotion_id),
          productId: String(lp.product_id),
          specialPriceRub: lp.special_price_rub === null ? null : Number(lp.special_price_rub),
        })),
      };
    });
  },

  async getSettings(): Promise<SiteSettingsRecord> {
    const client = createSupabasePublicClient();
    const { data, error } = await client
      .from("site_settings")
      .select("*")
      .eq("id", 1)
      .single();
    if (error) throw new Error(error.message);
    const r = data as Record<string, unknown>;
    return {
      brandName: String(r.brand_name),
      timezone: String(r.timezone),
      address: String(r.address),
      hours: String(r.hours),
      phone: String(r.phone),
      email: String(r.email),
      instagramUrl: String(r.instagram_url ?? ""),
      telegramUrl: String(r.telegram_url ?? ""),
      routeUrl: String(r.route_url ?? ""),
      isDemoContacts: Boolean(r.is_demo_contacts),
      updatedAt: String(r.updated_at),
    };
  },

  async getPageContent<K extends keyof PageContentMap>(pageKey: K): Promise<PageContentMap[K]> {
    const client = createSupabasePublicClient();
    const { data, error } = await client
      .from("page_content")
      .select("content")
      .eq("page_key", pageKey)
      .single();
    if (error) throw new Error(error.message);
    return (data as { content: PageContentMap[K] }).content;
  },

  async listMediaAssets(): Promise<MediaAssetRecord[]> {
    const client = createSupabasePublicClient();
    const { data, error } = await client
      .from("media_assets")
      .select("*")
      .order("created_at", { ascending: false });
    if (error) throw new Error(error.message);
    return (data ?? []).map((row) => {
      const r = row as Record<string, unknown>;
      return {
        id: String(r.id),
        storageKey: String(r.storage_key),
        url: String(r.url),
        thumbUrl: String(r.thumb_url),
        altText: String(r.alt_text ?? ""),
        mimeType: String(r.mime_type),
        sizeBytes: Number(r.size_bytes),
        width: Number(r.width),
        height: Number(r.height),
        focusX: Number(r.focus_x ?? 50),
        focusY: Number(r.focus_y ?? 50),
        sourceKind: String(r.source_kind) as "seed" | "upload",
        createdAt: String(r.created_at),
        updatedAt: String(r.updated_at),
      };
    });
  },
};
