"use client";

import { IS_STATIC_EXPORT } from "@/lib/staticCmsStore";
import type { AdminAuditLogRecord } from "@/lib/db/types";
import type { AdminOverviewStats, AdminSessionInfo } from "./types";

interface AdminOverviewTabProps {
  dbDriver: "sqlite" | "supabase";
  stats: AdminOverviewStats;
  auditLogs: AdminAuditLogRecord[];
  adminUser: Pick<AdminSessionInfo, "email" | "role">;
  onNavigateTab: (
    tab:
      | "menu"
      | "categories"
      | "promotions"
      | "media"
      | "content"
      | "settings",
  ) => void;
}

export function AdminOverviewTab({
  dbDriver,
  stats,
  auditLogs,
  adminUser,
  onNavigateTab,
}: AdminOverviewTabProps) {
  const cards = [
    {
      label: "Активных позиций меню",
      value: `${stats.availableProducts} / ${stats.totalProducts}`,
      note:
        stats.archivedProducts > 0
          ? `В архиве: ${stats.archivedProducts}`
          : "Все в актуальном меню",
      action: () => onNavigateTab("menu"),
      actionLabel: "Открыть меню",
    },
    {
      label: "Категории каталога",
      value: String(stats.categoriesCount),
      note: `Видимых на витрине: ${stats.visibleCategoriesCount}`,
      action: () => onNavigateTab("categories"),
      actionLabel: "Категории",
    },
    {
      label: "Активные акции сейчас",
      value: String(stats.activePromotionsCount),
      note: "Рассчитываются по времени кофейни",
      action: () => onNavigateTab("promotions"),
      actionLabel: "Управлять акциями",
    },
    {
      label: "Медиатека изображений",
      value: String(stats.mediaCount),
      note: "Локальные WebP + загруженные файлы",
      action: () => onNavigateTab("media"),
      actionLabel: "Медиатека",
    },
  ];

  return (
    <div className="space-y-6">
      {/* Тёмная эспрессо-шапка обзора в стилистике сайта */}
      <div className="flex flex-col justify-between gap-5 rounded-[26px] border border-[#161210]/10 bg-[#161210] p-6 text-[#F6F1E9] sm:flex-row sm:items-center sm:p-8">
        <div>
          <p className="font-sans text-[10.5px] uppercase tracking-[0.24em] text-[#D7C3AE]">
            Состояние системы · NOIR CMS
          </p>
          <h2 className="mt-2 font-serif text-2xl font-light text-[#F6F1E9] sm:text-3xl">
            Добро пожаловать, {adminUser.email}
          </h2>
          <p className="mt-2 font-sans text-xs text-[#E6DDD1]/80 sm:text-sm">
            Роль:{" "}
            <strong className="font-medium text-[#F6F1E9]">
              {adminUser.role}
            </strong>{" "}
            · Источник данных:{" "}
            <strong className="font-medium text-[#F6F1E9]">
              {IS_STATIC_EXPORT
                ? "Локальное хранилище браузера (GitHub Pages CMS)"
                : dbDriver === "supabase"
                  ? "Supabase PostgreSQL"
                  : "Встроенная SQLite (data/noir.sqlite)"}
            </strong>
          </p>
        </div>

        {stats.isDemoContacts && (
          <button
            type="button"
            onClick={() => onNavigateTab("settings")}
            className="cursor-pointer rounded-2xl border border-[#D7C3AE]/35 bg-[#221C18] px-5 py-3 text-left text-xs text-[#E6DDD1] transition-colors hover:border-[#D7C3AE] hover:bg-[#2B231E] sm:text-right"
          >
            <div className="font-sans text-[10px] font-medium uppercase tracking-[0.18em] text-[#D7C3AE]">
              Демо-контакты активны
            </div>
            <div className="mt-0.5 text-[#F6F1E9]">
              Обновите адрес и телефон в «Настройках»
            </div>
          </button>
        )}
      </div>

      {/* 4 карточки показателей */}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((card) => (
          <div
            key={card.label}
            className="flex flex-col justify-between rounded-[22px] border border-[#161210]/10 bg-[#FAF6F0] p-6 transition-colors hover:border-[#8C745D]/45"
          >
            <div>
              <p className="font-sans text-[10.5px] uppercase tracking-[0.2em] text-[#7A624B]">
                {card.label}
              </p>
              <div className="mt-2.5 font-serif text-4xl font-light text-[#161210]">
                {card.value}
              </div>
              <p className="mt-2 font-sans text-xs leading-relaxed text-[#5C534B]">
                {card.note}
              </p>
            </div>
            <button
              type="button"
              onClick={card.action}
              className="mt-5 cursor-pointer border-t border-[#161210]/10 pt-3.5 text-left font-sans text-[11px] font-medium uppercase tracking-[0.18em] text-[#161210] transition-colors hover:text-[#7A624B]"
            >
              {card.actionLabel} →
            </button>
          </div>
        ))}
      </div>

      {/* Журнал изменений */}
      <div className="rounded-[24px] border border-[#161210]/10 bg-[#FAF6F0] p-6 sm:p-7">
        <div className="flex items-center justify-between gap-3 border-b border-[#161210]/10 pb-4">
          <div>
            <h3 className="font-serif text-xl font-light text-[#161210] sm:text-2xl">
              Журнал изменений CMS
            </h3>
            <p className="mt-0.5 font-sans text-xs text-[#5C534B]">
              Реальные действия администраторов (последние {auditLogs.length})
            </p>
          </div>
        </div>

        {auditLogs.length === 0 ? (
          <p className="py-6 font-sans text-sm text-[#5C534B]">
            Журнал пока пуст — внесите первое изменение в меню или настройках.
          </p>
        ) : (
          <div className="mt-2 divide-y divide-[#161210]/8">
            {auditLogs.map((log) => (
              <div
                key={log.id}
                className="flex flex-col justify-between gap-1.5 py-3.5 text-xs sm:flex-row sm:items-center sm:text-sm"
              >
                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                  <span className="rounded-full bg-[#EFE8DC] px-3 py-0.5 font-mono text-[11px] text-[#161210]">
                    {log.action}
                  </span>
                  <span className="text-[#4F4740]">
                    {log.entityType}
                    {log.entityId ? ` #${log.entityId.slice(0, 8)}` : ""}
                  </span>
                  <span className="text-[#7D7369]">· {log.actorEmail}</span>
                </div>
                <span className="shrink-0 font-sans text-[11px] text-[#7D7369]">
                  {new Date(log.createdAt).toLocaleString("ru-RU")}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
