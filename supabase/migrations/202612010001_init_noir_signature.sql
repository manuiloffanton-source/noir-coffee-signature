-- =============================================================================
-- NOIR COFFEE — SIGNATURE EDITION
-- Миграция 0001: Нормализованная схема PostgreSQL, индексы, триггеры,
-- административные роли и строгие политики Row Level Security (RLS).
-- =============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 1. Роли администраторов (отдельно от редактируемых пользователем user_metadata!)
CREATE TABLE IF NOT EXISTS public.admin_users (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL UNIQUE,
  role TEXT NOT NULL CHECK (role IN ('owner', 'admin')),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Функция проверки административной роли для RLS (SECURITY DEFINER)
CREATE OR REPLACE FUNCTION public.is_noir_admin()
RETURNS BOOLEAN
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.admin_users
    WHERE user_id = auth.uid()
      AND is_active = TRUE
      AND role IN ('owner', 'admin')
  );
$$;

-- 2. Реестр медиаресурсов (файлы лежат в Object Storage / Supabase Storage, не Base64)
CREATE TABLE IF NOT EXISTS public.media_assets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  storage_key TEXT NOT NULL UNIQUE,
  url TEXT NOT NULL,
  thumb_url TEXT NOT NULL,
  alt_text TEXT NOT NULL DEFAULT '',
  mime_type TEXT NOT NULL,
  size_bytes INTEGER NOT NULL CHECK (size_bytes > 0),
  width INTEGER NOT NULL CHECK (width > 0),
  height INTEGER NOT NULL CHECK (height > 0),
  focus_x NUMERIC(5,2) NOT NULL DEFAULT 50 CHECK (focus_x BETWEEN 0 AND 100),
  focus_y NUMERIC(5,2) NOT NULL DEFAULT 50 CHECK (focus_y BETWEEN 0 AND 100),
  source_kind TEXT NOT NULL DEFAULT 'upload' CHECK (source_kind IN ('seed', 'upload')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Категории каталога
CREATE TABLE IF NOT EXISTS public.categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  image_url TEXT NOT NULL DEFAULT '',
  display_order INTEGER NOT NULL DEFAULT 0,
  is_visible BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_categories_visible_order
  ON public.categories (is_visible, display_order);

-- 4. Продукты меню (цены хранятся в целых рублях / минимальных единицах, без float)
CREATE TABLE IF NOT EXISTS public.products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL UNIQUE,
  category_id UUID NOT NULL REFERENCES public.categories(id) ON DELETE RESTRICT,
  name TEXT NOT NULL,
  short_description TEXT NOT NULL,
  full_description TEXT NOT NULL,
  ingredients TEXT NOT NULL,
  allergens TEXT, -- NULL или реальный список известных аллергенов (без фиктивных заявлений)
  image_url TEXT NOT NULL,
  image_focus_x NUMERIC(5,2) NOT NULL DEFAULT 50 CHECK (image_focus_x BETWEEN 0 AND 100),
  image_focus_y NUMERIC(5,2) NOT NULL DEFAULT 50 CHECK (image_focus_y BETWEEN 0 AND 100),
  base_price_rub INTEGER NOT NULL CHECK (base_price_rub >= 0),
  default_unit_label TEXT NOT NULL DEFAULT '220 мл',
  is_available BOOLEAN NOT NULL DEFAULT TRUE,
  is_archived BOOLEAN NOT NULL DEFAULT FALSE,
  is_new BOOLEAN NOT NULL DEFAULT FALSE,
  is_hit BOOLEAN NOT NULL DEFAULT FALSE,
  is_seasonal BOOLEAN NOT NULL DEFAULT FALSE,
  display_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_products_category_order
  ON public.products (category_id, is_archived, display_order);
CREATE INDEX IF NOT EXISTS idx_products_slug
  ON public.products (slug);

-- 5. Варианты объёма / веса продукта
CREATE TABLE IF NOT EXISTS public.product_variants (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  label TEXT NOT NULL,
  size_value TEXT NOT NULL,
  price_rub INTEGER NOT NULL CHECK (price_rub >= 0),
  is_default BOOLEAN NOT NULL DEFAULT FALSE,
  display_order INTEGER NOT NULL DEFAULT 0
);

CREATE INDEX IF NOT EXISTS idx_product_variants_product
  ON public.product_variants (product_id, display_order);

-- 6. Дополнительные фотографии продукта
CREATE TABLE IF NOT EXISTS public.product_images (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  image_url TEXT NOT NULL,
  alt_text TEXT NOT NULL DEFAULT '',
  display_order INTEGER NOT NULL DEFAULT 0
);

-- 7. Управляемые сезонные предложения и акции
CREATE TABLE IF NOT EXISTS public.promotions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  subtitle TEXT NOT NULL DEFAULT '',
  description TEXT NOT NULL DEFAULT '',
  cover_image_url TEXT NOT NULL DEFAULT '',
  accent_tone TEXT NOT NULL DEFAULT 'espresso' CHECK (accent_tone IN ('espresso', 'mocha', 'sand', 'noir')),
  starts_at TIMESTAMPTZ NOT NULL,
  ends_at TIMESTAMPTZ NOT NULL,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'scheduled', 'active', 'paused', 'ended', 'archived')),
  discount_type TEXT NOT NULL CHECK (discount_type IN ('percent', 'fixed_amount', 'special_price')),
  discount_value INTEGER NOT NULL CHECK (discount_value >= 0),
  priority INTEGER NOT NULL DEFAULT 10,
  display_order INTEGER NOT NULL DEFAULT 0,
  show_on_home BOOLEAN NOT NULL DEFAULT FALSE,
  show_in_menu BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT chk_promotions_dates CHECK (ends_at > starts_at)
);

