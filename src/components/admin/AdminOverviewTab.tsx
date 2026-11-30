"use client";

import { IS_STATIC_EXPORT } from "@/lib/staticCmsStore";
import type { AdminAuditLogRecord } from "@/lib/db/types";
import type { AdminOverviewStats, AdminSessionInfo } from "./types";

interface AdminOverviewTabProps {
  dbDriver: "sqlite" | "supabase";
  stats: AdminOverviewStats;
  auditLogs: AdminAuditLogRecord[];
  adminUser: Pick<AdminSessionInfo, "email" | "role">;
  onNavigateTab: (tab: "menu" | "categories" | "promotions" | "media" | "content" | "settings") => void;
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
      note: stats.archivedProducts > 0 ? `В архиве: ${stats.archivedProducts}` : "Все в актуальном меню",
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
      <div className="bg-white border border-[#E4DFD5] p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <p className="text-[11px] uppercase tracking-[0.18em] text-[#7A6F63]">
            Состояние системы
          </p>
          <h2 className="mt-1 font-serif text-2xl sm:text-3xl text-[#141414]">
            Добро пожаловать, {adminUser.email}
          </h2>
          <p className="mt-1 text-xs sm:text-sm text-[#5D554B]">
            Роль: <strong className="font-medium text-[#141414]">{adminUser.role}</strong> • Источник данных:{" "}
            <strong className="font-medium text-[#141414]">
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
            className="text-left sm:text-right border border-[#D4B483] bg-[#FDF8EE] px-4 py-2.5 text-xs text-[#6B4E23] hover:bg-[#F9EEDB] transition-colors cursor-pointer"
          >
            <div className="font-medium uppercase tracking-[0.14em] text-[10px]">
              Демо-контакты активны
            </div>
            <div className="mt-0.5">Обновите адрес и телефон в «Настройках»</div>
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {cards.map((card) => (
          <div
            key={card.label}
            className="bg-white border border-[#E4DFD5] p-5 flex flex-col justify-between"
          >
            <div>
              <p className="text-[11px] uppercase tracking-[0.16em] text-[#7A6F63]">
                {card.label}
              </p>
              <div className="mt-2 font-serif text-3xl text-[#141414]">{card.value}</div>
              <p className="mt-1.5 text-xs text-[#5D554B]">{card.note}</p>
            </div>
            <button
              type="button"
              onClick={card.action}
              className="mt-4 pt-3 border-t border-[#EFECE4] text-left text-xs uppercase tracking-[0.16em] text-[#141414] hover:text-[#6B5A45] transition-colors cursor-pointer"
            >
              {card.actionLabel} →
            </button>
          </div>
        ))}
      </div>

      <div className="bg-white border border-[#E4DFD5] p-5 sm:p-6">
        <div className="flex items-center justify-between gap-3 pb-4 border-b border-[#EFECE4]">
          <div>
            <h3 className="font-serif text-xl sm:text-2xl text-[#141414]">
              Журнал изменений CMS
            </h3>
            <p className="text-xs text-[#5D554B]">
              Реальные действия администраторов из базы данных (последние {auditLogs.length})
            </p>
          </div>
        </div>

        {auditLogs.length === 0 ? (
          <p className="py-6 text-sm text-[#6B6257]">
            Журнал пока пуст — внесите первое изменение в меню или настройках.
          </p>
        ) : (
          <div className="divide-y divide-[#F0ECE3] mt-2">
            {auditLogs.map((log) => (
              <div
                key={log.id}
                className="py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 text-xs sm:text-sm"
              >
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                  <span className="px-2 py-0.5 bg-[#F4F0E8] text-[#141414] font-mono text-[11px]">
                    {log.action}
                  </span>
                  <span className="text-[#5D554B]">
                    {log.entityType}
                    {log.entityId ? ` #${log.entityId.slice(0, 8)}` : ""}
                  </span>
                  <span className="text-[#8A8073]">• {log.actorEmail}</span>
                </div>
                <span className="text-[11px] text-[#8A8073] shrink-0">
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
