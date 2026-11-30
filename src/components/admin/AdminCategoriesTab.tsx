"use client";

import { useState } from "react";
import { Eye, EyeOff, Plus, Trash2, Edit3, Check, AlertCircle } from "lucide-react";
import { slugifyRu } from "@/lib/slugify";
import type { CategoryWithCount, MediaAssetWithUsage } from "./types";

interface AdminCategoriesTabProps {
  categories: CategoryWithCount[];
  media: MediaAssetWithUsage[];
  onRefresh: () => Promise<void>;
  onNotify: (msg: string, isError?: boolean) => void;
}

export function AdminCategoriesTab({
  categories,
  media,
  onRefresh,
  onNotify,
}: AdminCategoriesTabProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [description, setDescription] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [displayOrder, setDisplayOrder] = useState(categories.length + 1);
  const [isVisible, setIsVisible] = useState(true);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const [conflictDeleteId, setConflictDeleteId] = useState<string | null>(null);
  const [conflictMessage, setConflictMessage] = useState<string | null>(null);
  const [reassignTargetId, setReassignTargetId] = useState<string>("");

  function resetForm() {
    setEditingId(null);
    setName("");
    setSlug("");
    setDescription("");
    setImageUrl("");
    setDisplayOrder(categories.length + 1);
    setIsVisible(true);
    setFormError(null);
  }

  function startEdit(cat: CategoryWithCount) {
    setEditingId(cat.id);
    setName(cat.name);
    setSlug(cat.slug);
    setDescription(cat.description);
    setImageUrl(cat.imageUrl);
    setDisplayOrder(cat.displayOrder);
    setIsVisible(cat.isVisible);
    setFormError(null);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);
    setSaving(true);
    const payload = {
      name: name.trim(),
      slug: (slug || slugifyRu(name)).trim(),
      description: description.trim(),
      imageUrl: imageUrl.trim(),
      displayOrder: Number(displayOrder) || 0,
      isVisible,
    };

    try {
      const res = await fetch(
        editingId ? `/api/admin/categories/${editingId}` : "/api/admin/categories",
        {
          method: editingId ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        }
      );
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setFormError(data.error ?? "Не удалось сохранить категорию.");
        setSaving(false);
        return;
      }
      onNotify(editingId ? "Категория обновлена." : "Категория создана.");
      resetForm();
      await onRefresh();
    } catch {
      setFormError("Сетевая ошибка при сохранении.");
    } finally {
      setSaving(false);
    }
  }

  async function toggleVisibility(cat: CategoryWithCount) {
    const res = await fetch(`/api/admin/categories/${cat.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isVisible: !cat.isVisible }),
    });
    if (res.ok) {
      onNotify(cat.isVisible ? "Категория скрыта с витрины." : "Категория снова видна.");
      await onRefresh();
    } else {
      onNotify("Ошибка обновления видимости.", true);
    }
  }

  async function handleDelete(catId: string, reassignTo?: string) {
    const query = reassignTo ? `?reassignTo=${encodeURIComponent(reassignTo)}` : "";
    const res = await fetch(`/api/admin/categories/${catId}${query}`, {
      method: "DELETE",
    });
    const data = (await res.json()) as { error?: string; productsCount?: number };
    if (res.status === 409) {
      setConflictDeleteId(catId);
      setConflictMessage(
        data.error ?? "В категории есть позиции. Выберите категорию для переноса товаров."
      );
      const fallback = categories.find((c) => c.id !== catId);
      setReassignTargetId(fallback?.id ?? "");
      return;
    }
    if (!res.ok) {
      onNotify(data.error ?? "Не удалось удалить категорию.", true);
      return;
    }
    setConflictDeleteId(null);
    setConflictMessage(null);
    onNotify("Категория удалена.");
    await onRefresh();
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <div className="lg:col-span-5 bg-white border border-[#E4DFD5] p-5 sm:p-6">
        <div className="flex items-center justify-between gap-2 pb-4 border-b border-[#EFECE4]">
          <h2 className="font-serif text-2xl text-[#141414]">
            {editingId ? "Редактировать категорию" : "Новая категория"}
          </h2>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="text-xs underline underline-offset-4 text-[#5D554B] hover:text-[#141414] cursor-pointer"
            >
              Сбросить
            </button>
          )}
        </div>

        {formError && (
          <div className="mt-4 flex items-start gap-2 border border-[#8E3B2E]/30 bg-[#FDF5F3] p-3 text-xs text-[#7B281B]">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{formError}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div>
            <label className="block text-[11px] uppercase tracking-[0.16em] text-[#5D554B] mb-1.5">
              Название
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (!editingId) setSlug(slugifyRu(e.target.value));
              }}
              placeholder="Сезонная коллекция"
              className="w-full h-10 px-3 bg-[#FAF8F4] border border-[#DDD6C9] text-sm"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] uppercase tracking-[0.16em] text-[#5D554B] mb-1.5">
                Slug (латиница)
              </label>
              <input
                type="text"
                required
                value={slug}
                onChange={(e) => setSlug(e.target.value.toLowerCase())}
                placeholder="seasonal-drop"
                className="w-full h-10 px-3 bg-[#FAF8F4] border border-[#DDD6C9] text-sm font-mono"
              />
            </div>
            <div>
              <label className="block text-[11px] uppercase tracking-[0.16em] text-[#5D554B] mb-1.5">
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
            <label className="block text-[11px] uppercase tracking-[0.16em] text-[#5D554B] mb-1.5">
              Описание
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Короткое описание для раздела меню"
              className="w-full p-3 bg-[#FAF8F4] border border-[#DDD6C9] text-sm"
            />
          </div>

          <div>
            <label className="block text-[11px] uppercase tracking-[0.16em] text-[#5D554B] mb-1.5">
              Обложка категории (опционально)
            </label>
            <select
              value={imageUrl}
              onChange={(e) => setImageUrl(e.target.value)}
              className="w-full h-10 px-3 bg-[#FAF8F4] border border-[#DDD6C9] text-sm"
            >
              <option value="">Без отдельной обложки</option>
              {media.map((m) => (
                <option key={m.id} value={m.url}>
                  {m.altText || m.storageKey}
                </option>
              ))}
            </select>
          </div>

          <label className="flex items-center gap-2.5 text-sm text-[#141414] cursor-pointer">
            <input
              type="checkbox"
              checked={isVisible}
              onChange={(e) => setIsVisible(e.target.checked)}
              className="w-4 h-4 accent-[#141414]"
            />
            Показывать категорию в публичном меню
          </label>

          <button
            type="submit"
            disabled={saving}
            className="w-full h-11 bg-[#141414] text-[#F5F2EC] text-xs uppercase tracking-[0.18em] flex items-center justify-center gap-2 hover:bg-[#2B2723] disabled:opacity-60 cursor-pointer"
          >
            {editingId ? <Check className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
            {saving ? "Сохранение..." : editingId ? "Сохранить изменения" : "Создать категорию"}
          </button>
        </form>
      </div>

      <div className="lg:col-span-7 space-y-3">
        {conflictDeleteId && (
          <div className="border border-[#B67A2E] bg-[#FDF7EC] p-4 space-y-3">
            <div className="text-sm font-medium text-[#5A390E]">{conflictMessage}</div>
            <div className="flex flex-col sm:flex-row gap-2 sm:items-center">
              <select
                value={reassignTargetId}
                onChange={(e) => setReassignTargetId(e.target.value)}
                className="h-10 px-3 bg-white border border-[#D8C6A8] text-sm flex-1"
              >
                {categories
                  .filter((c) => c.id !== conflictDeleteId)
                  .map((c) => (
                    <option key={c.id} value={c.id}>
                      Перенести в: {c.name}
                    </option>
                  ))}
              </select>
              <button
                type="button"
                disabled={!reassignTargetId}
                onClick={() => handleDelete(conflictDeleteId, reassignTargetId)}
                className="h-10 px-4 bg-[#7B281B] text-white text-xs uppercase tracking-[0.14em] cursor-pointer"
              >
                Перенести и удалить
              </button>
              <button
                type="button"
                onClick={() => setConflictDeleteId(null)}
                className="h-10 px-3 border border-[#D8C6A8] bg-white text-xs cursor-pointer"
              >
                Отмена
              </button>
            </div>
          </div>
        )}

        <div className="bg-white border border-[#E4DFD5] divide-y divide-[#EFECE4]">
          {categories.map((cat) => (
            <div
              key={cat.id}
              className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-mono text-[#8A8073]">#{cat.displayOrder}</span>
                  <h3 className="font-serif text-xl text-[#141414]">{cat.name}</h3>
                  <span className="text-xs px-2 py-0.5 bg-[#F4F0E8] text-[#5D554B]">
                    {cat.productsCount} поз.
                  </span>
                  {!cat.isVisible && (
                    <span className="text-[11px] uppercase tracking-[0.14em] px-2 py-0.5 bg-[#ECE7DD] text-[#6B6257]">
                      Скрыта
                    </span>
                  )}
                </div>
                <p className="mt-1 text-xs text-[#6B6257] truncate">
                  slug: <span className="font-mono">{cat.slug}</span>
                  {cat.description ? ` • ${cat.description}` : ""}
                </p>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => toggleVisibility(cat)}
                  aria-label={cat.isVisible ? "Скрыть категорию" : "Показать категорию"}
                  className="h-9 px-3 border border-[#DDD6C9] bg-[#FAF8F4] text-xs inline-flex items-center gap-1.5 hover:border-[#141414] cursor-pointer"
                >
                  {cat.isVisible ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  {cat.isVisible ? "Скрыть" : "Показать"}
                </button>
                <button
                  type="button"
                  onClick={() => startEdit(cat)}
                  aria-label="Редактировать"
                  className="h-9 w-9 border border-[#DDD6C9] bg-white inline-flex items-center justify-center hover:border-[#141414] cursor-pointer"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(cat.id)}
                  aria-label="Удалить"
                  className="h-9 w-9 border border-[#E5C9C4] bg-[#FDF5F3] text-[#7B281B] inline-flex items-center justify-center hover:bg-[#F9E7E3] cursor-pointer"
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