-- 8. Связь продуктов с акциями
CREATE TABLE IF NOT EXISTS public.promotion_products (
  promotion_id UUID NOT NULL REFERENCES public.promotions(id) ON DELETE CASCADE,
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  special_price_rub INTEGER CHECK (special_price_rub IS NULL OR special_price_rub >= 0),
  PRIMARY KEY (promotion_id, product_id)
);

-- 9. Настройки заведения (singleton id = 1)
CREATE TABLE IF NOT EXISTS public.site_settings (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  brand_name TEXT NOT NULL DEFAULT 'noir.',
  timezone TEXT NOT NULL DEFAULT 'Europe/Moscow',
  address TEXT NOT NULL,
  hours TEXT NOT NULL,
  phone TEXT NOT NULL,
  email TEXT NOT NULL,
  instagram_url TEXT NOT NULL DEFAULT '',
  telegram_url TEXT NOT NULL DEFAULT '',
  route_url TEXT NOT NULL DEFAULT '',
  is_demo_contacts BOOLEAN NOT NULL DEFAULT TRUE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 10. Управляемое содержимое страниц (home, about, contacts)
CREATE TABLE IF NOT EXISTS public.page_content (
  page_key TEXT PRIMARY KEY CHECK (page_key IN ('home', 'about', 'contacts')),
  content JSONB NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 11. Журнал административных изменений
CREATE TABLE IF NOT EXISTS public.admin_audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_email TEXT NOT NULL,
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id TEXT NOT NULL,
  details JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Авто-обновление updated_at
CREATE OR REPLACE FUNCTION public.touch_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_categories_updated ON public.categories;
CREATE TRIGGER trg_categories_updated BEFORE UPDATE ON public.categories FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();
DROP TRIGGER IF EXISTS trg_products_updated ON public.products;
CREATE TRIGGER trg_products_updated BEFORE UPDATE ON public.products FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();
DROP TRIGGER IF EXISTS trg_promotions_updated ON public.promotions;
CREATE TRIGGER trg_promotions_updated BEFORE UPDATE ON public.promotions FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();
DROP TRIGGER IF EXISTS trg_media_updated ON public.media_assets;
CREATE TRIGGER trg_media_updated BEFORE UPDATE ON public.media_assets FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();
DROP TRIGGER IF EXISTS trg_settings_updated ON public.site_settings;
CREATE TRIGGER trg_settings_updated BEFORE UPDATE ON public.site_settings FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();
DROP TRIGGER IF EXISTS trg_page_content_updated ON public.page_content;
CREATE TRIGGER trg_page_content_updated BEFORE UPDATE ON public.page_content FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

-- =============================================================================
-- ROW LEVEL SECURITY (RLS)
-- =============================================================================
ALTER TABLE public.admin_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.media_assets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_variants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_images ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.promotions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.promotion_products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.site_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.page_content ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_audit_logs ENABLE ROW LEVEL SECURITY;

-- Публичное чтение ТОЛЬКО опубликованных данных
CREATE POLICY "public_read_visible_categories"
  ON public.categories FOR SELECT
  USING (is_visible = TRUE OR public.is_noir_admin());

CREATE POLICY "public_read_active_products"
  ON public.products FOR SELECT
  USING (
    (is_archived = FALSE AND EXISTS (SELECT 1 FROM public.categories c WHERE c.id = category_id AND c.is_visible = TRUE))
    OR public.is_noir_admin()
  );

CREATE POLICY "public_read_variants_of_visible_products"
  ON public.product_variants FOR SELECT
  USING (
    EXISTS (SELECT 1 FROM public.products p WHERE p.id = product_id AND p.is_archived = FALSE)
    OR public.is_noir_admin()
  );

CREATE POLICY "public_read_images_of_visible_products"
  ON public.product_images FOR SELECT
  USING (
    EXISTS (SELECT 1 FROM public.products p WHERE p.id = product_id AND p.is_archived = FALSE)
    OR public.is_noir_admin()
  );

CREATE POLICY "public_read_published_promotions"
  ON public.promotions FOR SELECT
  USING (
    (status IN ('active', 'scheduled') AND NOW() BETWEEN starts_at AND ends_at)
    OR public.is_noir_admin()
  );

CREATE POLICY "public_read_promotion_products"
  ON public.promotion_products FOR SELECT
  USING (
    EXISTS (SELECT 1 FROM public.promotions pr WHERE pr.id = promotion_id AND pr.status IN ('active', 'scheduled') AND NOW() BETWEEN pr.starts_at AND pr.ends_at)
    OR public.is_noir_admin()
  );

CREATE POLICY "public_read_site_settings"
  ON public.site_settings FOR SELECT USING (TRUE);

CREATE POLICY "public_read_page_content"
  ON public.page_content FOR SELECT USING (TRUE);

CREATE POLICY "public_read_media_assets"
  ON public.media_assets FOR SELECT USING (TRUE);

-- Административные таблицы (черновики, аудит, admin_users) скрыты от публики
CREATE POLICY "admin_only_read_audit" ON public.admin_audit_logs FOR SELECT USING (public.is_noir_admin());
CREATE POLICY "admin_only_read_admin_users" ON public.admin_users FOR SELECT USING (public.is_noir_admin());

-- Запись / изменение / удаление — строго подтверждённые администраторы
CREATE POLICY "admin_write_categories" ON public.categories FOR ALL USING (public.is_noir_admin()) WITH CHECK (public.is_noir_admin());
CREATE POLICY "admin_write_products" ON public.products FOR ALL USING (public.is_noir_admin()) WITH CHECK (public.is_noir_admin());
CREATE POLICY "admin_write_variants" ON public.product_variants FOR ALL USING (public.is_noir_admin()) WITH CHECK (public.is_noir_admin());
CREATE POLICY "admin_write_product_images" ON public.product_images FOR ALL USING (public.is_noir_admin()) WITH CHECK (public.is_noir_admin());
CREATE POLICY "admin_write_promotions" ON public.promotions FOR ALL USING (public.is_noir_admin()) WITH CHECK (public.is_noir_admin());
CREATE POLICY "admin_write_promotion_products" ON public.promotion_products FOR ALL USING (public.is_noir_admin()) WITH CHECK (public.is_noir_admin());
CREATE POLICY "admin_write_site_settings" ON public.site_settings FOR ALL USING (public.is_noir_admin()) WITH CHECK (public.is_noir_admin());
CREATE POLICY "admin_write_page_content" ON public.page_content FOR ALL USING (public.is_noir_admin()) WITH CHECK (public.is_noir_admin());
CREATE POLICY "admin_write_media_assets" ON public.media_assets FOR ALL USING (public.is_noir_admin()) WITH CHECK (public.is_noir_admin());
CREATE POLICY "admin_write_audit_logs" ON public.admin_audit_logs FOR INSERT WITH CHECK (public.is_noir_admin());

-- Storage Bucket для загружаемых фотографий меню и интерьера
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('noir-media', 'noir-media', TRUE, 8388608, ARRAY['image/webp', 'image/avif', 'image/jpeg', 'image/png'])
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "public_read_noir_media" ON storage.objects;
CREATE POLICY "public_read_noir_media"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'noir-media');

DROP POLICY IF EXISTS "admin_manage_noir_media" ON storage.objects;
CREATE POLICY "admin_manage_noir_media"
  ON storage.objects FOR ALL
  USING (bucket_id = 'noir-media' AND public.is_noir_admin())
  WITH CHECK (bucket_id = 'noir-media' AND public.is_noir_admin());
