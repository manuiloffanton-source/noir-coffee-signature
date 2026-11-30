"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { m } from "motion/react";
import {
  LayoutDashboard,
  Coffee,
  FolderTree,
  Sparkles,
  Image as ImageIcon,
  FileText,
  Settings,
  ExternalLink,
  LogOut,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";
import type { AdminDashboardBootstrap, AdminTabId } from "./types";
import { AdminOverviewTab } from "./AdminOverviewTab";
import { AdminMenuTab } from "./AdminMenuTab";
import { AdminCategoriesTab } from "./AdminCategoriesTab";
import { AdminPromotionsTab } from "./AdminPromotionsTab";
import { AdminMediaTab } from "./AdminMediaTab";
import { AdminContentTab } from "./AdminContentTab";
import { AdminSettingsTab } from "./AdminSettingsTab";

const TABS: Array<{ id: AdminTabId; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: "overview", label: "Обзор", icon: LayoutDashboard },
  { id: "menu", label: "Меню", icon: Coffee },
  { id: "categories", label: "Категории", icon: FolderTree },
  { id: "promotions", label: "Акции", icon: Sparkles },
  { id: "media", label: "Фотографии", icon: ImageIcon },
  { id: "content", label: "Контент", icon: FileText },
  { id: "settings", label: "Настройки", icon: Settings },
];

export function AdminDashboardShell({
  initialData,
}: {
  initialData: AdminDashboardBootstrap;
}) {
  const router = useRouter();
  const [data, setData] = useState<AdminDashboardBootstrap>(initialData);
  const [activeTab, setActiveTab] = useState<AdminTabId>("overview");
  const [toast, setToast] = useState<{ msg: string; isError: boolean } | null>(null);

  function notify(msg: string, isError = false) {
    setToast({ msg, isError });
    setTimeout(() => {
      setToast((curr) => (curr?.msg === msg ? null : curr));
    }, 4500);
  }

  async function refreshAll() {
    try {
      const [overviewRes, productsRes, categoriesRes, promosRes, mediaRes, contentRes, settingsRes] =
        await Promise.all([
          fetch("/api/admin/overview"),
          fetch("/api/admin/products"),
          fetch("/api/admin/categories"),
          fetch("/api/admin/promotions"),
          fetch("/api/admin/media"),
          fetch("/api/admin/content"),
          fetch("/api/admin/settings"),
        ]);

      if (overviewRes.status === 401) {
        router.push("/admin/login");
        return;
      }

      const [overview, products, categories, promos, media, content, settings] =
        await Promise.all([
          overviewRes.json(),
          productsRes.json(),
          categoriesRes.json(),
          promosRes.json(),
          mediaRes.json(),
          contentRes.json(),
          settingsRes.json(),
        ]);

      setData((prev) => ({
        ...prev,
        dbDriver: overview.dbDriver ?? prev.dbDriver,
        stats: overview.stats ?? prev.stats,
        auditLogs: overview.auditLogs ?? prev.auditLogs,
        products: products.products ?? prev.products,
        categories: categories.categories ?? prev.categories,
        promotions: promos.promotions ?? prev.promotions,
        media: media.assets ?? prev.media,
        content: {
          home: content.home ?? prev.content.home,
          about: content.about ?? prev.content.about,
          contacts: content.contacts ?? prev.content.contacts,
        },
        settings: settings.settings ?? prev.settings,
      }));
    } catch {
      notify("Не удалось обновить данные панели.", true);
    }
  }

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/admin/login");
    router.refresh();
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#F5F2EC]">
      {/* Верхняя строка управления */}
      <header className="sticky top-0 z-30 bg-[#F5F2EC]/95 backdrop-blur-md border-b border-[#E4DFD5]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <span className="font-serif text-2xl tracking-[-0.02em] text-[#141414]">noir.</span>
            <span className="hidden sm:inline-block text-[10px] uppercase tracking-[0.22em] text-[#7A6F63] border-l border-[#D8D1C4] pl-3">
              Management CMS
            </span>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <Link
              href="/menu"
              target="_blank"
              className="h-9 px-3 border border-[#DDD6C9] bg-white text-[11px] uppercase tracking-[0.14em] text-[#141414] inline-flex items-center gap-1.5 hover:border-[#141414]"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Открыть сайт</span>
              <span className="sm:hidden">Сайт</span>
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="h-9 px-3 border border-[#E5C9C4] bg-[#FDF5F3] text-[#7B281B] text-[11px] uppercase tracking-[0.14em] inline-flex items-center gap-1.5 hover:bg-[#F9E7E3] cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Выйти</span>
            </button>
          </div>
        </div>

        {/* Мобильная / десктопная прокручиваемая панель вкладок */}
        <nav
          aria-label="Разделы администрирования"
          className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center gap-1 overflow-x-auto no-scrollbar border-t border-[#EFECE4]"
        >
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`relative shrink-0 h-11 px-3.5 text-xs uppercase tracking-[0.14em] inline-flex items-center gap-2 cursor-pointer transition-colors ${
                  active ? "text-[#141414] font-medium" : "text-[#6B6257] hover:text-[#141414]"
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
                {active && (
                  <m.span
                    layoutId="adminActiveTabUnderline"
                    className="absolute inset-x-0 bottom-0 h-0.5 bg-[#141414]"
                  />
                )}
              </button>
            );
          })}
        </nav>
      </header>

      {/* Всплывающее уведомление */}
      {toast && (
        <div className="fixed bottom-4 right-4 left-4 sm:left-auto sm:max-w-md z-50">
          <div
            role="status"
            className={`flex items-center gap-2.5 px-4 py-3 border shadow-lg text-xs sm:text-sm ${
              toast.isError
                ? "border-[#8E3B2E] bg-[#FDF5F3] text-[#7B281B]"
                : "border-[#141414] bg-[#141414] text-[#F5F2EC]"
            }`}
          >
            {toast.isError ? (
              <AlertCircle className="w-4 h-4 shrink-0" />
            ) : (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            )}
            <span>{toast.msg}</span>
          </div>
        </div>
      )}

      {/* Активная вкладка */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        {activeTab === "overview" && (
          <AdminOverviewTab
            dbDriver={data.dbDriver}
            stats={data.stats}
            auditLogs={data.auditLogs}
            adminUser={data.adminUser}
            onNavigateTab={(t) => setActiveTab(t)}
          />
        )}

        {activeTab === "menu" && (
          <AdminMenuTab
            products={data.products}
            categories={data.categories}
            media={data.media}
            onRefresh={refreshAll}
            onNotify={notify}
          />
        )}

        {activeTab === "categories" && (
          <AdminCategoriesTab
            categories={data.categories}
            media={data.media}
            onRefresh={refreshAll}
            onNotify={notify}
          />
        )}

        {activeTab === "promotions" && (
          <AdminPromotionsTab
            promotions={data.promotions}
            products={data.products}
            media={data.media}
            onRefresh={refreshAll}
            onNotify={notify}
          />
        )}

        {activeTab === "media" && (
          <AdminMediaTab
            assets={data.media}
            onRefresh={refreshAll}
            onNotify={notify}
          />
        )}

        {activeTab === "content" && (
          <AdminContentTab
            initialContent={data.content}
            media={data.media}
            onRefresh={refreshAll}
            onNotify={notify}
          />
        )}

        {activeTab === "settings" && (
          <AdminSettingsTab
            initialSettings={data.settings}
            onRefresh={refreshAll}
            onNotify={notify}
            onLogout={handleLogout}
          />
        )}
      </main>
    </div>
  );
}
