import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import {
  createSeedMediaAssets,
  SEED_ABOUT_CONTENT,
  SEED_CATEGORIES,
  SEED_CONTACTS_CONTENT,
  SEED_HOME_CONTENT,
  SEED_PRODUCTS,
  SEED_PROMOTIONS,
  SEED_SETTINGS,
} from "./seedData";
import type {
  AdminAuditLogRecord,
  AdminUserRecord,
  CategoryRecord,
  MediaAssetRecord,
  PageContentMap,
  ProductRecord,
  PromotionRecord,
  SiteSettingsRecord,
} from "./types";

const DATA_DIR = path.join(process.cwd(), "data");
const DB_PATH = path.join(DATA_DIR, "noir.sqlite");

let dbSingleton: DatabaseSync | null = null;
let initialized = false;

function getDb(): DatabaseSync {
  if (!dbSingleton) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    dbSingleton = new DatabaseSync(DB_PATH);
    dbSingleton.exec("PRAGMA foreign_keys = ON;");
    dbSingleton.exec("PRAGMA journal_mode = WAL;");
    dbSingleton.exec("PRAGMA busy_timeout = 5000;");
  }
  if (!initialized) {
    ensureSchemaAndSeed(dbSingleton);
    initialized = true;
  }
  return dbSingleton;
}

