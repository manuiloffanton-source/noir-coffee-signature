"use client";

import { useState } from "react";
import { Save, Eye } from "lucide-react";
import type { PageContentMap } from "@/lib/db/types";
import type { MediaAssetWithUsage } from "./types";

interface AdminContentTabProps {
  initialContent: PageContentMap;
  media: MediaAssetWithUsage[];
  onRefresh: () => Promise<void>;
  onNotify: (msg: string, isError?: boolean) => void;
}

export function AdminContentTab({
  initialContent,
  media,
  onRefresh,
  onNotify,
}: AdminContentTabProps) {
  const [section, setSection] = useState<"home" | "about" | "contacts">("home");
  const [home, setHome] = useState(initialContent.home);
  const [about, setAbout] = useState(initialContent.about);
  const [contacts, setContacts] = useState(initialContent.contacts);
  const [materialsText, setMaterialsText] = useState(initialContent.about.materials.join("\n"));
  const [saving, setSaving] = useState(false);

  async function savePage(key: "home" | "about" | "contacts") {
    setSaving(true);
    const payload =
      key === "home"
        ? home
        : key === "about"
          ? {
              ...about,
              materials: materialsText
                .split("\n")
                .map((s) => s.trim())
                .filter(Boolean),
            }
          : contacts;

    try {
      const res = await fetch("/api/admin/content", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pageKey: key, content: payload }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        onNotify(data.error ?? "Не удалось сохранить тексты.", true);
      } else {
        onNotify("Контент страницы сохранён и опубликован.");
        await onRefresh();
      }
    } catch {
      onNotify("Ошибка сети при сохранении контента.", true);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white border border-[#E4DFD5] p-4">
        <div className="flex flex-wrap gap-2">
          {(
            [
              { id: "home", label: "Главная страница" },
              { id: "about", label: "О нас и пространство" },
              { id: "contacts", label: "Страница визита" },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setSection(item.id)}
              className={`h-9 px-4 text-xs uppercase tracking-[0.16em] border cursor-pointer transition-colors ${
                section === item.id
                  ? "bg-[#141414] text-[#F5F2EC] border-[#141414]"
                  : "bg-[#FAF8F4] text-[#5D554B] border-[#DDD6C9] hover:border-[#141414]"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <a
          href={section === "home" ? "/" : `/${section}`}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.16em] text-[#5D554B] hover:text-[#141414]"
        >
          <Eye className="w-3.5 h-3.5" />
          Открыть страницу
        </a>
      </div>

      {section === "home" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7 bg-white border border-[#E4DFD5] p-5 sm:p-6 space-y-4">
            <h2 className="font-serif text-2xl text-[#141414]">Первый экран и второй акт</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] uppercase tracking-[0.15em] text-[#5D554B] mb-1">
                  Eyebrow Hero
                </label>
                <input
                  value={home.heroEyebrow}
                  onChange={(e) => setHome({ ...home, heroEyebrow: e.target.value })}
                  className="w-full h-10 px-3 bg-[#FAF8F4] border border-[#DDD6C9] text-sm"
                />
              </div>
              <div>
                <label className="block text-[11px] uppercase tracking-[0.15em] text-[#5D554B] mb-1">
                  Кнопка Hero
                </label>
                <input
                  value={home.heroCtaLabel}
                  onChange={(e) => setHome({ ...home, heroCtaLabel: e.target.value })}
                  className="w-full h-10 px-3 bg-[#FAF8F4] border border-[#DDD6C9] text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] uppercase tracking-[0.15em] text-[#5D554B] mb-1">
                  Заголовок Hero (строка 1)
                </label>
                <input
                  value={home.heroTitleLine1}
                  onChange={(e) => setHome({ ...home, heroTitleLine1: e.target.value })}
                  className="w-full h-10 px-3 bg-[#FAF8F4] border border-[#DDD6C9] text-sm"
                />
              </div>
              <div>
                <label className="block text-[11px] uppercase tracking-[0.15em] text-[#5D554B] mb-1">
                  Заголовок Hero (строка 2, курсив)
                </label>
                <input
                  value={home.heroTitleLine2}
                  onChange={(e) => setHome({ ...home, heroTitleLine2: e.target.value })}
                  className="w-full h-10 px-3 bg-[#FAF8F4] border border-[#DDD6C9] text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] uppercase tracking-[0.15em] text-[#5D554B] mb-1">
                Подзаголовок Hero
              </label>
              <input
                value={home.heroSubtitle}
                onChange={(e) => setHome({ ...home, heroSubtitle: e.target.value })}
                className="w-full h-10 px-3 bg-[#FAF8F4] border border-[#DDD6C9] text-sm"
              />
            </div>

            <div className="pt-3 border-t border-[#EFECE4] grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] uppercase tracking-[0.15em] text-[#5D554B] mb-1">
                  Второй акт (строка 1)
                </label>
                <input
                  value={home.storyTitleLine1}
                  onChange={(e) => setHome({ ...home, storyTitleLine1: e.target.value })}
                  className="w-full h-10 px-3 bg-[#FAF8F4] border border-[#DDD6C9] text-sm"
                />
              </div>
              <div>
                <label className="block text-[11px] uppercase tracking-[0.15em] text-[#5D554B] mb-1">
                  Второй акт (строка 2)
                </label>
                <input
                  value={home.storyTitleLine2}
                  onChange={(e) => setHome({ ...home, storyTitleLine2: e.target.value })}
                  className="w-full h-10 px-3 bg-[#FAF8F4] border border-[#DDD6C9] text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] uppercase tracking-[0.15em] text-[#5D554B] mb-1">
                Приглашение (заголовок)
              </label>
              <input
                value={home.invitationTitle}
                onChange={(e) => setHome({ ...home, invitationTitle: e.target.value })}
                className="w-full h-10 px-3 bg-[#FAF8F4] border border-[#DDD6C9] text-sm"
              />
            </div>

            <div>
              <label className="block text-[11px] uppercase tracking-[0.15em] text-[#5D554B] mb-1">
                Приглашение (описание)
              </label>
              <textarea
                rows={3}
                value={home.invitationDescription}
                onChange={(e) => setHome({ ...home, invitationDescription: e.target.value })}
                className="w-full p-3 bg-[#FAF8F4] border border-[#DDD6C9] text-sm"
              />
            </div>

            <button
              type="button"
              disabled={saving}
              onClick={() => savePage("home")}
              className="h-11 px-6 bg-[#141414] text-[#F5F2EC] text-xs uppercase tracking-[0.18em] inline-flex items-center gap-2 hover:bg-[#2B2723] cursor-pointer"
            >
              <Save className="w-4 h-4" />
              {saving ? "Сохранение..." : "Сохранить главную"}
            </button>
          </div>

          <div className="lg:col-span-5 bg-[#EFECE6] border border-[#E4DFD5] p-6 space-y-3">
            <div className="text-[10px] uppercase tracking-[0.2em] text-[#7A6F63]">
              Предпросмотр Hero и приглашения
            </div>
            <div className="bg-[#F6F3ED] border border-[#DFD8CA] p-5">
              <div className="text-[10px] uppercase tracking-[0.22em] text-[#7A6F63]">
                — {home.heroEyebrow}
              </div>
              <div className="mt-2 font-serif text-3xl text-[#141414] leading-[1.02]">
                <div>{home.heroTitleLine1}</div>
                <div className="italic">{home.heroTitleLine2}</div>
              </div>
              <p className="mt-3 text-xs text-[#5D554B]">{home.heroSubtitle}</p>
              <div className="mt-4 inline-block px-4 py-2 bg-[#141414] text-[#F5F2EC] text-[10px] uppercase tracking-[0.18em]">
                {home.heroCtaLabel} →
              </div>
            </div>

            <div className="bg-white border border-[#DFD8CA] p-5">
              <div className="font-serif text-2xl text-[#141414]">{home.invitationTitle}</div>
              <p className="mt-2 text-xs text-[#5D554B] leading-relaxed">
                {home.invitationDescription}
              </p>
            </div>
          </div>
        </div>
      )}

      {section === "about" && (
        <div className="bg-white border border-[#E4DFD5] p-5 sm:p-6 space-y-4 max-w-3xl">
          <h2 className="font-serif text-2xl text-[#141414]">Страница «О нас и пространство»</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] uppercase tracking-[0.15em] text-[#5D554B] mb-1">
                Заголовок (строка 1)
              </label>
              <input
                value={about.titleLine1}
                onChange={(e) => setAbout({ ...about, titleLine1: e.target.value })}
                className="w-full h-10 px-3 bg-[#FAF8F4] border border-[#DDD6C9] text-sm"
              />
            </div>
            <div>
              <label className="block text-[11px] uppercase tracking-[0.15em] text-[#5D554B] mb-1">
                Заголовок (строка 2)
              </label>
              <input
                value={about.titleLine2}
                onChange={(e) => setAbout({ ...about, titleLine2: e.target.value })}
                className="w-full h-10 px-3 bg-[#FAF8F4] border border-[#DDD6C9] text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] uppercase tracking-[0.15em] text-[#5D554B] mb-1">
              Лид-абзац
            </label>
            <textarea
              rows={2}
              value={about.lead}
              onChange={(e) => setAbout({ ...about, lead: e.target.value })}
              className="w-full p-3 bg-[#FAF8F4] border border-[#DDD6C9] text-sm"
            />
          </div>

          <div>
            <label className="block text-[11px] uppercase tracking-[0.15em] text-[#5D554B] mb-1">
              Философия вкуса
            </label>
            <textarea
              rows={3}
              value={about.philosophyText}
              onChange={(e) => setAbout({ ...about, philosophyText: e.target.value })}
              className="w-full p-3 bg-[#FAF8F4] border border-[#DDD6C9] text-sm"
            />
          </div>

          <div>
            <label className="block text-[11px] uppercase tracking-[0.15em] text-[#5D554B] mb-1">
              История обжарки и сервиса
            </label>
            <textarea
              rows={3}
              value={about.storyText}
              onChange={(e) => setAbout({ ...about, storyText: e.target.value })}
              className="w-full p-3 bg-[#FAF8F4] border border-[#DDD6C9] text-sm"
            />
          </div>

          <div>
            <label className="block text-[11px] uppercase tracking-[0.15em] text-[#5D554B] mb-1">
              Материалы интерьера (каждый с новой строки)
            </label>
            <textarea
              rows={4}
              value={materialsText}
              onChange={(e) => setMaterialsText(e.target.value)}
              className="w-full p-3 bg-[#FAF8F4] border border-[#DDD6C9] text-sm"
            />
          </div>

          <button
            type="button"
            disabled={saving}
            onClick={() => savePage("about")}
            className="h-11 px-6 bg-[#141414] text-[#F5F2EC] text-xs uppercase tracking-[0.18em] inline-flex items-center gap-2 hover:bg-[#2B2723] cursor-pointer"
          >
            <Save className="w-4 h-4" />
            {saving ? "Сохранение..." : "Сохранить «О нас»"}
          </button>
        </div>
      )}

      {section === "contacts" && (
        <div className="bg-white border border-[#E4DFD5] p-5 sm:p-6 space-y-4 max-w-3xl">
          <h2 className="font-serif text-2xl text-[#141414]">Тексты страницы визита</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] uppercase tracking-[0.15em] text-[#5D554B] mb-1">
                Заголовок (строка 1)
              </label>
              <input
                value={contacts.titleLine1}
                onChange={(e) => setContacts({ ...contacts, titleLine1: e.target.value })}
                className="w-full h-10 px-3 bg-[#FAF8F4] border border-[#DDD6C9] text-sm"
              />
            </div>
            <div>
              <label className="block text-[11px] uppercase tracking-[0.15em] text-[#5D554B] mb-1">
                Заголовок (строка 2)
              </label>
              <input
                value={contacts.titleLine2}
                onChange={(e) => setContacts({ ...contacts, titleLine2: e.target.value })}
                className="w-full h-10 px-3 bg-[#FAF8F4] border border-[#DDD6C9] text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] uppercase tracking-[0.15em] text-[#5D554B] mb-1">
              Подзаголовок
            </label>
            <textarea
              rows={2}
              value={contacts.lead}
              onChange={(e) => setContacts({ ...contacts, lead: e.target.value })}
              className="w-full p-3 bg-[#FAF8F4] border border-[#DDD6C9] text-sm"
            />
          </div>

          <div>
            <label className="block text-[11px] uppercase tracking-[0.15em] text-[#5D554B] mb-1">
              Фотография интерьера
            </label>
            <select
              value={contacts.interiorImageUrl}
              onChange={(e) =>
                setContacts({ ...contacts, interiorImageUrl: e.target.value })
              }
              className="w-full h-10 px-3 bg-[#FAF8F4] border border-[#DDD6C9] text-sm"
            >
              {media.map((m) => (
                <option key={m.id} value={m.url}>
                  {m.altText || m.storageKey}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] uppercase tracking-[0.15em] text-[#5D554B] mb-1">
              Текст демо-уведомления (показывается, пока активны демо-контакты)
            </label>
            <input
              value={contacts.demoNotice}
              onChange={(e) => setContacts({ ...contacts, demoNotice: e.target.value })}
              className="w-full h-10 px-3 bg-[#FAF8F4] border border-[#DDD6C9] text-sm"
            />
          </div>

          <button
            type="button"
            disabled={saving}
            onClick={() => savePage("contacts")}
            className="h-11 px-6 bg-[#141414] text-[#F5F2EC] text-xs uppercase tracking-[0.18em] inline-flex items-center gap-2 hover:bg-[#2B2723] cursor-pointer"
          >
            <Save className="w-4 h-4" />
            {saving ? "Сохранение..." : "Сохранить страницу визита"}
          </button>
        </div>
      )}
    </div>
  );
}
