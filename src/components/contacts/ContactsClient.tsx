"use client";

import {
  ArrowUpRight,
  Car,
  Check,
  Clock,
  Coffee,
  Copy,
  Footprints,
  Mail,
  MapPin,
  Phone,
} from "lucide-react";
import { AnimatePresence, m, useReducedMotion } from "motion/react";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { MagneticButton } from "@/components/home/MagneticButton";
import {
  ArchitecturalRule,
  RevealMaskTitle,
  SectionScrollTransition,
  SmoothBlockReveal,
  WipeImageStage,
  type WipeImageData,
} from "@/components/home/StudioTransitions";
import { withBasePath } from "@/lib/assets";
import type { ContactsPageContent, SiteSettingsRecord } from "@/lib/db/types";
import {
  getStaticPublicContacts,
  IS_STATIC_EXPORT,
  STATIC_CMS_EVENT,
} from "@/lib/staticCmsStore";

interface ContactsClientProps {
  content: ContactsPageContent;
  settings: SiteSettingsRecord;
}

const SMOOTH_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

interface VisitTipMode {
  id: "walk" | "car" | "work";
  label: string;
  headline: string;
  description: string;
  highlights: string[];
}

const VISIT_MODES: VisitTipMode[] = [
  {
    id: "walk",
    label: "Пешком",
    headline: "Спокойный маршрут по тихим переулкам",
    description:
      "Вход расположен с лицевой стороны здания — ориентируйтесь на минималистичную вывеску noir. и тёплый свет витринных окон.",
    highlights: [
      "Удобный вход без ступеней с улицы",
      "Велопарковка рядом со входом в тёплый сезон",
      "Свежая выпечка и фильтр-кофе готовы уже к 08:00",
    ],
  },
  {
    id: "car",
    label: "На авто",
    headline: "Удобно заехать за кофе с собой или на завтрак",
    description:
      "Постройте маршрут в навигаторе одним нажатием — мы приготовим напиток к вашей паузе или предложим уютный столик в основном зале.",
    highlights: [
      "Городская парковка вдоль соседних улиц",
      "Быстрая подача эспрессо и фильтр-кофе с собой",
      "Плотные термостаканы с сохранением аромата",
    ],
  },
  {
    id: "work",
    label: "Встречи и фокус",
    headline: "Воздух, тишина и ровный свет для работы",
    description:
      "Днём зал идеален для неспешных встреч и работы с ноутбуком: мягкая акустика 62 дБ, розетки вдоль длинной скамьи и стабильный Wi-Fi.",
    highlights: [
      "Высокоскоростной Wi-Fi для гостей кофейни",
      "Комфортная посадка у окна и в лаунж-зоне",
      "Спокойная вечерняя подсветка 2700K после 17:00",
    ],
  },
];

function computeVenueOpenStatus(
  timezone: string,
  hoursStr: string,
): {
  isOpen: boolean;
  label: string;
} {
  try {
    const match = hoursStr.match(
      /(\d{1,2}):(\d{2})\s*[–—-]\s*(\d{1,2}):(\d{2})/,
    );
    const openMins = match ? Number(match[1]) * 60 + Number(match[2]) : 8 * 60;
    const closeMins = match
      ? Number(match[3]) * 60 + Number(match[4])
      : 22 * 60;

    const parts = new Intl.DateTimeFormat("en-GB", {
      timeZone: timezone || "Europe/Moscow",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    }).formatToParts(new Date());
    const hh = Number(parts.find((p) => p.type === "hour")?.value ?? 12);
    const mm = Number(parts.find((p) => p.type === "minute")?.value ?? 0);
    const nowMins = hh * 60 + mm;

    const open = nowMins >= openMins && nowMins < closeMins;
    if (open) {
      const closeLabel = match ? `${match[3]}:${match[4]}` : "22:00";
      return { isOpen: true, label: `Открыто сейчас · до ${closeLabel}` };
    }
    const openLabel = match ? `${match[1]}:${match[2]}` : "08:00";
    return { isOpen: false, label: `Закрыто · откроется в ${openLabel}` };
  } catch {
    return { isOpen: true, label: hoursStr };
  }
}

/**
 * Страница «Контакты и визит» (/contacts) в едином стиле с главной, меню и «О нас».
 * Лёгкие GPU-переходы (transform + opacity), живой статус работы, копирование контактов,
 * интерактивный превью зала и планировщик визита.
 */