function ensureSchemaAndSeed(db: DatabaseSync) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS admin_users (
      id TEXT PRIMARY KEY,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL CHECK (role IN ('owner', 'admin')),
      is_active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS media_assets (
      id TEXT PRIMARY KEY,
      storage_key TEXT NOT NULL UNIQUE,
      url TEXT NOT NULL,
      thumb_url TEXT NOT NULL,
      alt_text TEXT NOT NULL DEFAULT '',
      mime_type TEXT NOT NULL,
      size_bytes INTEGER NOT NULL CHECK (size_bytes > 0),
      width INTEGER NOT NULL CHECK (width > 0),
      height INTEGER NOT NULL CHECK (height > 0),
      focus_x REAL NOT NULL DEFAULT 50 CHECK (focus_x BETWEEN 0 AND 100),
      focus_y REAL NOT NULL DEFAULT 50 CHECK (focus_y BETWEEN 0 AND 100),
      source_kind TEXT NOT NULL DEFAULT 'upload' CHECK (source_kind IN ('seed', 'upload')),
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS categories (
      id TEXT PRIMARY KEY,
      slug TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      image_url TEXT NOT NULL DEFAULT '',
      display_order INTEGER NOT NULL DEFAULT 0,
      is_visible INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS products (
      id TEXT PRIMARY KEY,
      slug TEXT NOT NULL UNIQUE,
      category_id TEXT NOT NULL REFERENCES categories(id) ON DELETE RESTRICT,
      name TEXT NOT NULL,
      short_description TEXT NOT NULL,
      full_description TEXT NOT NULL,
      ingredients TEXT NOT NULL,
      allergens TEXT,
      image_url TEXT NOT NULL,
      image_focus_x REAL NOT NULL DEFAULT 50 CHECK (image_focus_x BETWEEN 0 AND 100),
      image_focus_y REAL NOT NULL DEFAULT 50 CHECK (image_focus_y BETWEEN 0 AND 100),
      base_price_rub INTEGER NOT NULL CHECK (base_price_rub >= 0),
      default_unit_label TEXT NOT NULL DEFAULT '220 мл',
      is_available INTEGER NOT NULL DEFAULT 1,
      is_archived INTEGER NOT NULL DEFAULT 0,
      is_new INTEGER NOT NULL DEFAULT 0,
      is_hit INTEGER NOT NULL DEFAULT 0,
      is_seasonal INTEGER NOT NULL DEFAULT 0,
      display_order INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS product_variants (
      id TEXT PRIMARY KEY,
      product_id TEXT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
      label TEXT NOT NULL,
      size_value TEXT NOT NULL,
      price_rub INTEGER NOT NULL CHECK (price_rub >= 0),
      is_default INTEGER NOT NULL DEFAULT 0,
      display_order INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS product_images (
      id TEXT PRIMARY KEY,
      product_id TEXT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
      image_url TEXT NOT NULL,
      alt_text TEXT NOT NULL DEFAULT '',
      display_order INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS promotions (
      id TEXT PRIMARY KEY,
      slug TEXT NOT NULL UNIQUE,
      title TEXT NOT NULL,
      subtitle TEXT NOT NULL DEFAULT '',
      description TEXT NOT NULL DEFAULT '',
      cover_image_url TEXT NOT NULL DEFAULT '',
      accent_tone TEXT NOT NULL DEFAULT 'espresso' CHECK (accent_tone IN ('espresso', 'mocha', 'sand', 'noir')),
      starts_at TEXT NOT NULL,
      ends_at TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'scheduled', 'active', 'paused', 'ended', 'archived')),
      discount_type TEXT NOT NULL CHECK (discount_type IN ('percent', 'fixed_amount', 'special_price')),
      discount_value INTEGER NOT NULL CHECK (discount_value >= 0),
      priority INTEGER NOT NULL DEFAULT 10,
      display_order INTEGER NOT NULL DEFAULT 0,
      show_on_home INTEGER NOT NULL DEFAULT 0,
      show_in_menu INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS promotion_products (
      promotion_id TEXT NOT NULL REFERENCES promotions(id) ON DELETE CASCADE,
      product_id TEXT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
      special_price_rub INTEGER CHECK (special_price_rub IS NULL OR special_price_rub >= 0),
      PRIMARY KEY (promotion_id, product_id)
    );

    CREATE TABLE IF NOT EXISTS site_settings (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      brand_name TEXT NOT NULL,
      timezone TEXT NOT NULL,
      address TEXT NOT NULL,
      hours TEXT NOT NULL,
      phone TEXT NOT NULL,
      email TEXT NOT NULL,
      instagram_url TEXT NOT NULL DEFAULT '',
      telegram_url TEXT NOT NULL DEFAULT '',
      route_url TEXT NOT NULL DEFAULT '',
      is_demo_contacts INTEGER NOT NULL DEFAULT 1,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS page_content (
      page_key TEXT PRIMARY KEY CHECK (page_key IN ('home', 'about', 'contacts')),
      content_json TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS admin_audit_logs (
      id TEXT PRIMARY KEY,
      actor_email TEXT NOT NULL,
      action TEXT NOT NULL,
      entity_type TEXT NOT NULL,
      entity_id TEXT NOT NULL,
      details_json TEXT NOT NULL DEFAULT '{}',
      created_at TEXT NOT NULL
    );
  `);

  const countRow = db
    .prepare("SELECT COUNT(*) as cnt FROM categories")
    .get() as { cnt: number };

  if (countRow.cnt === 0) {
    db.exec("BEGIN IMMEDIATE");
    try {
      const insertMedia = db.prepare(`
        INSERT OR IGNORE INTO media_assets
        (id, storage_key, url, thumb_url, alt_text, mime_type, size_bytes, width, height, focus_x, focus_y, source_kind, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);
      for (const m of createSeedMediaAssets()) {
        insertMedia.run(
          m.id,
          m.storageKey,
          m.url,
          m.thumbUrl,
          m.altText,
          m.mimeType,
          m.sizeBytes,
          m.width,
          m.height,
          m.focusX,
          m.focusY,
          m.sourceKind,
          m.createdAt,
          m.updatedAt
        );
      }

      const insertCat = db.prepare(`
        INSERT INTO categories (id, slug, name, description, image_url, display_order, is_visible, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);
      for (const c of SEED_CATEGORIES) {
        insertCat.run(
          c.id,
          c.slug,
          c.name,
          c.description,
          c.imageUrl,
          c.displayOrder,
          c.isVisible ? 1 : 0,
          c.createdAt,
          c.updatedAt
        );
      }

      const insertProd = db.prepare(`
        INSERT INTO products (
          id, slug, category_id, name, short_description, full_description, ingredients, allergens,
          image_url, image_focus_x, image_focus_y, base_price_rub, default_unit_label,
          is_available, is_archived, is_new, is_hit, is_seasonal, display_order, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);
      const insertVar = db.prepare(`
        INSERT INTO product_variants (id, product_id, label, size_value, price_rub, is_default, display_order)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `);
      for (const p of SEED_PRODUCTS) {
        insertProd.run(
          p.id,
          p.slug,
          p.categoryId,
          p.name,
          p.shortDescription,
          p.fullDescription,
          p.ingredients,
          p.allergens,
          p.imageUrl,
          p.imageFocusX,
          p.imageFocusY,
          p.basePriceRub,
          p.defaultUnitLabel,
          p.isAvailable ? 1 : 0,
          p.isArchived ? 1 : 0,
          p.isNew ? 1 : 0,
          p.isHit ? 1 : 0,
          p.isSeasonal ? 1 : 0,
          p.displayOrder,
          p.createdAt,
          p.updatedAt
        );
        for (const vr of p.variants) {
          insertVar.run(
            vr.id,
            vr.productId,
            vr.label,
            vr.sizeValue,
            vr.priceRub,
            vr.isDefault ? 1 : 0,
            vr.displayOrder
          );
        }
      }

      const insertPromo = db.prepare(`
        INSERT INTO promotions (
          id, slug, title, subtitle, description, cover_image_url, accent_tone,
          starts_at, ends_at, status, discount_type, discount_value, priority, display_order,
          show_on_home, show_in_menu, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);
      const insertPromoProd = db.prepare(`
        INSERT INTO promotion_products (promotion_id, product_id, special_price_rub)
        VALUES (?, ?, ?)
      `);
      for (const pr of SEED_PROMOTIONS) {
        insertPromo.run(
          pr.id,
          pr.slug,
          pr.title,
          pr.subtitle,
          pr.description,
          pr.coverImageUrl,
          pr.accentTone,
          pr.startsAt,
          pr.endsAt,
          pr.status,
          pr.discountType,
          pr.discountValue,
          pr.priority,
          pr.displayOrder,
          pr.showOnHome ? 1 : 0,
          pr.showInMenu ? 1 : 0,
          pr.createdAt,
          pr.updatedAt
        );
        for (const link of pr.products) {
          insertPromoProd.run(link.promotionId, link.productId, link.specialPriceRub);
        }
      }

      db.prepare(`
        INSERT INTO site_settings (id, brand_name, timezone, address, hours, phone, email, instagram_url, telegram_url, route_url, is_demo_contacts, updated_at)
        VALUES (1, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        SEED_SETTINGS.brandName,
        SEED_SETTINGS.timezone,
        SEED_SETTINGS.address,
        SEED_SETTINGS.hours,
        SEED_SETTINGS.phone,
        SEED_SETTINGS.email,
        SEED_SETTINGS.instagramUrl,
        SEED_SETTINGS.telegramUrl,
        SEED_SETTINGS.routeUrl,
        SEED_SETTINGS.isDemoContacts ? 1 : 0,
        SEED_SETTINGS.updatedAt
      );

      const insertPage = db.prepare(`
        INSERT INTO page_content (page_key, content_json, updated_at) VALUES (?, ?, ?)
      `);
      insertPage.run("home", JSON.stringify(SEED_HOME_CONTENT), SEED_SETTINGS.updatedAt);
      insertPage.run("about", JSON.stringify(SEED_ABOUT_CONTENT), SEED_SETTINGS.updatedAt);
      insertPage.run("contacts", JSON.stringify(SEED_CONTACTS_CONTENT), SEED_SETTINGS.updatedAt);

      db.exec("COMMIT");
    } catch (err) {
      db.exec("ROLLBACK");
      throw err;
    }
  }
}

export const sqliteRepo = {
  // === CATEGORIES ===
  listCategories(includeHidden: boolean): CategoryRecord[] {
    const db = getDb();
    const sql = includeHidden
      ? "SELECT * FROM categories ORDER BY display_order ASC, name ASC"
      : "SELECT * FROM categories WHERE is_visible = 1 ORDER BY display_order ASC, name ASC";
    const rows = db.prepare(sql).all() as Array<Record<string, unknown>>;
    return rows.map((r) => ({
      id: String(r.id),
      slug: String(r.slug),
      name: String(r.name),
      description: String(r.description ?? ""),
      imageUrl: String(r.image_url ?? ""),
      displayOrder: Number(r.display_order),
      isVisible: Boolean(r.is_visible),
      createdAt: String(r.created_at),
      updatedAt: String(r.updated_at),
    }));
  },

  createCategory(input: Omit<CategoryRecord, "id" | "createdAt" | "updatedAt">): CategoryRecord {
    const db = getDb();
    const id = `cat-${crypto.randomUUID().slice(0, 8)}`;
    const now = new Date().toISOString();
    db.prepare(`
      INSERT INTO categories (id, slug, name, description, image_url, display_order, is_visible, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(id, input.slug, input.name, input.description, input.imageUrl, input.displayOrder, input.isVisible ? 1 : 0, now, now);
    return { id, ...input, createdAt: now, updatedAt: now };
  },

  updateCategory(id: string, input: Partial<Omit<CategoryRecord, "id" | "createdAt" | "updatedAt">>): CategoryRecord | null {
    const db = getDb();
    const current = this.listCategories(true).find((c) => c.id === id);
    if (!current) return null;
    const now = new Date().toISOString();
    const next = { ...current, ...input, updatedAt: now };
    db.prepare(`
      UPDATE categories SET slug = ?, name = ?, description = ?, image_url = ?, display_order = ?, is_visible = ?, updated_at = ?
      WHERE id = ?
    `).run(next.slug, next.name, next.description, next.imageUrl, next.displayOrder, next.isVisible ? 1 : 0, now, id);
    return next;
  },

  deleteCategory(id: string, reassignToCategoryId?: string): { deleted: boolean; error?: string; count?: number } {
    const db = getDb();
    const countRow = db
      .prepare("SELECT COUNT(*) as cnt FROM products WHERE category_id = ? AND is_archived = 0")
      .get(id) as { cnt: number };

    if (countRow.cnt > 0) {
      if (!reassignToCategoryId || reassignToCategoryId === id) {
        return {
          deleted: false,
          count: countRow.cnt,
          error: `В категории ${countRow.cnt} позиций. Сначала перенесите их в другую категорию.`,
        };
      }
      db.prepare("UPDATE products SET category_id = ?, updated_at = ? WHERE category_id = ?").run(
        reassignToCategoryId,
        new Date().toISOString(),
        id
      );
    }

    // Архивные товары тоже переносим при наличии, чтобы не сработал RESTRICT
    const anyLeft = db
      .prepare("SELECT COUNT(*) as cnt FROM products WHERE category_id = ?")
      .get(id) as { cnt: number };
    if (anyLeft.cnt > 0 && reassignToCategoryId) {
      db.prepare("UPDATE products SET category_id = ? WHERE category_id = ?").run(reassignToCategoryId, id);
    }

    db.prepare("DELETE FROM categories WHERE id = ?").run(id);
    return { deleted: true };
  },

  // === PRODUCTS ===
  listProducts(includeArchivedAndHidden: boolean): ProductRecord[] {
    const db = getDb();
    const prodSql = includeArchivedAndHidden
      ? "SELECT * FROM products ORDER BY display_order ASC, name ASC"
      : `SELECT p.* FROM products p
         INNER JOIN categories c ON c.id = p.category_id
         WHERE p.is_archived = 0 AND c.is_visible = 1
         ORDER BY c.display_order ASC, p.display_order ASC, p.name ASC`;

    const prodRows = db.prepare(prodSql).all() as Array<Record<string, unknown>>;
    const varRows = db
      .prepare("SELECT * FROM product_variants ORDER BY display_order ASC")
      .all() as Array<Record<string, unknown>>;
    const imgRows = db
      .prepare("SELECT * FROM product_images ORDER BY display_order ASC")
      .all() as Array<Record<string, unknown>>;

    const variantsByProd = new Map<string, ProductRecord["variants"]>();
    for (const r of varRows) {
      const pid = String(r.product_id);
      const arr = variantsByProd.get(pid) ?? [];
      arr.push({
        id: String(r.id),
        productId: pid,
        label: String(r.label),
        sizeValue: String(r.size_value),
        priceRub: Number(r.price_rub),
        isDefault: Boolean(r.is_default),
        displayOrder: Number(r.display_order),
      });
      variantsByProd.set(pid, arr);
    }

    const imagesByProd = new Map<string, ProductRecord["galleryImages"]>();
    for (const r of imgRows) {
      const pid = String(r.product_id);
      const arr = imagesByProd.get(pid) ?? [];
      arr.push({
        id: String(r.id),
        productId: pid,
        imageUrl: String(r.image_url),
        altText: String(r.alt_text ?? ""),
        displayOrder: Number(r.display_order),
      });
      imagesByProd.set(pid, arr);
    }

    return prodRows.map((r) => {
      const id = String(r.id);
      return {
        id,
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
        variants: variantsByProd.get(id) ?? [],
        galleryImages: imagesByProd.get(id) ?? [],
      };
    });
  },

  getProductBySlug(slug: string, includeArchived: boolean): ProductRecord | null {
    return (
      this.listProducts(includeArchived).find((p) => p.slug === slug) ?? null
    );
  },

  getProductById(id: string): ProductRecord | null {
    return this.listProducts(true).find((p) => p.id === id) ?? null;
  },

  createProduct(
    input: Omit<ProductRecord, "id" | "createdAt" | "updatedAt" | "galleryImages" | "variants"> & {
      variants: Array<{ label: string; sizeValue: string; priceRub: number; isDefault: boolean; displayOrder: number }>;
    }
  ): ProductRecord {
    const db = getDb();
    const id = `prod-${crypto.randomUUID().slice(0, 8)}`;
    const now = new Date().toISOString();
    const defaultVar = input.variants.find((vr) => vr.isDefault) ?? input.variants[0];

    db.exec("BEGIN IMMEDIATE");
    try {
      db.prepare(`
        INSERT INTO products (
          id, slug, category_id, name, short_description, full_description, ingredients, allergens,
          image_url, image_focus_x, image_focus_y, base_price_rub, default_unit_label,
          is_available, is_archived, is_new, is_hit, is_seasonal, display_order, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        id,
        input.slug,
        input.categoryId,
        input.name,
        input.shortDescription,
        input.fullDescription,
        input.ingredients,
        input.allergens ?? null,
        input.imageUrl,
        input.imageFocusX,
        input.imageFocusY,
        defaultVar ? defaultVar.priceRub : input.basePriceRub,
        defaultVar ? defaultVar.label : input.defaultUnitLabel,
        input.isAvailable ? 1 : 0,
        input.isArchived ? 1 : 0,
        input.isNew ? 1 : 0,
        input.isHit ? 1 : 0,
        input.isSeasonal ? 1 : 0,
        input.displayOrder,
        now,
        now
      );

      const insVar = db.prepare(`
        INSERT INTO product_variants (id, product_id, label, size_value, price_rub, is_default, display_order)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `);
      input.variants.forEach((vr, idx) => {
        insVar.run(
          `${id}-v${idx + 1}`,
          id,
          vr.label,
          vr.sizeValue,
          vr.priceRub,
          vr.isDefault || (!input.variants.some((x) => x.isDefault) && idx === 0) ? 1 : 0,
          vr.displayOrder ?? idx + 1
        );
      });
      db.exec("COMMIT");
    } catch (err) {
      db.exec("ROLLBACK");
      throw err;
    }

    return this.getProductById(id)!;
  },

  updateProduct(
    id: string,
    input: Partial<
      Omit<ProductRecord, "id" | "createdAt" | "updatedAt" | "galleryImages" | "variants">
    > & {
      variants?: Array<{ label: string; sizeValue: string; priceRub: number; isDefault: boolean; displayOrder: number }>;
    }
  ): ProductRecord | null {
    const db = getDb();
    const current = this.getProductById(id);
    if (!current) return null;

    const now = new Date().toISOString();
    const mergedVariants = input.variants ?? current.variants;
    const defaultVar = mergedVariants.find((vr) => vr.isDefault) ?? mergedVariants[0];

    const next = {
      ...current,
      ...input,
      basePriceRub: defaultVar ? defaultVar.priceRub : (input.basePriceRub ?? current.basePriceRub),
      defaultUnitLabel: defaultVar ? defaultVar.label : (input.defaultUnitLabel ?? current.defaultUnitLabel),
      updatedAt: now,
    };

    db.exec("BEGIN IMMEDIATE");
    try {
      db.prepare(`
        UPDATE products SET
          slug = ?, category_id = ?, name = ?, short_description = ?, full_description = ?, ingredients = ?,
          allergens = ?, image_url = ?, image_focus_x = ?, image_focus_y = ?, base_price_rub = ?,
          default_unit_label = ?, is_available = ?, is_archived = ?, is_new = ?, is_hit = ?,
          is_seasonal = ?, display_order = ?, updated_at = ?
        WHERE id = ?
      `).run(
        next.slug,
        next.categoryId,
        next.name,
        next.shortDescription,
        next.fullDescription,
        next.ingredients,
        next.allergens ?? null,
        next.imageUrl,
        next.imageFocusX,
        next.imageFocusY,
        next.basePriceRub,
        next.defaultUnitLabel,
        next.isAvailable ? 1 : 0,
        next.isArchived ? 1 : 0,
        next.isNew ? 1 : 0,
        next.isHit ? 1 : 0,
        next.isSeasonal ? 1 : 0,
        next.displayOrder,
        now,
        id
      );

      if (input.variants) {
        db.prepare("DELETE FROM product_variants WHERE product_id = ?").run(id);
        const insVar = db.prepare(`
          INSERT INTO product_variants (id, product_id, label, size_value, price_rub, is_default, display_order)
          VALUES (?, ?, ?, ?, ?, ?, ?)
        `);
        input.variants.forEach((vr, idx) => {
          insVar.run(
            `${id}-v${idx + 1}-${crypto.randomUUID().slice(0, 4)}`,
            id,
            vr.label,
            vr.sizeValue,
            vr.priceRub,
            vr.isDefault || (!input.variants!.some((x) => x.isDefault) && idx === 0) ? 1 : 0,
            vr.displayOrder ?? idx + 1
          );
        });
      }

      db.exec("COMMIT");
    } catch (err) {
      db.exec("ROLLBACK");
      throw err;
    }

    return this.getProductById(id);
  },

  deleteProduct(id: string, archiveOnly = true): boolean {
    const db = getDb();
    if (archiveOnly) {
      const res = db
        .prepare("UPDATE products SET is_archived = 1, updated_at = ? WHERE id = ?")
        .run(new Date().toISOString(), id);
      return Number(res.changes) > 0;
    }
    const res = db.prepare("DELETE FROM products WHERE id = ?").run(id);
    return Number(res.changes) > 0;
  },

  // === PROMOTIONS ===
  listPromotions(): PromotionRecord[] {
    const db = getDb();
    const promoRows = db
      .prepare("SELECT * FROM promotions ORDER BY priority ASC, display_order ASC")
      .all() as Array<Record<string, unknown>>;
    const linkRows = db
      .prepare("SELECT * FROM promotion_products")
      .all() as Array<Record<string, unknown>>;

    const linksByPromo = new Map<string, PromotionRecord["products"]>();
    for (const r of linkRows) {
      const pid = String(r.promotion_id);
      const arr = linksByPromo.get(pid) ?? [];
      arr.push({
        promotionId: pid,
        productId: String(r.product_id),
        specialPriceRub: r.special_price_rub === null ? null : Number(r.special_price_rub),
      });
      linksByPromo.set(pid, arr);
    }

    return promoRows.map((r) => {
      const id = String(r.id);
      return {
        id,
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
        products: linksByPromo.get(id) ?? [],
      };
    });
  },

  createPromotion(
    input: Omit<PromotionRecord, "id" | "createdAt" | "updatedAt" | "products"> & {
      products: Array<{ productId: string; specialPriceRub?: number | null }>;
    }
  ): PromotionRecord {
    const db = getDb();
    const id = `promo-${crypto.randomUUID().slice(0, 8)}`;
    const now = new Date().toISOString();

    db.exec("BEGIN IMMEDIATE");
    try {
      db.prepare(`
        INSERT INTO promotions (
          id, slug, title, subtitle, description, cover_image_url, accent_tone,
          starts_at, ends_at, status, discount_type, discount_value, priority, display_order,
          show_on_home, show_in_menu, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        id,
        input.slug,
        input.title,
        input.subtitle,
        input.description,
        input.coverImageUrl,
        input.accentTone,
        input.startsAt,
        input.endsAt,
        input.status,
        input.discountType,
        input.discountValue,
        input.priority,
        input.displayOrder,
        input.showOnHome ? 1 : 0,
        input.showInMenu ? 1 : 0,
        now,
        now
      );

      const insLink = db.prepare(`
        INSERT INTO promotion_products (promotion_id, product_id, special_price_rub) VALUES (?, ?, ?)
      `);
      for (const link of input.products) {
        insLink.run(id, link.productId, link.specialPriceRub ?? null);
      }
      db.exec("COMMIT");
    } catch (err) {
      db.exec("ROLLBACK");
      throw err;
    }

    return this.listPromotions().find((p) => p.id === id)!;
  },

  updatePromotion(
    id: string,
    input: Partial<Omit<PromotionRecord, "id" | "createdAt" | "updatedAt" | "products">> & {
      products?: Array<{ productId: string; specialPriceRub?: number | null }>;
    }
  ): PromotionRecord | null {
    const db = getDb();
    const current = this.listPromotions().find((p) => p.id === id);
    if (!current) return null;
    const now = new Date().toISOString();
    const next = { ...current, ...input, updatedAt: now };

    db.exec("BEGIN IMMEDIATE");
    try {
      db.prepare(`
        UPDATE promotions SET
          slug = ?, title = ?, subtitle = ?, description = ?, cover_image_url = ?, accent_tone = ?,
          starts_at = ?, ends_at = ?, status = ?, discount_type = ?, discount_value = ?, priority = ?,
          display_order = ?, show_on_home = ?, show_in_menu = ?, updated_at = ?
        WHERE id = ?
      `).run(
        next.slug,
        next.title,
        next.subtitle,
        next.description,
        next.coverImageUrl,
        next.accentTone,
        next.startsAt,
        next.endsAt,
        next.status,
        next.discountType,
        next.discountValue,
        next.priority,
        next.displayOrder,
        next.showOnHome ? 1 : 0,
        next.showInMenu ? 1 : 0,
        now,
        id
      );

      if (input.products) {
        db.prepare("DELETE FROM promotion_products WHERE promotion_id = ?").run(id);
        const insLink = db.prepare(`
          INSERT INTO promotion_products (promotion_id, product_id, special_price_rub) VALUES (?, ?, ?)
        `);
        for (const link of input.products) {
          insLink.run(id, link.productId, link.specialPriceRub ?? null);
        }
      }
      db.exec("COMMIT");
    } catch (err) {
      db.exec("ROLLBACK");
      throw err;
    }

    return this.listPromotions().find((p) => p.id === id) ?? null;
  },

  deletePromotion(id: string): boolean {
    const db = getDb();
    const res = db.prepare("DELETE FROM promotions WHERE id = ?").run(id);
    return Number(res.changes) > 0;
  },

  // === MEDIA ASSETS ===
  listMediaAssets(): MediaAssetRecord[] {
    const db = getDb();
    const rows = db
      .prepare("SELECT * FROM media_assets ORDER BY created_at DESC, id ASC")
      .all() as Array<Record<string, unknown>>;
    return rows.map((r) => ({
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
    }));
  },

  createMediaAsset(input: Omit<MediaAssetRecord, "id" | "createdAt" | "updatedAt">): MediaAssetRecord {
    const db = getDb();
    const id = `media-${crypto.randomUUID().slice(0, 8)}`;
    const now = new Date().toISOString();
    db.prepare(`
      INSERT INTO media_assets (id, storage_key, url, thumb_url, alt_text, mime_type, size_bytes, width, height, focus_x, focus_y, source_kind, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      id,
      input.storageKey,
      input.url,
      input.thumbUrl,
      input.altText,
      input.mimeType,
      input.sizeBytes,
      input.width,
      input.height,
      input.focusX,
      input.focusY,
      input.sourceKind,
      now,
      now
    );
    return { id, ...input, createdAt: now, updatedAt: now };
  },

  updateMediaFocus(id: string, focusX: number, focusY: number, altText?: string): MediaAssetRecord | null {
    const db = getDb();
    const current = this.listMediaAssets().find((m) => m.id === id);
    if (!current) return null;
    const now = new Date().toISOString();
    const nextAlt = altText ?? current.altText;
    db.prepare("UPDATE media_assets SET focus_x = ?, focus_y = ?, alt_text = ?, updated_at = ? WHERE id = ?").run(
      focusX,
      focusY,
      nextAlt,
      now,
      id
    );
    return { ...current, focusX, focusY, altText: nextAlt, updatedAt: now };
  },

  findMediaUsageCount(url: string): number {
    const db = getDb();
    const pCnt = (
      db.prepare("SELECT COUNT(*) as cnt FROM products WHERE image_url = ? AND is_archived = 0").get(url) as { cnt: number }
    ).cnt;
    const cCnt = (
      db.prepare("SELECT COUNT(*) as cnt FROM categories WHERE image_url = ?").get(url) as { cnt: number }
    ).cnt;
    const prCnt = (
      db.prepare("SELECT COUNT(*) as cnt FROM promotions WHERE cover_image_url = ? AND status != 'archived'").get(url) as { cnt: number }
    ).cnt;
    return pCnt + cCnt + prCnt;
  },

  deleteMediaAsset(id: string): { deleted: boolean; storageKey?: string; url?: string; error?: string } {
    const db = getDb();
    const asset = this.listMediaAssets().find((m) => m.id === id);
    if (!asset) return { deleted: false, error: "Изображение не найдено." };
    const usage = this.findMediaUsageCount(asset.url);
    if (usage > 0) {
      return {
        deleted: false,
        error: `Изображение сейчас используется (${usage} связей в меню/категориях/акциях). Сначала замените фото там.`,
      };
    }
    db.prepare("DELETE FROM media_assets WHERE id = ?").run(id);
    return { deleted: true, storageKey: asset.storageKey, url: asset.url };
  },

  // === SITE SETTINGS & PAGE CONTENT ===
  getSettings(): SiteSettingsRecord {
    const db = getDb();
    const r = db.prepare("SELECT * FROM site_settings WHERE id = 1").get() as Record<string, unknown>;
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

  updateSettings(input: Omit<SiteSettingsRecord, "updatedAt">): SiteSettingsRecord {
    const db = getDb();
    const now = new Date().toISOString();
    db.prepare(`
      UPDATE site_settings SET
        brand_name = ?, timezone = ?, address = ?, hours = ?, phone = ?, email = ?,
        instagram_url = ?, telegram_url = ?, route_url = ?, is_demo_contacts = ?, updated_at = ?
      WHERE id = 1
    `).run(
      input.brandName,
      input.timezone,
      input.address,
      input.hours,
      input.phone,
      input.email,
      input.instagramUrl,
      input.telegramUrl,
      input.routeUrl,
      input.isDemoContacts ? 1 : 0,
      now
    );
    return { ...input, updatedAt: now };
  },

  getPageContent<K extends keyof PageContentMap>(pageKey: K): PageContentMap[K] {
    const db = getDb();
    const r = db
      .prepare("SELECT content_json FROM page_content WHERE page_key = ?")
      .get(pageKey) as { content_json: string };
    return JSON.parse(r.content_json) as PageContentMap[K];
  },

  updatePageContent<K extends keyof PageContentMap>(pageKey: K, content: PageContentMap[K]): PageContentMap[K] {
    const db = getDb();
    const now = new Date().toISOString();
    db.prepare("UPDATE page_content SET content_json = ?, updated_at = ? WHERE page_key = ?").run(
      JSON.stringify(content),
      now,
      pageKey
    );
    return content;
  },

  // === ADMIN USERS & AUDIT LOGS ===
  findAdminByEmail(email: string): AdminUserRecord | null {
    const db = getDb();
    const r = db
      .prepare("SELECT * FROM admin_users WHERE LOWER(email) = LOWER(?)")
      .get(email.trim()) as Record<string, unknown> | undefined;
    if (!r) return null;
    return {
      id: String(r.id),
      email: String(r.email),
      passwordHash: String(r.password_hash),
      role: String(r.role) as "owner" | "admin",
      isActive: Boolean(r.is_active),
      createdAt: String(r.created_at),
      updatedAt: String(r.updated_at),
    };
  },

  updateAdminPassword(email: string, passwordHash: string): boolean {
    const db = getDb();
    const res = db
      .prepare("UPDATE admin_users SET password_hash = ?, updated_at = ? WHERE LOWER(email) = LOWER(?)")
      .run(passwordHash, new Date().toISOString(), email.trim());
    return Number(res.changes) > 0;
  },

  countAdmins(): number {
    const db = getDb();
    const r = db.prepare("SELECT COUNT(*) as cnt FROM admin_users WHERE is_active = 1").get() as { cnt: number };
    return r.cnt;
  },

  logAdminAction(actorEmail: string, action: string, entityType: string, entityId: string, details: Record<string, unknown> = {}) {
    const db = getDb();
    db.prepare(`
      INSERT INTO admin_audit_logs (id, actor_email, action, entity_type, entity_id, details_json, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(
      `log-${crypto.randomUUID().slice(0, 8)}`,
      actorEmail,
      action,
      entityType,
      entityId,
      JSON.stringify(details),
      new Date().toISOString()
    );
  },

  listAuditLogs(limit = 20): AdminAuditLogRecord[] {
    const db = getDb();
    const rows = db
      .prepare("SELECT * FROM admin_audit_logs ORDER BY created_at DESC LIMIT ?")
      .all(limit) as Array<Record<string, unknown>>;
    return rows.map((r) => ({
      id: String(r.id),
      actorEmail: String(r.actor_email),
      action: String(r.action),
      entityType: String(r.entity_type),
      entityId: String(r.entity_id),
      details: JSON.parse(String(r.details_json || "{}")) as Record<string, unknown>,
      createdAt: String(r.created_at),
    }));
  },
};
