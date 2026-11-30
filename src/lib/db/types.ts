export type PromotionStatus =
  | "draft"
  | "scheduled"
  | "active"
  | "paused"
  | "ended"
  | "archived";

export type PromotionDiscountType =
  | "percent"
  | "fixed_amount"
  | "special_price";

export type PromotionAccentTone = "espresso" | "mocha" | "sand" | "noir";

export interface CategoryRecord {
  id: string;
  slug: string;
  name: string;
  description: string;
  imageUrl: string;
  displayOrder: number;
  isVisible: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ProductVariantRecord {
  id: string;
  productId: string;
  label: string;
  sizeValue: string;
  priceRub: number;
  isDefault: boolean;
  displayOrder: number;
}

export interface ProductImageRecord {
  id: string;
  productId: string;
  imageUrl: string;
  altText: string;
  displayOrder: number;
}

export interface ProductRecord {
  id: string;
  slug: string;
  categoryId: string;
  name: string;
  shortDescription: string;
  fullDescription: string;
  ingredients: string;
  allergens: string | null;
  imageUrl: string;
  imageFocusX: number;
  imageFocusY: number;
  basePriceRub: number;
  defaultUnitLabel: string;
  isAvailable: boolean;
  isArchived: boolean;
  isNew: boolean;
  isHit: boolean;
  isSeasonal: boolean;
  displayOrder: number;
  createdAt: string;
  updatedAt: string;
  variants: ProductVariantRecord[];
  galleryImages: ProductImageRecord[];
}

export interface PromotionProductLink {
  promotionId: string;
  productId: string;
  specialPriceRub: number | null;
}

export interface PromotionRecord {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  description: string;
  coverImageUrl: string;
  accentTone: PromotionAccentTone;
  startsAt: string;
  endsAt: string;
  status: PromotionStatus;
  discountType: PromotionDiscountType;
  discountValue: number;
  priority: number;
  displayOrder: number;
  showOnHome: boolean;
  showInMenu: boolean;
  createdAt: string;
  updatedAt: string;
  products: PromotionProductLink[];
}

export interface MediaAssetRecord {
  id: string;
  storageKey: string;
  url: string;
  thumbUrl: string;
  altText: string;
  mimeType: string;
  sizeBytes: number;
  width: number;
  height: number;
  focusX: number;
  focusY: number;
  sourceKind: "seed" | "upload";
  createdAt: string;
  updatedAt: string;
}

export interface SiteSettingsRecord {
  brandName: string;
  timezone: string;
  address: string;
  hours: string;
  phone: string;
  email: string;
  instagramUrl: string;
  telegramUrl: string;
  routeUrl: string;
  isDemoContacts: boolean;
  updatedAt: string;
}

export interface HomePageContent {
  heroEyebrow: string;
  heroTitleLine1: string;
  heroTitleLine2: string;
  heroSubtitle: string;
  heroCtaLabel: string;
  heroImageDesktopUrl: string;
  heroImageMobileUrl: string;
  heroFootnoteLeft: string;
  heroFootnoteRight: string;
  storyEyebrow: string;
  storyTitleLine1: string;
  storyTitleLine2: string;
  storyImageUrl: string;
  storyCaptionLeft: string;
  storyCaptionRight: string;
  invitationEyebrow: string;
  invitationTitle: string;
  invitationDescription: string;
}

export interface AboutPageContent {
  eyebrow: string;
  titleLine1: string;
  titleLine2: string;
  lead: string;
  philosophyTitle: string;
  philosophyText: string;
  storyTitle: string;
  storyText: string;
  baristaImageUrl: string;
  extractionImageUrl: string;
  interiorTitle: string;
  interiorLead: string;
  materials: string[];
  galleryImages: Array<{
    url: string;
    caption: string;
    material: string;
  }>;
}

export interface ContactsPageContent {
  eyebrow: string;
  titleLine1: string;
  titleLine2: string;
  lead: string;
  demoNotice: string;
  interiorImageUrl: string;
}

export type PageContentMap = {
  home: HomePageContent;
  about: AboutPageContent;
  contacts: ContactsPageContent;
};

export interface AdminUserRecord {
  id: string;
  email: string;
  passwordHash: string;
  role: "owner" | "admin";
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface AdminAuditLogRecord {
  id: string;
  actorEmail: string;
  action: string;
  entityType: string;
  entityId: string;
  details: Record<string, unknown>;
  createdAt: string;
}

export interface AppliedPromotionInfo {
  promotionId: string;
  slug: string;
  title: string;
  discountType: PromotionDiscountType;
  discountValue: number;
  originalPriceRub: number;
  finalPriceRub: number;
}

export interface EnrichedVariant extends ProductVariantRecord {
  finalPriceRub: number;
  hasDiscount: boolean;
}

export interface PublicProductDTO extends ProductRecord {
  categoryName: string;
  categorySlug: string;
  activePromotion: AppliedPromotionInfo | null;
  variants: EnrichedVariant[];
}
