import { applyPromotionsToProduct, isPromotionCurrentlyActive } from "@/lib/promotions";
import { sqliteRepo } from "./sqliteAdapter";
import { hasSupabaseConfig, supabaseRepo } from "./supabaseAdapter";
import type {
  AboutPageContent,
  CategoryRecord,
  ContactsPageContent,
  HomePageContent,
  PromotionRecord,
  PublicProductDTO,
  SiteSettingsRecord,
} from "./types";

export function getActiveDbDriverName(): "supabase" | "sqlite" {
  return hasSupabaseConfig() ? "supabase" : "sqlite";
}

export async function getPublicMenuBundle(): Promise<{
  categories: CategoryRecord[];
  products: PublicProductDTO[];
  promotions: PromotionRecord[];
  settings: SiteSettingsRecord;
}> {
  const isSupa = hasSupabaseConfig();
  const categories = isSupa
    ? await supabaseRepo.listCategories(false)
    : sqliteRepo.listCategories(false);
  const rawProducts = isSupa
    ? await supabaseRepo.listProducts(false)
    : sqliteRepo.listProducts(false);
  const allPromos = isSupa
    ? await supabaseRepo.listPromotions()
    : sqliteRepo.listPromotions();
  const settings = isSupa
    ? await supabaseRepo.getSettings()
    : sqliteRepo.getSettings();

  const catMap = new Map(categories.map((c) => [c.id, c]));
  const nowMs = Date.now();
  const activePromos = allPromos.filter((pr) => isPromotionCurrentlyActive(pr, nowMs));

  const products = rawProducts
    .filter((p) => catMap.has(p.categoryId))
    .map((p) => {
      const cat = catMap.get(p.categoryId)!;
      return applyPromotionsToProduct(p, cat.name, cat.slug, activePromos);
    });

  return {
    categories,
    products,
    promotions: activePromos,
    settings,
  };
}

export async function getPublicProductBySlug(
  slug: string
): Promise<PublicProductDTO | null> {
  const bundle = await getPublicMenuBundle();
  return bundle.products.find((p) => p.slug === slug) ?? null;
}

export async function getPublicHomeBundle(): Promise<{
  home: HomePageContent;
  homePromotion: PromotionRecord | null;
  settings: SiteSettingsRecord;
}> {
  const isSupa = hasSupabaseConfig();
  const home = isSupa
    ? await supabaseRepo.getPageContent("home")
    : sqliteRepo.getPageContent("home");
  const allPromos = isSupa
    ? await supabaseRepo.listPromotions()
    : sqliteRepo.listPromotions();
  const settings = isSupa
    ? await supabaseRepo.getSettings()
    : sqliteRepo.getSettings();

  const nowMs = Date.now();
  const activeHomePromos = allPromos
    .filter((pr) => pr.showOnHome && isPromotionCurrentlyActive(pr, nowMs))
    .sort((a, b) => a.priority - b.priority || a.displayOrder - b.displayOrder);

  return {
    home,
    homePromotion: activeHomePromos[0] ?? null,
    settings,
  };
}

export async function getPublicAboutBundle(): Promise<{
  about: AboutPageContent;
  settings: SiteSettingsRecord;
}> {
  const isSupa = hasSupabaseConfig();
  const about = isSupa
    ? await supabaseRepo.getPageContent("about")
    : sqliteRepo.getPageContent("about");
  const settings = isSupa
    ? await supabaseRepo.getSettings()
    : sqliteRepo.getSettings();
  return { about, settings };
}

export async function getPublicContactsBundle(): Promise<{
  contacts: ContactsPageContent;
  settings: SiteSettingsRecord;
}> {
  const isSupa = hasSupabaseConfig();
  const contacts = isSupa
    ? await supabaseRepo.getPageContent("contacts")
    : sqliteRepo.getPageContent("contacts");
  const settings = isSupa
    ? await supabaseRepo.getSettings()
    : sqliteRepo.getSettings();
  return { contacts, settings };
}

export { sqliteRepo };