export function ContactsClient({
  content: initialContent,
  settings: initialSettings,
}: ContactsClientProps) {
  const [content, setContent] = useState(initialContent);
  const [settings, setSettings] = useState(initialSettings);
  const [copiedField, setCopiedField] = useState<
    "address" | "phone" | "email" | null
  >(null);
  const [venueSlideIdx, setVenueSlideIdx] = useState(0);
  const [visitModeId, setVisitModeId] = useState<VisitTipMode["id"]>("walk");
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    setContent(initialContent);
    setSettings(initialSettings);
  }, [initialContent, initialSettings]);

  useEffect(() => {
    if (!IS_STATIC_EXPORT) return;
    const sync = () => {
      const next = getStaticPublicContacts();
      setContent(next.contacts);
      setSettings(next.settings);
    };
    sync();
    window.addEventListener(STATIC_CMS_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(STATIC_CMS_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  const openStatus = useMemo(
    () => computeVenueOpenStatus(settings.timezone, settings.hours),
    [settings.timezone, settings.hours],
  );

  const venueSlides = useMemo(
    () => [
      {
        id: "main-hall",
        code: "01",
        label: "Зал",
        title: "Основное пространство",
        detail: "Травертин · мягкий естественный свет",
        src:
          content.interiorImageUrl || "/images/editorial/architecture-desktop.webp",
        alt: "Интерьер зала кофейни NOIR COFFEE",
      },
      {
        id: "bar-counter",
        code: "02",
        label: "Бар",
        title: "Контактная стойка",
        detail: "Ручной пролив и эспрессо на ваших глазах",
        src: "/images/space/space-bar.webp",
        alt: "Контактный бар NOIR COFFEE",
      },
      {
        id: "evening-light",
        code: "03",
        label: "Вечер",
        title: "Вечерний свет 2700K",
        detail: "Камерная атмосфера до 22:00",
        src: "/images/space/space-evening.webp",
        alt: "Вечернее освещение в NOIR COFFEE",
      },
    ],
    [content.interiorImageUrl],
  );

  // Предзагрузка кадров зала для мгновенной смены
  useEffect(() => {
    venueSlides.forEach((slide) => {
      const img = new window.Image();
      img.decoding = "async";
      img.src = withBasePath(slide.src);
    });
  }, [venueSlides]);

  const activeSlide = venueSlides[venueSlideIdx] ?? venueSlides[0];
  const slideImageData: WipeImageData = useMemo(
    () => ({
      key: `contact-venue-${activeSlide.id}-${activeSlide.src}`,
      src: withBasePath(activeSlide.src),
      alt: activeSlide.alt,
      imgClassName: "h-full w-full object-cover",
    }),
    [activeSlide],
  );

  const activeVisitMode =
    VISIT_MODES.find((v) => v.id === visitModeId) ?? VISIT_MODES[0];

  const telHref = `tel:${settings.phone.replace(/[^+\d]/g, "")}`;

  async function handleCopy(
    field: "address" | "phone" | "email",
    value: string,
  ) {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedField(field);
      window.setTimeout(() => {
        setCopiedField((curr) => (curr === field ? null : curr));
      }, 2200);
    } catch {
      // Игнорируем ограничения clipboard
    }
  }

  return (
    <main className="relative min-h-svh overflow-x-clip bg-[#F6F1E9] pt-[calc(56px+env(safe-area-inset-top,0px))] text-[#161210] lg:pt-[76px]">
      {/* ===================================================================== */}
      {/* ЭКРАН 1 · КОНТАКТЫ, ЖИВОЙ СТАТУС И ПРЕВЬЮ ПРОСТРАНСТВА                */}
      {/* ===================================================================== */}
      <section className="mx-auto max-w-[1380px] px-5 pt-10 pb-16 sm:px-8 lg:px-12 lg:pt-14 lg:pb-24">
        {/* Заголовок + статус работы */}
        <div className="mb-10 flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div>
            <m.div
              initial={reduceMotion ? false : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, ease: SMOOTH_EASE }}
              className="mb-4 flex items-center gap-3"
            >
              <span className="inline-block h-px w-8 bg-[#8C745D]" />
              <span className="font-sans text-[11px] uppercase tracking-[0.26em] text-[#7A624B]">
                {content.eyebrow}
              </span>
            </m.div>

            <h1 className="font-serif text-[clamp(2.6rem,5.8vw,4.9rem)] font-light leading-[0.98] tracking-[-0.025em] text-[#161210]">
              <span className="block overflow-hidden pb-[0.06em] -mb-[0.06em]">
                <m.span
                  initial={reduceMotion ? false : { y: "100%", opacity: 0 }}
                  animate={{ y: "0%", opacity: 1 }}
                  transition={{ duration: 0.62, delay: 0.08, ease: SMOOTH_EASE }}
                  className="block"
                >
                  {content.titleLine1}
                </m.span>
              </span>
              <span className="block overflow-hidden pb-[0.08em] -mb-[0.08em]">
                <m.span
                  initial={reduceMotion ? false : { y: "100%", opacity: 0 }}
                  animate={{ y: "0%", opacity: 1 }}
                  transition={{ duration: 0.65, delay: 0.16, ease: SMOOTH_EASE }}
                  className="block italic text-[#5B4837]"
                >
                  {content.titleLine2}
                </m.span>
              </span>
            </h1>
          </div>

          <div className="flex flex-col items-start gap-4 lg:items-end">
            <div className="inline-flex items-center gap-2.5 rounded-full border border-[#161210]/14 bg-[#FAF6F0] px-4 py-2 font-sans text-[11px] font-medium uppercase tracking-[0.16em] text-[#161210] shadow-sm">
              <span className="relative flex h-2.5 w-2.5">
                {openStatus.isOpen && !reduceMotion && (
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#3F6B4B]/60" />
                )}
                <span
                  className={`relative inline-flex h-2.5 w-2.5 rounded-full ${
                    openStatus.isOpen ? "bg-[#3F6B4B]" : "bg-[#9B4A38]"
                  }`}
                />
              </span>
              <span>{openStatus.label}</span>
            </div>

            <p className="max-w-md font-sans text-[15px] leading-relaxed text-[#4F4740] lg:text-right">
              {content.lead}
            </p>
          </div>
        </div>

        <ArchitecturalRule className="mb-10" delay={0.22} />

        {settings.isDemoContacts && (
          <div
            role="note"
            className="mb-10 rounded-2xl border border-[#8C745D]/30 bg-[#EFE8DC]/70 px-5 py-3.5 font-sans text-[13px] leading-relaxed text-[#4F4740]"
          >
            <strong className="font-medium uppercase tracking-[0.16em] text-[#7A624B]">
              Демо-контакты:{" "}
            </strong>
            <span>{content.demoNotice}</span>
          </div>
        )}

        {/* Основная 2-колоночная сетка */}
        <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12 lg:gap-10">
          {/* Левая колонка: 3 воздушные карточки контактов */}
          <div className="space-y-5 lg:col-span-6">
            {/* Карточка 1 · Адрес и маршрут */}
            <m.div
              whileHover={reduceMotion ? undefined : { y: -3 }}
              transition={{ duration: 0.25, ease: SMOOTH_EASE }}
              className="rounded-[24px] border border-[#161210]/10 bg-[#FAF6F0] p-6 shadow-[0_12px_32px_-24px_rgba(22,18,16,0.28)] transition-colors hover:border-[#8C745D]/40 sm:p-7"
            >
              <div className="flex items-center gap-2 font-sans text-[10.5px] font-medium uppercase tracking-[0.22em] text-[#7A624B]">
                <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Адрес ателье</span>
              </div>
              <p className="mt-3 font-serif text-[25px] font-light leading-snug text-[#161210] sm:text-[28px]">
                {settings.address}
              </p>

              <div className="mt-5 flex flex-wrap items-center gap-3">
                {settings.routeUrl && (
                  <MagneticButton strength={0.2}>
                    <a
                      href={settings.routeUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2.5 rounded-full bg-[#161210] px-5 py-2.5 font-sans text-[11px] font-medium uppercase tracking-[0.18em] text-[#F6F1E9] transition-colors hover:bg-[#3A2C22]"
                    >
                      <span>Построить маршрут</span>
                      <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </a>
                  </MagneticButton>
                )}

                <button
                  type="button"
                  onClick={() => handleCopy("address", settings.address)}
                  className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-[#161210]/16 bg-[#F6F1E9] px-4 py-2.5 font-sans text-[11px] font-medium uppercase tracking-[0.16em] text-[#4F4740] transition-colors hover:border-[#161210] hover:text-[#161210]"
                >
                  {copiedField === "address" ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-[#3F6B4B]" />
                      <span>Скопировано</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      <span>Копировать адрес</span>
                    </>
                  )}
                </button>
              </div>
            </m.div>

            {/* Карточка 2 · Режим работы */}
            <m.div
              whileHover={reduceMotion ? undefined : { y: -3 }}
              transition={{ duration: 0.25, ease: SMOOTH_EASE }}
              className="rounded-[24px] border border-[#161210]/10 bg-[#FAF6F0] p-6 shadow-[0_12px_32px_-24px_rgba(22,18,16,0.28)] transition-colors hover:border-[#8C745D]/40 sm:p-7"
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2 font-sans text-[10.5px] font-medium uppercase tracking-[0.22em] text-[#7A624B]">
                  <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Часы работы</span>
                </div>
                <span className="font-sans text-[11px] text-[#7D7369]">
                  {settings.timezone}
                </span>
              </div>
              <p className="mt-3 font-serif text-[26px] font-light text-[#161210]">
                {settings.hours}
              </p>
              <p className="mt-1 font-sans text-[13px] text-[#5C534B]">
                Утренний фильтр с открытия · тёплый вечерний свет после 17:00
              </p>
            </m.div>

            {/* Карточка 3 · Связь и соцсети */}
            <m.div
              whileHover={reduceMotion ? undefined : { y: -3 }}
              transition={{ duration: 0.25, ease: SMOOTH_EASE }}
              className="rounded-[24px] border border-[#161210]/10 bg-[#FAF6F0] p-6 shadow-[0_12px_32px_-24px_rgba(22,18,16,0.28)] transition-colors hover:border-[#8C745D]/40 sm:p-7"
            >
              <div className="flex items-center gap-2 font-sans text-[10.5px] font-medium uppercase tracking-[0.22em] text-[#7A624B]">
                <Phone className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Связь и каналы</span>
              </div>

              <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                <a
                  href={telHref}
                  className="font-serif text-[26px] font-light text-[#161210] transition-opacity hover:opacity-70"
                >
                  {settings.phone}
                </a>
                <button
                  type="button"
                  onClick={() => handleCopy("phone", settings.phone)}
                  aria-label="Скопировать номер телефона"
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#161210]/15 bg-[#F6F1E9] px-3.5 py-1.5 font-sans text-[10.5px] uppercase tracking-[0.14em] text-[#4F4740] transition-colors hover:border-[#161210] hover:text-[#161210]"
                >
                  {copiedField === "phone" ? (
                    <>
                      <Check className="h-3 w-3 text-[#3F6B4B]" />
                      <span>Скопировано</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3 w-3" />
                      <span>Копировать</span>
                    </>
                  )}
                </button>
              </div>

              <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-[#161210]/10 pt-3.5">
                <a
                  href={`mailto:${settings.email}`}
                  className="inline-flex items-center gap-2 font-sans text-[14.5px] text-[#4F4740] transition-colors hover:text-[#161210]"
                >
                  <Mail className="h-3.5 w-3.5 text-[#7A624B]" aria-hidden="true" />
                  <span className="underline decoration-[#161210]/25 underline-offset-4">
                    {settings.email}
                  </span>
                </a>
                <button
                  type="button"
                  onClick={() => handleCopy("email", settings.email)}
                  aria-label="Скопировать email"
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#161210]/15 bg-[#F6F1E9] px-3.5 py-1.5 font-sans text-[10.5px] uppercase tracking-[0.14em] text-[#4F4740] transition-colors hover:border-[#161210] hover:text-[#161210]"
                >
                  {copiedField === "email" ? (
                    <>
                      <Check className="h-3 w-3 text-[#3F6B4B]" />
                      <span>Скопировано</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3 w-3" />
                      <span>Копировать</span>
                    </>
                  )}
                </button>
              </div>

              {(settings.telegramUrl || settings.instagramUrl) && (
                <div className="mt-5 flex flex-wrap gap-2.5">
                  {settings.telegramUrl && (
                    <a
                      href={settings.telegramUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-full border border-[#161210]/16 bg-[#EFE8DC]/70 px-4 py-2 font-sans text-[11px] font-medium uppercase tracking-[0.16em] text-[#161210] transition-colors hover:border-[#161210] hover:bg-[#161210] hover:text-[#F6F1E9]"
                    >
                      <span>Telegram</span>
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </a>
                  )}
                  {settings.instagramUrl && (
                    <a
                      href={settings.instagramUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-full border border-[#161210]/16 bg-[#EFE8DC]/70 px-4 py-2 font-sans text-[11px] font-medium uppercase tracking-[0.16em] text-[#161210] transition-colors hover:border-[#161210] hover:bg-[#161210] hover:text-[#F6F1E9]"
                    >
                      <span>Instagram</span>
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </a>
                  )}
                </div>
              )}
            </m.div>
          </div>

          {/* Правая колонка: Интерактивное превью пространства кофейни */}
          <div className="lg:col-span-6">
            <m.div
              initial={reduceMotion ? false : { opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.6, delay: 0.12, ease: SMOOTH_EASE }}
              className="relative aspect-[4/3.75] w-full overflow-hidden rounded-[26px] border border-[#161210]/10 bg-[#161210] shadow-[0_24px_54px_-24px_rgba(22,18,16,0.28)]"
            >
              <WipeImageStage
                image={slideImageData}
                direction="horizontal"
                className="h-full w-full"
              />

              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-3 z-20 rounded-[18px] border border-[#F6F1E9]/22"
              />

              <div className="absolute bottom-5 left-5 right-5 z-30 flex items-center justify-between gap-4 rounded-2xl border border-[#F6F1E9]/20 bg-[#161210]/78 px-5 py-3.5 text-[#F6F1E9]">
                <AnimatePresence mode="wait">
                  <m.div
                    key={activeSlide.id}
                    initial={reduceMotion ? false : { opacity: 0, y: 5 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={reduceMotion ? undefined : { opacity: 0, y: -5 }}
                    transition={{ duration: 0.22 }}
                  >
                    <p className="font-sans text-[10px] uppercase tracking-[0.2em] text-[#D7C3AE]">
                      {activeSlide.code} · {activeSlide.label}
                    </p>
                    <p className="mt-0.5 font-serif text-lg">
                      {activeSlide.title} —{" "}
                      <span className="font-sans text-xs text-[#E7DDD0]/90">
                        {activeSlide.detail}
                      </span>
                    </p>
                  </m.div>
                </AnimatePresence>

                <button
                  type="button"
                  onClick={() =>
                    setVenueSlideIdx((prev) => (prev + 1) % venueSlides.length)
                  }
                  aria-label="Следующий ракурс зала"
                  className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full border border-[#F6F1E9]/30 bg-[#F6F1E9]/10 text-sm text-[#F6F1E9] transition-colors hover:bg-[#F6F1E9] hover:text-[#161210]"
                >
                  →
                </button>
              </div>
            </m.div>

            {/* Селектор ракурсов */}
            <div className="mt-4 flex flex-wrap items-center gap-2">
              {venueSlides.map((slide, idx) => {
                const active = idx === venueSlideIdx;
                return (
                  <button
                    key={slide.id}
                    type="button"
                    onClick={() => setVenueSlideIdx(idx)}
                    aria-pressed={active}
                    className={`relative isolate cursor-pointer overflow-hidden rounded-full border px-3.5 py-1.5 font-sans text-[10.5px] uppercase tracking-[0.16em] transition-colors ${
                      active
                        ? "border-[#161210] text-[#F6F1E9]"
                        : "border-[#161210]/15 bg-[#EFE8DC]/70 text-[#5C534B] hover:border-[#8C745D]"
                    }`}
                  >
                    {active && (
                      <m.span
                        layoutId="contactVenuePill"
                        transition={{
                          type: "spring",
                          stiffness: 330,
                          damping: 30,
                        }}
                        className="absolute inset-0 rounded-full bg-[#161210]"
                      />
                    )}
                    <span className="relative z-10">
                      {slide.code} · {slide.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* ===================================================================== */}
      {/* ЭКРАН 2 · ТЁМНЫЙ БЛОК ПЛАНИРОВАНИЯ ВИЗИТА                             */}
      {/* ===================================================================== */}
      <SectionScrollTransition yOffset={34} scaleFrom={0.98} duration={0.7}>
        <section className="bg-[#161210] py-16 text-[#F6F1E9] lg:py-24">
          <div className="mx-auto max-w-[1380px] px-5 sm:px-8 lg:px-12">
            <div className="mb-10 flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
              <div>
                <p className="mb-3 font-sans text-[11px] uppercase tracking-[0.26em] text-[#D7C3AE]">
                  Детали визита
                </p>
                <RevealMaskTitle
                  text="Как провести время в NOIR"
                  className="font-serif text-[clamp(2rem,3.6vw,3.2rem)] font-light leading-[1.06] text-[#F6F1E9]"
                />
              </div>

              {/* Переключатель сценария визита */}
              <div className="flex flex-wrap gap-2">
                {VISIT_MODES.map((mode) => {
                  const active = mode.id === visitModeId;
                  const Icon =
                    mode.id === "walk"
                      ? Footprints
                      : mode.id === "car"
                        ? Car
                        : Coffee;
                  return (
                    <button
                      key={mode.id}
                      type="button"
                      onClick={() => setVisitModeId(mode.id)}
                      aria-pressed={active}
                      className={`relative isolate inline-flex cursor-pointer items-center gap-2 overflow-hidden rounded-full border px-4 py-2 font-sans text-[11px] uppercase tracking-[0.16em] transition-colors ${
                        active
                          ? "border-[#F6F1E9] text-[#161210]"
                          : "border-[#F6F1E9]/20 bg-[#221C18] text-[#E6DDD1] hover:border-[#D7C3AE]"
                      }`}
                    >
                      {active && (
                        <m.span
                          layoutId="visitModePill"
                          transition={{
                            type: "spring",
                            stiffness: 330,
                            damping: 30,
                          }}
                          className="absolute inset-0 rounded-full bg-[#F6F1E9]"
                        />
                      )}
                      <Icon
                        className="relative z-10 h-3.5 w-3.5"
                        aria-hidden="true"
                      />
                      <span className="relative z-10">{mode.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <ArchitecturalRule tone="light" className="mb-10" />

            <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
              <div className="lg:col-span-7">
                <AnimatePresence mode="wait">
                  <m.div
                    key={activeVisitMode.id}
                    initial={reduceMotion ? false : { opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={reduceMotion ? undefined : { opacity: 0, y: -8 }}
                    transition={{ duration: 0.28, ease: SMOOTH_EASE }}
                  >
                    <h3 className="font-serif text-[clamp(1.7rem,2.6vw,2.4rem)] font-light leading-[1.14] text-[#F6F1E9]">
                      {activeVisitMode.headline}
                    </h3>
                    <p className="mt-4 max-w-xl font-sans text-[15px] leading-[1.7] text-[#E6DDD1]/85">
                      {activeVisitMode.description}
                    </p>

                    <ul className="mt-6 space-y-3">
                      {activeVisitMode.highlights.map((item) => (
                        <li
                          key={item}
                          className="flex items-start gap-3 font-sans text-[14px] text-[#F6F1E9]/90"
                        >
                          <span
                            aria-hidden="true"
                            className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#D7C3AE]"
                          />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </m.div>
                </AnimatePresence>
              </div>

              <SmoothBlockReveal y={18} className="lg:col-span-5">
                <div className="rounded-[24px] border border-[#F6F1E9]/14 bg-[#201A16] p-6 sm:p-8">
                  <p className="font-sans text-[10.5px] uppercase tracking-[0.24em] text-[#D7C3AE]">
                    Перед визитом
                  </p>
                  <p className="mt-3 font-serif text-[26px] font-light leading-tight text-[#F6F1E9]">
                    Выберите напиток заранее или изучите философию пространства
                  </p>
                  <div className="mt-7 flex flex-wrap gap-3">
                    <MagneticButton strength={0.22}>
                      <Link
                        href="/menu"
                        className="inline-flex items-center gap-3 rounded-full bg-[#F6F1E9] px-6 py-3 font-sans text-[11px] font-medium uppercase tracking-[0.18em] text-[#161210] transition-colors hover:bg-[#D7C3AE]"
                      >
                        <span>Открыть меню</span>
                        <span aria-hidden="true">→</span>
                      </Link>
                    </MagneticButton>

                    <Link
                      href="/about"
                      className="inline-flex items-center gap-2 rounded-full border border-[#F6F1E9]/25 px-5 py-3 font-sans text-[11px] uppercase tracking-[0.18em] text-[#F6F1E9] transition-colors hover:border-[#D7C3AE] hover:text-[#D7C3AE]"
                    >
                      <span>О кофейне</span>
                    </Link>
                  </div>
                </div>
              </SmoothBlockReveal>
            </div>
          </div>
        </section>
      </SectionScrollTransition>
    </main>
  );
}
