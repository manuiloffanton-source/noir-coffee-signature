"use client";

import { useState } from "react";
import { Save, KeyRound, LogOut, Download, RotateCcw } from "lucide-react";
import { adminApiRequest } from "@/lib/adminClientApi";
import {
  exportStaticCmsJson,
  IS_STATIC_EXPORT,
  resetStaticCmsStore,
} from "@/lib/staticCmsStore";
import type { SiteSettingsRecord } from "@/lib/db/types";

interface AdminSettingsTabProps {
  initialSettings: SiteSettingsRecord;
  onRefresh: () => Promise<void>;
  onNotify: (msg: string, isError?: boolean) => void;
  onLogout: () => Promise<void>;
}

export function AdminSettingsTab({
  initialSettings,
  onRefresh,
  onNotify,
  onLogout,
}: AdminSettingsTabProps) {
  const [settings, setSettings] = useState(initialSettings);
  const [savingSettings, setSavingSettings] = useState(false);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [savingPassword, setSavingPassword] = useState(false);

  async function handleSaveSettings(e: React.FormEvent) {
    e.preventDefault();
    setSavingSettings(true);
    try {
      const res = await adminApiRequest("/api/admin/settings", {
        method: "PUT",
        body: settings,
      });
      const data = res.data as { error?: string };
      if (!res.ok) {
        onNotify(data.error ?? "Проверьте корректность полей.", true);
      } else {
        onNotify("Настройки кофейни сохранены.");
        await onRefresh();
      }
    } catch {
      onNotify("Ошибка сети при сохранении настроек.", true);
    } finally {
      setSavingSettings(false);
    }
  }

  async function handleChangePassword(e: React.FormEvent) {
    e.preventDefault();
    setSavingPassword(true);
    try {
      const res = await adminApiRequest("/api/admin/settings", {
        method: "PATCH",
        body: { currentPassword, newPassword },
      });
      const data = res.data as { error?: string };
      if (!res.ok) {
        onNotify(data.error ?? "Не удалось сменить пароль.", true);
      } else {
        setCurrentPassword("");
        setNewPassword("");
        onNotify("Пароль администратора обновлён.");
      }
    } catch {
      onNotify("Сетевая ошибка при смене пароля.", true);
    } finally {
      setSavingPassword(false);
    }
  }

  function handleExportJson() {
    const json = exportStaticCmsJson();
    const blob = new Blob([json], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `noir-cms-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    onNotify("Резервная копия данных CMS скачана в JSON.");
  }

  async function handleResetStatic() {
    resetStaticCmsStore();
    await onRefresh();
    onNotify("Данные браузерной CMS сброшены к исходному каталогу NOIR.");
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <form
        onSubmit={handleSaveSettings}
        className="lg:col-span-7 bg-white border border-[#E4DFD5] p-5 sm:p-6 space-y-4"
      >
        <h2 className="font-serif text-2xl text-[#141414]">Контакты, часы и часовой пояс</h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-[11px] uppercase tracking-[0.15em] text-[#5D554B] mb-1">
              Бренд
            </label>
            <input
              required
              value={settings.brandName}
              onChange={(e) => setSettings({ ...settings, brandName: e.target.value })}
              className="w-full h-10 px-3 bg-[#FAF8F4] border border-[#DDD6C9] text-sm"
            />
          </div>
          <div>
            <label className="block text-[11px] uppercase tracking-[0.15em] text-[#5D554B] mb-1">
              Часовой пояс (IANA)
            </label>
            <input
              required
              value={settings.timezone}
              onChange={(e) => setSettings({ ...settings, timezone: e.target.value })}
              placeholder="Europe/Moscow"
              className="w-full h-10 px-3 bg-[#FAF8F4] border border-[#DDD6C9] text-sm font-mono"
            />
          </div>
        </div>

        <div>
          <label className="block text-[11px] uppercase tracking-[0.15em] text-[#5D554B] mb-1">
            Адрес кофейни
          </label>
          <input
            required
            value={settings.address}
            onChange={(e) => setSettings({ ...settings, address: e.target.value })}
            className="w-full h-10 px-3 bg-[#FAF8F4] border border-[#DDD6C9] text-sm"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-[11px] uppercase tracking-[0.15em] text-[#5D554B] mb-1">
              Часы работы
            </label>
            <input
              required
              value={settings.hours}
              onChange={(e) => setSettings({ ...settings, hours: e.target.value })}
              className="w-full h-10 px-3 bg-[#FAF8F4] border border-[#DDD6C9] text-sm"
            />
          </div>
          <div>
            <label className="block text-[11px] uppercase tracking-[0.15em] text-[#5D554B] mb-1">
              Телефон
            </label>
            <input
              required
              value={settings.phone}
              onChange={(e) => setSettings({ ...settings, phone: e.target.value })}
              className="w-full h-10 px-3 bg-[#FAF8F4] border border-[#DDD6C9] text-sm"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-[11px] uppercase tracking-[0.15em] text-[#5D554B] mb-1">
              Публичный Email
            </label>
            <input
              required
              type="email"
              value={settings.email}
              onChange={(e) => setSettings({ ...settings, email: e.target.value })}
              className="w-full h-10 px-3 bg-[#FAF8F4] border border-[#DDD6C9] text-sm"
            />
          </div>
          <div>
            <label className="block text-[11px] uppercase tracking-[0.15em] text-[#5D554B] mb-1">
              Ссылка маршрута (Карты)
            </label>
            <input
              required
              value={settings.routeUrl}
              onChange={(e) => setSettings({ ...settings, routeUrl: e.target.value })}
              className="w-full h-10 px-3 bg-[#FAF8F4] border border-[#DDD6C9] text-sm"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-[11px] uppercase tracking-[0.15em] text-[#5D554B] mb-1">
              Instagram URL
            </label>
            <input
              value={settings.instagramUrl}
              onChange={(e) => setSettings({ ...settings, instagramUrl: e.target.value })}
              className="w-full h-10 px-3 bg-[#FAF8F4] border border-[#DDD6C9] text-sm"
            />
          </div>
          <div>
            <label className="block text-[11px] uppercase tracking-[0.15em] text-[#5D554B] mb-1">
              Telegram URL
            </label>
            <input
              value={settings.telegramUrl}
              onChange={(e) => setSettings({ ...settings, telegramUrl: e.target.value })}
              className="w-full h-10 px-3 bg-[#FAF8F4] border border-[#DDD6C9] text-sm"
            />
          </div>
        </div>

        <label className="flex items-start gap-2.5 pt-2 text-xs sm:text-sm text-[#141414] cursor-pointer">
          <input
            type="checkbox"
            checked={settings.isDemoContacts}
            onChange={(e) => setSettings({ ...settings, isDemoContacts: e.target.checked })}
            className="w-4 h-4 mt-0.5 accent-[#141414]"
          />
          <span>
            Помечать контакты как демонстрационные (на странице /contacts и в админке выводится явное предупреждение, пока вы не заполните реальный адрес).
          </span>
        </label>

        <button
          type="submit"
          disabled={savingSettings}
          className="h-11 px-6 bg-[#141414] text-[#F5F2EC] text-xs uppercase tracking-[0.18em] inline-flex items-center gap-2 hover:bg-[#2B2723] cursor-pointer"
        >
          <Save className="w-4 h-4" />
          {savingSettings ? "Сохранение..." : "Сохранить настройки"}
        </button>
      </form>

      <div className="lg:col-span-5 space-y-6">
        {IS_STATIC_EXPORT ? (
          <div className="bg-white border border-[#E4DFD5] p-5 sm:p-6 space-y-4">
            <h2 className="font-serif text-2xl text-[#141414]">
              Хранилище браузера (GitHub Pages)
            </h2>
            <p className="text-xs sm:text-sm text-[#5D554B] leading-relaxed">
              На GitHub Pages все правки меню, акций, фотографий и текстов сохраняются мгновенно
              в <code className="font-mono text-xs">localStorage</code> этого браузера. Вы можете
              скачать резервную копию JSON или сбросить каталог к базовому состоянию.
            </p>
            <div className="flex flex-col sm:flex-row gap-2.5">
              <button
                type="button"
                onClick={handleExportJson}
                className="flex-1 h-10 px-4 border border-[#141414] bg-white text-[#141414] text-xs uppercase tracking-[0.14em] inline-flex items-center justify-center gap-2 hover:bg-[#141414] hover:text-white transition-colors cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                Экспорт JSON
              </button>
              <button
                type="button"
                onClick={handleResetStatic}
                className="flex-1 h-10 px-4 border border-[#DDD6C9] bg-[#FAF8F4] text-[#5D554B] text-xs uppercase tracking-[0.14em] inline-flex items-center justify-center gap-2 hover:border-[#141414] hover:text-[#141414] transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Сбросить базу
              </button>
            </div>
          </div>
        ) : (
        <form
          onSubmit={handleChangePassword}
          className="bg-white border border-[#E4DFD5] p-5 sm:p-6 space-y-4"
        >
          <div className="flex items-center gap-2 text-[#141414]">
            <KeyRound className="w-4 h-4" />
            <h2 className="font-serif text-2xl">Безопасность и пароль</h2>
          </div>

          <div>
            <label className="block text-[11px] uppercase tracking-[0.15em] text-[#5D554B] mb-1">
              Текущий пароль
            </label>
            <input
              type="password"
              required
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="w-full h-10 px-3 bg-[#FAF8F4] border border-[#DDD6C9] text-sm"
            />
          </div>

          <div>
            <label className="block text-[11px] uppercase tracking-[0.15em] text-[#5D554B] mb-1">
              Новый пароль (от 8 символов)
            </label>
            <input
              type="password"
              required
              minLength={8}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="w-full h-10 px-3 bg-[#FAF8F4] border border-[#DDD6C9] text-sm"
            />
          </div>

          <button
            type="submit"
            disabled={savingPassword}
            className="w-full h-10 border border-[#141414] bg-white text-[#141414] text-xs uppercase tracking-[0.16em] hover:bg-[#141414] hover:text-white transition-colors cursor-pointer"
          >
            {savingPassword ? "Обновление..." : "Обновить пароль"}
          </button>
        </form>
        )}

        <div className="bg-white border border-[#E4DFD5] p-5 sm:p-6 flex items-center justify-between gap-3">
          <div>
            <div className="font-serif text-xl text-[#141414]">Сессия администратора</div>
            <p className="text-xs text-[#5D554B]">Завершить работу на этом устройстве</p>
          </div>
          <button
            type="button"
            onClick={onLogout}
            className="h-10 px-4 border border-[#E5C9C4] bg-[#FDF5F3] text-[#7B281B] text-xs uppercase tracking-[0.14em] inline-flex items-center gap-2 hover:bg-[#F9E7E3] cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            Выйти
          </button>
        </div>
      </div>
    </div>
  );
}
