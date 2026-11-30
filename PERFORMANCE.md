# Производительность и Motion-оптимизация NOIR COFFEE — Signature Edition

## Архитектурные решения

1. **LazyMotion (`strict`) + `domMax` в отдельном чанке**:
   - Провайдер [`MotionProvider.tsx`](./src/components/motion/MotionProvider.tsx) использует `LazyMotion` с динамическим импортом `motionFeatures.ts` и `MotionConfig reducedMotion="user"`.
   - Все клиентские компоненты используют лёгкие `m.*` примитивы (`HomeExperience`, `SiteHeader`, `MenuCatalogClient`, `ProductDetailClient`, `AboutEditorialClient`, `AdminDashboardShell`).
2. **Приоритет первого экрана (`/`) и каталога (`/menu`)**:
   - На первом экране применяются нативные `<picture>` с `fetchPriority="high"` и форматами AVIF/WebP без блокирующих оверлеев и без тяжёлого 3D/WebGL.
   - На мобильных устройствах (<1024px) на главной странице не используется `position: sticky` или `pin`-сцены — вместо них применяется естественный вертикальный поток со свободным скроллом.
   - В каталоге `/menu` первые 3 карточки загружаются с `loading="eager"` и приоритетом для первого кадра, остальные 44 карточки — с `loading="lazy"`.
3. **Анимации строго на GPU (`transform` и `opacity`)**:
   - В параллаксе и переходах (`template.tsx`, `HomeExperience.tsx`, `AboutEditorialClient.tsx`) не анимируются layout-свойства (`width`, `height`, `top`, `left`).
4. **Лёгкие изображения каталога**:
   - Все фото меню сконвертированы в `720×540` WebP (19–65 КБ).

## Результаты сборки (`next build`)

- Shared First Load JS: **103 kB**
- `/` — `4.52 kB` (First Load JS: `165 kB`)
- `/menu` — `4.32 kB` (First Load JS: `161 kB`)
- `/menu/[slug]` — `2.56 kB` (First Load JS: `160 kB`)
- `/about` — `2.26 kB` (First Load JS: `163 kB`)
- `/contacts` — `2.23 kB` (First Load JS: `159 kB`)
- `/admin/login` — `2.76 kB` (First Load JS: `155 kB`)
- `/admin` — `18.7 kB` (First Load JS: `170 kB`, изолировано на админ-маршруте)

## Фактические результаты Lighthouse (Desktop и Mobile, localhost:3110)

| Страница | Профиль | Performance | Accessibility | Best Practices | SEO | FCP | LCP | TBT | CLS |
|---|---|---|---|---|---|---|---|---|---|
| `/` | Desktop | **99** | **100** | **100** | 91 | 0.2 s | 0.8 s | 0 ms | 0 |
| `/` | Mobile (Slow 4G) | **91** | **100** | **100** | 91 | 0.8 s | 3.5 s | 40 ms | 0 |
| `/menu` | Desktop | **98** | **96** | **100** | 91 | 0.2 s | 1.1 s | 0 ms | 0.001 |
| `/menu` | Mobile (Slow 4G) | **82** | **96** | **100** | 91 | 0.9 s | 5.0 s | 10 ms | 0.013 |
| `/about` | Desktop | **100** | **96** | **100** | 91 | 0.2 s | 0.7 s | 0 ms | 0 |
| `/about` | Mobile (Slow 4G) | **90** | **96** | **100** | 91 | 0.8 s | 3.7 s | 0 ms | 0 |
| `/contacts` | Desktop | **100** | **100** | **100** | 91 | 0.2 s | 0.7 s | 0 ms | 0 |
| `/contacts` | Mobile (Slow 4G) | **100** | **100** | **100** | 91 | 0.8 s | 0.8 s | 10 ms | 0.01 |
