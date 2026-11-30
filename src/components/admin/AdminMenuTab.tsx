"use client";

import { useState, useMemo } from "react";
import {
  Plus,
  Search,
  Edit3,
  Archive,
  Trash2,
  Upload,
  Check,
  AlertCircle,
} from "lucide-react";
import { slugifyRu } from "@/lib/slugify";
import type { ProductRecord } from "@/lib/db/types";
import type { CategoryWithCount, MediaAssetWithUsage } from "./types";

interface VariantDraft {
  label: string;
  sizeValue: string;
  priceRub: number;
  isDefault: boolean;
}

interface AdminMenuTabProps {
  products: ProductRecord[];
  categories: CategoryWithCount[];
  media: MediaAssetWithUsage[];
  onRefresh: () => Promise<void>;
  onNotify: (msg: string, isError?: boolean) => void;
}

export function AdminMenuTab({
  products,
  categories,
  media,
  onRefresh,
  onNotify,
}: AdminMenuTabProps) {
  const [search, setSearch] = useState("");
  const [filterCat, setFilterCat] = useState("all");
  const [showArchived, setShowArchived] = useState(false);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [categoryId, setCategoryId] = useState(categories[0]?.id ?? "");
  const [shortDescription, setShortDescription] = useState("");
  const [fullDescription, setFullDescription] = useState("");
  const [ingredients, setIngredients] = useState("");
  const [allergens, setAllergens] = useState("");
  const [imageUrl, setImageUrl] = useState(media[0]?.url ?? "/images/menu/signature-latte.webp");
  const [imageFocusX, setImageFocusX] = useState(50);
  const [imageFocusY, setImageFocusY] = useState(50);
  const [isAvailable, setIsAvailable] = useState(true);
  const [isArchived, setIsArchived] = useState(false);
  const [isNew, setIsNew] = useState(false);
  const [isHit, setIsHit] = useState(false);
  const [isSeasonal, setIsSeasonal] = useState(false);
  const [displayOrder, setDisplayOrder] = useState(products.length + 1);
  const [variants, setVariants] = useState<VariantDraft[]>([
    { label: "220 мл", sizeValue: "220 мл", priceRub: 390, isDefault: true },
  ]);

  const [saving, setSaving] = useState(false);
  const [inlineUploading, setInlineUploading] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const categoryMap = useMemo(
    () => new Map(categories.map((c) => [c.id, c.name])),
    [categories]
  );

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      if (!showArchived && p.isArchived) return false;
      if (filterCat !== "all" && p.categoryId !== filterCat) return false;
      if (q && !p.name.toLowerCase().includes(q) && !p.slug.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [products, search, filterCat, showArchived]);

  const defaultVariant = variants.find((v) => v.isDefault) ?? variants[0];

  function resetForm() {
    setEditingId(null);
    setName("");
    setSlug("");
    setCategoryId(categories[0]?.id ?? "");
    setShortDescription("");
    setFullDescription("");
    setIngredients("");
    setAllergens("");
    setImageUrl(media[0]?.url ?? "/images/menu/signature-latte.webp");
    setImageFocusX(50);
    setImageFocusY(50);
    setIsAvailable(true);
    setIsArchived(false);
    setIsNew(false);
    setIsHit(false);
    setIsSeasonal(false);
    setDisplayOrder(products.length + 1);
    setVariants([{ label: "220 мл", sizeValue: "220 мл", priceRub: 390, isDefault: true }]);
    setFormError(null);
  }

  function loadProductToForm(p: ProductRecord) {
    setEditingId(p.id);
    setName(p.name);
    setSlug(p.slug);
    setCategoryId(p.categoryId);
    setShortDescription(p.shortDescription);
    setFullDescription(p.fullDescription);
    setIngredients(p.ingredients);
    setAllergens(p.allergens ?? "");
    setImageUrl(p.imageUrl);
    setImageFocusX(p.imageFocusX);
    setImageFocusY(p.imageFocusY);
    setIsAvailable(p.isAvailable);
    setIsArchived(p.isArchived);
    setIsNew(p.isNew);
    setIsHit(p.isHit);
    setIsSeasonal(p.isSeasonal);
    setDisplayOrder(p.displayOrder);
    setVariants(
      p.variants.length > 0
        ? p.variants.map((v) => ({
            label: v.label,
            sizeValue: v.sizeValue,
            priceRub: v.priceRub,
            isDefault: v.isDefault,
          }))
        : [{ label: p.defaultUnitLabel, sizeValue: p.defaultUnitLabel, priceRub: p.basePriceRub, isDefault: true }]
    );
    setFormError(null);
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }

  async function handleInlineUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setInlineUploading(true);
    setFormError(null);
    const fd = new FormData();
    fd.append("file", file);
    fd.append("altText", name.trim() || file.name);
    fd.append("focusX", String(imageFocusX));
    fd.append("focusY", String(imageFocusY));
    try {
      const res = await fetch("/api/admin/media", { method: "POST", body: fd });
      const data = (await res.json()) as { asset?: MediaAssetWithUsage; error?: string };
      if (!res.ok || !data.asset) {
        setFormError(data.error ?? "Не удалось загрузить фото.");
      } else {
        setImageUrl(data.asset.url);
        onNotify("Фото загружено в медиатеку и привязано к позиции.");
        await onRefresh();
      }
    } catch {
      setFormError("Сетевая ошибка при загрузке фото.");
    } finally {
      setInlineUploading(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);
    setSaving(true);

    const normalizedVariants = variants.map((v, idx) => ({
      label: v.label.trim(),
      sizeValue: (v.sizeValue || v.label).trim(),
      priceRub: Math.max(0, Math.round(Number(v.priceRub) || 0)),
      isDefault: v.isDefault || (idx === 0 && !variants.some((item) => item.isDefault)),
      displayOrder: idx,
    }));

    const chosenDefault =
      normalizedVariants.find((v) => v.isDefault) ?? normalizedVariants[0];

    const payload = {
      slug: (slug || slugifyRu(name)).trim(),
      categoryId,
      name: name.trim(),
      shortDescription: shortDescription.trim(),
      fullDescription: fullDescription.trim(),
      ingredients: ingredients.trim(),
      allergens: allergens.trim() ? allergens.trim() : null,
      imageUrl: imageUrl.trim(),
      imageFocusX: Number(imageFocusX) || 50,
      imageFocusY: Number(imageFocusY) || 50,
      basePriceRub: chosenDefault.priceRub,
      defaultUnitLabel: chosenDefault.label,
      isAvailable,
      isArchived,
      isNew,
      isHit,
      isSeasonal,
      displayOrder: Number(displayOrder) || 0,
      variants: normalizedVariants,
    };

    try {
      const res = await fetch(
        editingId ? `/api/admin/products/${editingId}` : "/api/admin/products",
        {
          method: editingId ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        }
      );
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        // Форма НЕ сбрасывается при ошибке — пользователь может исправить конкретное поле
        setFormError(data.error ?? "Проверьте корректность полей позиции.");
        setSaving(false);
        return;
      }
      onNotify(editingId ? "Позиция меню обновлена." : "Новая позиция добавлена в меню.");
      resetForm();
      await onRefresh();
    } catch {
      setFormError("Сетевая ошибка при сохранении позиции.");
    } finally {
      setSaving(false);
    }
  }

  async function toggleAvailability(p: ProductRecord) {
    const res = await fetch(`/api/admin/products/${p.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isAvailable: !p.isAvailable }),
    });
    if (res.ok) {
      onNotify(
        p.isAvailable ? `«${p.name}» отмечен как «Закончился».` : `«${p.name}» снова в наличии.`
      );
      await onRefresh();
    } else {
      onNotify("Ошибка обновления статуса.", true);
    }
  }

  async function handleArchiveOrDelete(p: ProductRecord, hard: boolean) {
    const res = await fetch(`/api/admin/products/${p.id}${hard ? "?hard=true" : ""}`, {
      method: "DELETE",
    });
    if (res.ok) {
      onNotify(hard ? `Позиция «${p.name}» удалена.` : `Позиция «${p.name}» перенесена в архив.`);
      if (editingId === p.id) resetForm();
      await onRefresh();
    } else {
      onNotify("Не удалось выполнить операцию.", true);
    }
  }

  return (
    <div className="space-y-8">
      {/* Редактор / создание позиции + live preview */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <form
          onSubmit={handleSubmit}
          className="xl:col-span-8 bg-white border border-[#E4DFD5] p-5 sm:p-6 space-y-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-[#EFECE4]">
            <h2 className="font-serif text-2xl text-[#141414]">
              {editingId ? `Редактирование: ${name}` : "Добавить позицию в меню"}
            </h2>
            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                className="text-xs underline underline-offset-4 text-[#5D554B] hover:text-[#141414] cursor-pointer"
              >
                Отменить редактирование
              </button>
            )}
          </div>

          {formError && (
            <div
              role="alert"
              className="flex items-start gap-2 border border-[#8E3B2E]/30 bg-[#FDF5F3] p-3 text-xs sm:text-sm text-[#7B281B]"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{formError}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-[11px] uppercase tracking-[0.15em] text-[#5D554B] mb-1">
                Название позиции *
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  if (!editingId) setSlug(slugifyRu(e.target.value));
                }}
                placeholder="Кедровый Раф Нуар"
                className="w-full h-10 px-3 bg-[#FAF8F4] border border-[#DDD6C9] text-sm"
              />
            </div>

            <div>
              <label className="block text-[11px] uppercase tracking-[0.15em] text-[#5D554B] mb-1">
                Slug (URL) *
              </label>
              <input
                type="text"
                required
                value={slug}
                onChange={(e) => setSlug(e.target.value.toLowerCase())}
                placeholder="kedrovyi-raf-noir"
                className="w-full h-10 px-3 bg-[#FAF8F4] border border-[#DDD6C9] text-sm font-mono"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-[11px] uppercase tracking-[0.15em] text-[#5D554B] mb-1">
                Категория *
              </label>
              <select
                required
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="w-full h-10 px-3 bg-[#FAF8F4] border border-[#DDD6C9] text-sm"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] uppercase tracking-[0.15em] text-[#5D554B] mb-1">
                Порядок
              </label>
              <input
                type="number"
                min={0}
                value={displayOrder}
                onChange={(e) => setDisplayOrder(Number(e.target.value))}
                className="w-full h-10 px-3 bg-[#FAF8F4] border border-[#DDD6C9] text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] uppercase tracking-[0.15em] text-[#5D554B] mb-1">
              Краткое описание (на карточку) *
            </label>
            <input
              type="text"
              required
              value={shortDescription}
              onChange={(e) => setShortDescription(e.target.value)}
              placeholder="Двойной эспрессо на сливочной базе с тёртым кедровым орехом."
              className="w-full h-10 px-3 bg-[#FAF8F4] border border-[#DDD6C9] text-sm"
            />
          </div>

          <div>
            <label className="block text-[11px] uppercase tracking-[0.15em] text-[#5D554B] mb-1">
              Полное описание (на детальной странице) *
            </label>
            <textarea
              required
              rows={3}
              value={fullDescription}
              onChange={(e) => setFullDescription(e.target.value)}
              placeholder="Бархатная текстура, мягкий хвойный аромат и длительное ореховое послевкусие."
              className="w-full p-3 bg-[#FAF8F4] border border-[#DDD6C9] text-sm"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-[11px] uppercase tracking-[0.15em] text-[#5D554B] mb-1">
                Состав *
              </label>
              <input
                type="text"
                required
                value={ingredients}
                onChange={(e) => setIngredients(e.target.value)}
                placeholder="Эспрессо Эфиопия, сливки 11%, паста кедрового ореха"
                className="w-full h-10 px-3 bg-[#FAF8F4] border border-[#DDD6C9] text-sm"
              />
            </div>
            <div>
              <label className="block text-[11px] uppercase tracking-[0.15em] text-[#5D554B] mb-1">
                Аллергены (оставьте пустым, если нет)
              </label>
              <input
                type="text"
                value={allergens}
                onChange={(e) => setAllergens(e.target.value)}
                placeholder="Молочный белок, орехи"
                className="w-full h-10 px-3 bg-[#FAF8F4] border border-[#DDD6C9] text-sm"
              />
            </div>
          </div>

          {/* Варианты объёма и цены */}
          <div className="border border-[#ECE7DD] bg-[#FAF8F4] p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] uppercase tracking-[0.16em] text-[#5D554B]">
                Объёмы / вес и цены *
              </span>
              <button
                type="button"
                onClick={() =>
                  setVariants((prev) => [
                    ...prev,
                    { label: "320 мл", sizeValue: "320 мл", priceRub: 460, isDefault: false },
                  ])
                }
                className="text-xs underline underline-offset-4 text-[#141414] cursor-pointer"
              >
                + Добавить объём
              </button>
            </div>

            {variants.map((v, idx) => (
              <div key={idx} className="grid grid-cols-12 gap-2 items-center">
                <input
                  type="text"
                  required
                  value={v.label}
                  onChange={(e) => {
                    const next = [...variants];
                    next[idx] = { ...v, label: e.target.value, sizeValue: e.target.value };
                    setVariants(next);
                  }}
                  placeholder="220 мл"
                  className="col-span-5 h-9 px-2.5 bg-white border border-[#DDD6C9] text-xs sm:text-sm"
                />
                <input
                  type="number"
                  min={0}
                  required
                  value={v.priceRub}
                  onChange={(e) => {
                    const next = [...variants];
                    next[idx] = { ...v, priceRub: Number(e.target.value) };
                    setVariants(next);
                  }}
                  placeholder="390"
                  className="col-span-3 h-9 px-2.5 bg-white border border-[#DDD6C9] text-xs sm:text-sm"
                />
                <label className="col-span-3 flex items-center gap-1.5 text-[11px] text-[#5D554B] cursor-pointer">
                  <input
                    type="radio"
                    name="defaultVariant"
                    checked={v.isDefault}
                    onChange={() =>
                      setVariants((prev) =>
                        prev.map((item, j) => ({ ...item, isDefault: j === idx }))
                      )
                    }
                    className="accent-[#141414]"
                  />
                  Осн.
                </label>
                {variants.length > 1 && (
                  <button
                    type="button"
                    onClick={() =>
                      setVariants((prev) => prev.filter((_, j) => j !== idx))
                    }
                    className="col-span-1 text-[#7B281B] text-xs cursor-pointer"
                    aria-label="Удалить вариант"
                  >
                    ✕
                  </button>
                )}
              </div>
            ))}
          </div>

          {/* Выбор фото или быстрая загрузка */}
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
            <div className="sm:col-span-7">
              <label className="block text-[11px] uppercase tracking-[0.15em] text-[#5D554B] mb-1">
                Фотография из медиатеки
              </label>
              <select
                value={imageUrl}
                onChange={(e) => {
                  const chosen = media.find((m) => m.url === e.target.value);
                  setImageUrl(e.target.value);
                  if (chosen) {
                    setImageFocusX(chosen.focusX);
                    setImageFocusY(chosen.focusY);
                  }
                }}
                className="w-full h-10 px-3 bg-[#FAF8F4] border border-[#DDD6C9] text-sm"
              >
                {media.map((m) => (
                  <option key={m.id} value={m.url}>
                    {m.altText || m.storageKey}
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-5">
              <label className="block text-[11px] uppercase tracking-[0.15em] text-[#5D554B] mb-1">
                Или загрузить новое фото
              </label>
              <label className="h-10 px-3 border border-[#141414] bg-white text-xs uppercase tracking-[0.14em] flex items-center justify-center gap-2 cursor-pointer hover:bg-[#141414] hover:text-white transition-colors">
                <Upload className="w-3.5 h-3.5" />
                {inlineUploading ? "Загрузка..." : "Загрузить файл"}
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/avif"
                  onChange={handleInlineUpload}
                  className="hidden"
                />
              </label>
            </div>
          </div>

          <div className="flex flex-wrap gap-x-5 gap-y-2.5 pt-1 text-xs sm:text-sm text-[#141414]">
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={isAvailable}
                onChange={(e) => setIsAvailable(e.target.checked)}
                className="w-4 h-4 accent-[#141414]"
              />
              В наличии
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={isHit}
                onChange={(e) => setIsHit(e.target.checked)}
                className="w-4 h-4 accent-[#141414]"
              />
              Хит NOIR
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={isNew}
                onChange={(e) => setIsNew(e.target.checked)}
                className="w-4 h-4 accent-[#141414]"
              />
              Новинка
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={isSeasonal}
                onChange={(e) => setIsSeasonal(e.target.checked)}
                className="w-4 h-4 accent-[#141414]"
              />
              Сезонное
            </label>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="h-11 px-6 bg-[#141414] text-[#F5F2EC] text-xs uppercase tracking-[0.18em] inline-flex items-center gap-2 hover:bg-[#2B2723] disabled:opacity-60 cursor-pointer"
          >
            {editingId ? <Check className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
            {saving ? "Сохранение..." : editingId ? "Сохранить позицию" : "Добавить в меню"}
          </button>
        </form>

        {/* Живой предпросмотр карточки */}
        <div className="xl:col-span-4 bg-[#EFECE6] border border-[#E4DFD5] p-5 space-y-3">
          <div className="text-[10px] uppercase tracking-[0.2em] text-[#7A6F63]">
            Предпросмотр карточки меню
          </div>
          <div className="bg-white border border-[#E4DFD5] overflow-hidden">
            <div className="relative aspect-[4/3] bg-[#EAE5DC]">
              <img
                src={imageUrl}
                alt={name || "Превью позиции"}
                style={{ objectPosition: `${imageFocusX}% ${imageFocusY}%` }}
                className="w-full h-full object-cover"
              />
              <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
                {!isAvailable && (
                  <span className="bg-[#141414]/85 text-white text-[10px] uppercase tracking-[0.14em] px-2.5 py-1">
                    Закончилось
                  </span>
                )}
                {isHit && (
                  <span className="bg-white/95 text-[#141414] text-[10px] uppercase tracking-[0.14em] px-2.5 py-1">
                    Хит
                  </span>
                )}
                {isNew && (
                  <span className="bg-white/95 text-[#141414] text-[10px] uppercase tracking-[0.14em] px-2.5 py-1">
                    New
                  </span>
                )}
              </div>
            </div>
            <div className="p-4">
              <div className="text-[10px] uppercase tracking-[0.16em] text-[#7A6F63]">
                {categoryMap.get(categoryId) ?? "Категория"}
              </div>
              <h3 className="mt-1 font-serif text-xl text-[#141414]">
                {name || "Название напитка"}
              </h3>
              <p className="mt-1.5 text-xs text-[#5D554B] line-clamp-2">
                {shortDescription || "Краткое описание вкусового профиля появится здесь."}
              </p>
              <div className="mt-3 pt-3 border-t border-[#EFECE4] flex items-center justify-between text-xs">
                <span className="font-medium text-[#141414]">
                  {defaultVariant ? `${defaultVariant.priceRub} ₽` : "—"}
                </span>
                <span className="text-[#7A6F63]">{defaultVariant?.label}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Фильтр и таблица существующих позиций */}
      <div className="bg-white border border-[#E4DFD5] p-5 sm:p-6 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-sm">
            <Search className="w-4 h-4 text-[#8A8073] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Поиск по названию или slug..."
              className="w-full h-10 pl-9 pr-3 bg-[#FAF8F4] border border-[#DDD6C9] text-sm"
            />
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <select
              value={filterCat}
              onChange={(e) => setFilterCat(e.target.value)}
              className="h-10 px-3 bg-[#FAF8F4] border border-[#DDD6C9] text-sm"
            >
              <option value="all">Все категории ({products.length})</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>

            <label className="inline-flex items-center gap-2 text-xs text-[#5D554B] cursor-pointer">
              <input
                type="checkbox"
                checked={showArchived}
                onChange={(e) => setShowArchived(e.target.checked)}
                className="w-4 h-4 accent-[#141414]"
              />
              Показывать архив
            </label>
          </div>
        </div>

        <div className="divide-y divide-[#EFECE4]">
          {filteredProducts.map((p) => (
            <div
              key={p.id}
              className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="flex items-center gap-3.5 min-w-0">
                <img
                  src={p.imageUrl}
                  alt={p.name}
                  className="w-14 h-12 object-cover bg-[#EAE5DC] shrink-0"
                />
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-serif text-lg text-[#141414] truncate">{p.name}</span>
                    <span className="text-xs px-2 py-0.5 bg-[#F4F0E8] text-[#5D554B]">
                      {categoryMap.get(p.categoryId) ?? "—"}
                    </span>
                    {!p.isAvailable && (
                      <span className="text-[10px] uppercase tracking-[0.14em] px-2 py-0.5 bg-[#FDF5F3] text-[#7B281B]">
                        Закончилось
                      </span>
                    )}
                    {p.isArchived && (
                      <span className="text-[10px] uppercase tracking-[0.14em] px-2 py-0.5 bg-[#ECE7DD] text-[#6B6257]">
                        Архив
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-[#6B6257] mt-0.5">
                    {p.basePriceRub} ₽ ({p.defaultUnitLabel}) • вариантов: {p.variants.length} •{" "}
                    <span className="font-mono">{p.slug}</span>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => toggleAvailability(p)}
                  className="h-8 px-2.5 border border-[#DDD6C9] bg-[#FAF8F4] text-xs hover:border-[#141414] cursor-pointer"
                >
                  {p.isAvailable ? "Нет в наличии" : "Вернуть"}
                </button>
                <button
                  type="button"
                  onClick={() => loadProductToForm(p)}
                  aria-label={`Редактировать ${p.name}`}
                  className="h-8 px-2.5 border border-[#DDD6C9] bg-white text-xs inline-flex items-center gap-1 hover:border-[#141414] cursor-pointer"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  Изменить
                </button>
                {!p.isArchived && (
                  <button
                    type="button"
                    onClick={() => handleArchiveOrDelete(p, false)}
                    aria-label={`Архивировать ${p.name}`}
                    className="h-8 px-2.5 border border-[#DDD6C9] bg-white text-xs inline-flex items-center gap-1 hover:border-[#141414] cursor-pointer"
                  >
                    <Archive className="w-3.5 h-3.5" />
                    Архив
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => handleArchiveOrDelete(p, true)}
                  aria-label={`Удалить ${p.name}`}
                  className="h-8 w-8 border border-[#E5C9C4] bg-[#FDF5F3] text-[#7B281B] inline-flex items-center justify-center hover:bg-[#F9E7E3] cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
