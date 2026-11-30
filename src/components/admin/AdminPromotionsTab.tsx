"use client";

import { useState } from "react";
import { Plus, Trash2, Check, AlertCircle, Play, Pause, Square } from "lucide-react";
import { slugifyRu } from "@/lib/slugify";
import type {
  ProductRecord,
  PromotionAccentTone,
  PromotionDiscountType,
  PromotionRecord,
  PromotionStatus,
} from "@/lib/db/types";
import type { MediaAssetWithUsage } from "./types";

interface AdminPromotionsTabProps {
  promotions: PromotionRecord[];
  products: ProductRecord[];
  media: MediaAssetWithUsage[];
  onRefresh: () => Promise<void>;
  onNotify: (msg: string, isError?: boolean) => void;
}

function toDatetimeLocalValue(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

const STATUS_LABELS: Record<PromotionStatus, string> = {
  draft: "Черновик",
  scheduled: "Запланирована",
  active: "Активна",
  paused: "На паузе",
  ended: "Завершена",
  archived: "Архив",
};

export function AdminPromotionsTab({
  promotions,
  products,
  media,
  onRefresh,
  onNotify,
}: AdminPromotionsTabProps) {
  const nowIso = new Date().toISOString();
  const nextWeekIso = new Date(Date.now() + 7 * 86400 * 1000).toISOString();

  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [subtitle, setSubtitle] = useState("");
  const [description, setDescription] = useState("");
  const [coverImageUrl, setCoverImageUrl] = useState(media[0]?.url ?? "/images/editorial/hero-latte.webp");
  const [accentTone, setAccentTone] = useState<PromotionAccentTone>("espresso");
  const [status, setStatus] = useState<PromotionStatus>("draft");
  const [discountType, setDiscountType] = useState<PromotionDiscountType>("percent");
  const [discountValue, setDiscountValue] = useState(15);
  const [priority, setPriority] = useState(10);
  const [startsAt, setStartsAt] = useState(toDatetimeLocalValue(nowIso));
  const [endsAt, setEndsAt] = useState(toDatetimeLocalValue(nextWeekIso));
  const [showOnHome, setShowOnHome] = useState(true);
  const [showInMenu, setShowInMenu] = useState(true);
  const [selectedProducts, setSelectedProducts] = useState<Map<string, number | null>>(new Map());
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const availableProducts = products.filter((p) => !p.isArchived);

  function resetForm() {
    setEditingId(null);
    setTitle("");
    setSlug("");
    setSubtitle("");
    setDescription("");
    setCoverImageUrl(media[0]?.url ?? "/images/editorial/hero-latte.webp");
    setAccentTone("espresso");
    setStatus("draft");
    setDiscountType("percent");
    setDiscountValue(15);
    setPriority(10);
    setStartsAt(toDatetimeLocalValue(new Date().toISOString()));
    setEndsAt(toDatetimeLocalValue(new Date(Date.now() + 7 * 86400 * 1000).toISOString()));
    setShowOnHome(true);
    setShowInMenu(true);
    setSelectedProducts(new Map());
    setFormError(null);
  }

  function startEdit(promo: PromotionRecord) {
    setEditingId(promo.id);
    setTitle(promo.title);
    setSlug(promo.slug);
    setSubtitle(promo.subtitle);
    setDescription(promo.description);
    setCoverImageUrl(promo.coverImageUrl);
    setAccentTone(promo.accentTone);
    setStatus(promo.status);
    setDiscountType(promo.discountType);
    setDiscountValue(promo.discountValue);
    setPriority(promo.priority);
    setStartsAt(toDatetimeLocalValue(promo.startsAt));
    setEndsAt(toDatetimeLocalValue(promo.endsAt));
    setShowOnHome(promo.showOnHome);
    setShowInMenu(promo.showInMenu);
    setSelectedProducts(
      new Map(promo.products.map((item) => [item.productId, item.specialPriceRub]))
    );
    setFormError(null);
  }

  function computePreviewPrice(basePrice: number, customSpecial: number | null): number {
    if (discountType === "percent") {
      return Math.max(0, Math.round(basePrice * (1 - discountValue / 100)));
    }
    if (discountType === "fixed_amount") {
      return Math.max(0, basePrice - discountValue);
    }
    return customSpecial ?? discountValue;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);
    setSaving(true);

    const payload = {
      slug: (slug || slugifyRu(title)).trim(),
      title: title.trim(),
      subtitle: subtitle.trim(),
      description: description.trim(),
      coverImageUrl: coverImageUrl.trim(),
      accentTone,
      startsAt: new Date(startsAt).toISOString(),
      endsAt: new Date(endsAt).toISOString(),
      status,
      discountType,
      discountValue: Math.max(0, Math.round(Number(discountValue) || 0)),
      priority: Number(priority) || 10,
      displayOrder: 0,
      showOnHome,
      showInMenu,
      products: Array.from(selectedProducts.entries()).map(([productId, specialPriceRub]) => ({
        productId,
        specialPriceRub,
      })),
    };

    try {
      const res = await fetch(
        editingId ? `/api/admin/promotions/${editingId}` : "/api/admin/promotions",
        {
          method: editingId ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        }
      );
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setFormError(data.error ?? "Не удалось сохранить акцию.");
        setSaving(false);
        return;
      }
      onNotify(editingId ? "Акция обновлена." : "Акция создана.");
      resetForm();
      await onRefresh();
    } catch {
      setFormError("Сетевая ошибка при сохранении акции.");
    } finally {
      setSaving(false);
    }
  }

  async function changeStatus(promo: PromotionRecord, nextStatus: PromotionStatus) {
    const res = await fetch(`/api/admin/promotions/${promo.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: nextStatus }),
    });
    if (res.ok) {
      onNotify(`Статус акции «${promo.title}»: ${STATUS_LABELS[nextStatus]}.`);
      await onRefresh();
    } else {
      onNotify("Ошибка смены статуса.", true);
    }
  }

  async function handleDelete(id: string) {
    const res = await fetch(`/api/admin/promotions/${id}`, { method: "DELETE" });
    if (res.ok) {
      onNotify("Акция удалена.");
      if (editingId === id) resetForm();
      await onRefresh();
    } else {
      onNotify("Не удалось удалить акцию.", true);
    }
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <form
        onSubmit={handleSubmit}
        className="lg:col-span-7 bg-white border border-[#E4DFD5] p-5 sm:p-6 space-y-4"
      >
        <div className="flex items-center justify-between pb-3 border-b border-[#EFECE4]">
          <h2 className="font-serif text-2xl text-[#141414]">
            {editingId ? "Редактирование акции" : "Новая акция / спецпредложение"}
          </h2>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="text-xs underline underline-offset-4 text-[#5D554B] cursor-pointer"
            >
              Сбросить
            </button>
          )}
        </div>

        {formError && (
          <div className="flex items-start gap-2 border border-[#8E3B2E]/30 bg-[#FDF5F3] p-3 text-xs text-[#7B281B]">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{formError}</span>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-[11px] uppercase tracking-[0.15em] text-[#5D554B] mb-1">
              Заголовок акции *
            </label>
            <input
              required
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (!editingId) setSlug(slugifyRu(e.target.value));
              }}
              placeholder="Утренний фильтр −20%"
              className="w-full h-10 px-3 bg-[#FAF8F4] border border-[#DDD6C9] text-sm"
            />
          </div>
          <div>
            <label className="block text-[11px] uppercase tracking-[0.15em] text-[#5D554B] mb-1">
              Slug *
            </label>
            <input
              required
              value={slug}
              onChange={(e) => setSlug(e.target.value.toLowerCase())}
              placeholder="morning-filter-20"
              className="w-full h-10 px-3 bg-[#FAF8F4] border border-[#DDD6C9] text-sm font-mono"
            />
          </div>
        </div>

        <div>
          <label className="block text-[11px] uppercase tracking-[0.15em] text-[#5D554B] mb-1">
            Подзаголовок
          </label>
          <input
            value={subtitle}
            onChange={(e) => setSubtitle(e.target.value)}
            placeholder="Каждый день до 12:00 по времени кофейни"
            className="w-full h-10 px-3 bg-[#FAF8F4] border border-[#DDD6C9] text-sm"
          />
        </div>

        <div>
          <label className="block text-[11px] uppercase tracking-[0.15em] text-[#5D554B] mb-1">
            Описание условий
          </label>
          <textarea
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full p-3 bg-[#FAF8F4] border border-[#DDD6C9] text-sm"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="block text-[11px] uppercase tracking-[0.15em] text-[#5D554B] mb-1">
              Тип скидки
            </label>
            <select
              value={discountType}
              onChange={(e) => setDiscountType(e.target.value as PromotionDiscountType)}
              className="w-full h-10 px-3 bg-[#FAF8F4] border border-[#DDD6C9] text-sm"
            >
              <option value="percent">Процент (%)</option>
              <option value="fixed_amount">Фиксированная скидка (₽)</option>
              <option value="special_price">Спеццена (₽)</option>
            </select>
          </div>
          <div>
            <label className="block text-[11px] uppercase tracking-[0.15em] text-[#5D554B] mb-1">
              Значение ({discountType === "percent" ? "%" : "₽"})
            </label>
            <input
              type="number"
              min={0}
              value={discountValue}
              onChange={(e) => setDiscountValue(Number(e.target.value))}
              className="w-full h-10 px-3 bg-[#FAF8F4] border border-[#DDD6C9] text-sm"
            />
          </div>
          <div>
            <label className="block text-[11px] uppercase tracking-[0.15em] text-[#5D554B] mb-1">
              Приоритет (меньше = выше)
            </label>
            <input
              type="number"
              min={1}
              max={100}
              value={priority}
              onChange={(e) => setPriority(Number(e.target.value))}
              className="w-full h-10 px-3 bg-[#FAF8F4] border border-[#DDD6C9] text-sm"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-[11px] uppercase tracking-[0.15em] text-[#5D554B] mb-1">
              Начало
            </label>
            <input
              type="datetime-local"
              required
              value={startsAt}
              onChange={(e) => setStartsAt(e.target.value)}
              className="w-full h-10 px-3 bg-[#FAF8F4] border border-[#DDD6C9] text-sm"
            />
          </div>
          <div>
            <label className="block text-[11px] uppercase tracking-[0.15em] text-[#5D554B] mb-1">
              Окончание
            </label>
            <input
              type="datetime-local"
              required
              value={endsAt}
              onChange={(e) => setEndsAt(e.target.value)}
              className="w-full h-10 px-3 bg-[#FAF8F4] border border-[#DDD6C9] text-sm"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-[11px] uppercase tracking-[0.15em] text-[#5D554B] mb-1">
              Статус
            </label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as PromotionStatus)}
              className="w-full h-10 px-3 bg-[#FAF8F4] border border-[#DDD6C9] text-sm"
            >
              {(Object.keys(STATUS_LABELS) as PromotionStatus[]).map((st) => (
                <option key={st} value={st}>
                  {STATUS_LABELS[st]}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[11px] uppercase tracking-[0.15em] text-[#5D554B] mb-1">
              Визуальная тема
            </label>
            <select
              value={accentTone}
              onChange={(e) => setAccentTone(e.target.value as PromotionAccentTone)}
              className="w-full h-10 px-3 bg-[#FAF8F4] border border-[#DDD6C9] text-sm"
            >
              <option value="espresso">Espresso</option>
              <option value="mocha">Mocha</option>
              <option value="sand">Sand</option>
              <option value="noir">Noir</option>
            </select>
          </div>
        </div>

        <div className="flex flex-wrap gap-5 text-xs sm:text-sm">
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={showOnHome}
              onChange={(e) => setShowOnHome(e.target.checked)}
              className="w-4 h-4 accent-[#141414]"
            />
            Показывать на Главной
          </label>
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={showInMenu}
              onChange={(e) => setShowInMenu(e.target.checked)}
              className="w-4 h-4 accent-[#141414]"
            />
            Показывать в Меню
          </label>
        </div>

        {/* Выбор позиций и превью скидки */}
        <div className="border border-[#ECE7DD] bg-[#FAF8F4] p-4 space-y-2.5">
          <div className="text-[11px] uppercase tracking-[0.16em] text-[#5D554B]">
            Позиции в акции и предпросмотр новой цены ({selectedProducts.size} выбрано)
          </div>
          <div className="max-h-56 overflow-y-auto divide-y divide-[#ECE7DD] pr-1">
            {availableProducts.map((p) => {
              const checked = selectedProducts.has(p.id);
              const special = selectedProducts.get(p.id) ?? null;
              const newPrice = computePreviewPrice(p.basePriceRub, special);
              return (
                <label
                  key={p.id}
                  className="py-2 flex items-center justify-between gap-2 text-xs sm:text-sm cursor-pointer"
                >
                  <span className="flex items-center gap-2 min-w-0">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={(e) => {
                        const next = new Map(selectedProducts);
                        if (e.target.checked) next.set(p.id, null);
                        else next.delete(p.id);
                        setSelectedProducts(next);
                      }}
                      className="w-4 h-4 accent-[#141414] shrink-0"
                    />
                    <span className="truncate text-[#141414]">{p.name}</span>
                  </span>
                  <span className="shrink-0 font-mono text-[11px]">
                    {checked ? (
                      <>
                        <span className="line-through text-[#8A8073] mr-1.5">
                          {p.basePriceRub}₽
                        </span>
                        <span className="font-semibold text-[#141414]">{newPrice}₽</span>
                      </>
                    ) : (
                      <span className="text-[#7A6F63]">{p.basePriceRub}₽</span>
                    )}
                  </span>
                </label>
              );
            })}
          </div>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="h-11 px-6 bg-[#141414] text-[#F5F2EC] text-xs uppercase tracking-[0.18em] inline-flex items-center gap-2 hover:bg-[#2B2723] cursor-pointer"
        >
          {editingId ? <Check className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
          {saving ? "Сохранение..." : editingId ? "Сохранить акцию" : "Создать акцию"}
        </button>
      </form>

      <div className="lg:col-span-5 space-y-3">
        {promotions.map((promo) => (
          <div key={promo.id} className="bg-white border border-[#E4DFD5] p-5 space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div>
                <span className="inline-block text-[10px] uppercase tracking-[0.16em] px-2 py-0.5 bg-[#F4F0E8] text-[#141414]">
                  {STATUS_LABELS[promo.status]} • Приоритет {promo.priority}
                </span>
                <h3 className="mt-1.5 font-serif text-xl text-[#141414]">{promo.title}</h3>
                {promo.subtitle && (
                  <p className="text-xs text-[#5D554B] mt-0.5">{promo.subtitle}</p>
                )}
              </div>
              <button
                type="button"
                onClick={() => handleDelete(promo.id)}
                aria-label="Удалить акцию"
                className="h-8 w-8 border border-[#E5C9C4] bg-[#FDF5F3] text-[#7B281B] inline-flex items-center justify-center cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="text-xs text-[#6B6257] space-y-1">
              <div>
                Скидка:{" "}
                <strong className="text-[#141414]">
                  {promo.discountType === "percent"
                    ? `-${promo.discountValue}%`
                    : promo.discountType === "fixed_amount"
                      ? `-${promo.discountValue} ₽`
                      : `${promo.discountValue} ₽`}
                </strong>{" "}
                • Позиций: {promo.products.length}
              </div>
              <div>
                Период: {new Date(promo.startsAt).toLocaleDateString("ru-RU")} —{" "}
                {new Date(promo.endsAt).toLocaleDateString("ru-RU")}
              </div>
            </div>

            <div className="flex flex-wrap gap-2 pt-2 border-t border-[#EFECE4]">
              <button
                type="button"
                onClick={() => startEdit(promo)}
                className="h-8 px-3 border border-[#DDD6C9] bg-white text-xs hover:border-[#141414] cursor-pointer"
              >
                Редактировать
              </button>
              {promo.status !== "active" && (
                <button
                  type="button"
                  onClick={() => changeStatus(promo, "active")}
                  className="h-8 px-3 bg-[#141414] text-white text-xs inline-flex items-center gap-1 cursor-pointer"
                >
                  <Play className="w-3 h-3" /> Опубликовать
                </button>
              )}
              {promo.status === "active" && (
                <>
                  <button
                    type="button"
                    onClick={() => changeStatus(promo, "paused")}
                    className="h-8 px-3 border border-[#DDD6C9] bg-[#FAF8F4] text-xs inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Pause className="w-3 h-3" /> Пауза
                  </button>
                  <button
                    type="button"
                    onClick={() => changeStatus(promo, "ended")}
                    className="h-8 px-3 border border-[#E5C9C4] bg-[#FDF5F3] text-[#7B281B] text-xs inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Square className="w-3 h-3" /> Завершить
                  </button>
                </>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
