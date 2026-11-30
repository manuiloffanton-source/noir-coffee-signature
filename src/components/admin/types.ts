import type {
  AdminAuditLogRecord,
  CategoryRecord,
  MediaAssetRecord,
  PageContentMap,
  ProductRecord,
  PromotionRecord,
  SiteSettingsRecord,
} from "@/lib/db/types";

export interface AdminSessionInfo {
  userId: string;
  email: string;
  role: "owner" | "admin";
  exp: number;
}

export type AdminTabId =
  | "overview"
  | "menu"
  | "categories"
  | "promotions"
  | "media"
  | "content"
  | "settings";

export interface AdminOverviewStats {
  totalProducts: number;
  availableProducts: number;
  archivedProducts: number;
  categoriesCount: number;
  visibleCategoriesCount: number;
  activePromotionsCount: number;
  mediaCount: number;
  isDemoContacts: boolean;
}

export interface CategoryWithCount extends CategoryRecord {
  productsCount: number;
}

export interface MediaAssetWithUsage extends MediaAssetRecord {
  usageCount: number;
}

export interface AdminDashboardBootstrap {
  dbDriver: "sqlite" | "supabase";
  adminUser: AdminSessionInfo;
  stats: AdminOverviewStats;
  auditLogs: AdminAuditLogRecord[];
  categories: CategoryWithCount[];
  products: ProductRecord[];
  promotions: PromotionRecord[];
  media: MediaAssetWithUsage[];
  content: PageContentMap;
  settings: SiteSettingsRecord;
}
