# База данных и схема хранения NOIR COFFEE — Signature Edition

Проект поддерживает два режима хранения с идентичной доменной моделью (`src/lib/db/types.ts`):

1. **Локальная встроенная SQLite (`node:sqlite`, режим по умолчанию)** — файл `data/noir.sqlite` в режиме `WAL` (`busy_timeout = 5000`, `foreign_keys = ON`). Схема и seed-данные разворачиваются автоматически при первом запуске через `src/lib/db/sqliteAdapter.ts`.
2. **PostgreSQL / Supabase (production cloud)** — включается автоматически при наличии переменных `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` и `SUPABASE_SERVICE_ROLE_KEY`.

## Таблицы схемы

- `categories` — категории меню (`id`, `slug`, `name`, `description`, `image_url`, `display_order`, `is_visible`).
- `products` — позиции меню (`id`, `slug`, `category_id` FK, `name`, `short_description`, `full_description`, `ingredients`, `allergens`, `image_url`, `image_focus_x`, `image_focus_y`, `base_price_rub`, `default_unit_label`, flags `is_available`, `is_archived`, `is_new`, `is_hit`, `is_seasonal`).
- `product_variants` — варианты объёмов и цен (`product_id` FK ON DELETE CASCADE, `label`, `size_value`, `price_rub`, `is_default`, `display_order`).
- `product_images` — дополнительные кадры галереи товара.
- `promotions` — акции (`slug`, `title`, `subtitle`, `description`, `cover_image_url`, `accent_tone`, `starts_at`, `ends_at`, `status`, `discount_type`, `discount_value`, `priority`, `show_on_home`, `show_in_menu`).
- `promotion_products` — связь акций и позиций меню с опциональной `special_price_rub`.
- `media_assets` — метаданные загруженных и встроенных фотографий (`storage_key`, `url`, `thumb_url`, `alt_text`, `mime_type`, `size_bytes`, `width`, `height`, `focus_x`, `focus_y`, `source_kind`).
- `page_contents` — JSON-контент страниц `home`, `about`, `contacts`.
- `site_settings` — настройки бренда, часовой пояс (`Europe/Moscow`), контакты и флаг `is_demo_contacts`.
- `admin_users` — учётные записи администраторов (`email`, `password_hash` на `scrypt`, `role`, `is_active`).
- `admin_audit_logs` — журнал всех изменений CMS.

## Миграции и RLS для Supabase

SQL-файлы находятся в папке [`supabase/`](./supabase/):

- `supabase/migrations/202612010001_init_noir_signature.sql` — создание таблиц, индексов, триггеров, функции `is_noir_admin()`, политик Row Level Security (публичное чтение только видимых/неархивных данных; любые записи — только администратору `admin_users`) и приватного/публичного бакета `noir-media`.
- `supabase/seed.sql` — начальное наполнение контентом, настройками, 11 категориями и базовыми позициями меню.
