"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { adminApiRequest } from "@/lib/adminClientApi";
import {
  getStaticAdminBootstrap,
  IS_STATIC_EXPORT,
  isStaticAdminAuthenticated,
  logoutStaticAdmin,
} from "@/lib/staticCmsStore";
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

const TABS: Array<{
  id: AdminTabId;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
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
  const [toast, setToast] = useState<{ msg: string; isError: boolean } | null>(
    null,
  );
  const [authChecked, setAuthChecked] = useState(!IS_STATIC_EXPORT);

  function notify(msg: string, isError = false) {
    setToast({ msg, isError });
    setTimeout(() => {
      setToast((curr) => (curr?.msg === msg ? null : curr));
    }, 4500);
  }

  useEffect(() => {
    if (!IS_STATIC_EXPORT) return;
    if (!isStaticAdminAuthenticated()) {
      router.replace("/admin/login");
      return;
    }
    setData(getStaticAdminBootstrap(initialData));
    setAuthChecked(true);
  }, [initialData, router]);

  async function refreshAll() {
    if (IS_STATIC_EXPORT) {
      setData(getStaticAdminBootstrap(initialData));
      return;
    }

    try {
      const [
        overviewRes,
        productsRes,
        categoriesRes,
        promosRes,
        mediaRes,
        contentRes,
        settingsRes,
      ] = await Promise.all([
        adminApiRequest("/api/admin/overview"),
        adminApiRequest("/api/admin/products"),
        adminApiRequest("/api/admin/categories"),
        adminApiRequest("/api/admin/promotions"),
        adminApiRequest("/api/admin/media"),
        adminApiRequest("/api/admin/content"),
        adminApiRequest("/api/admin/settings"),
      ]);

      if (overviewRes.status === 401) {
        router.push("/admin/login");
        return;
      }

      const overview = overviewRes.data as Record<string, unknown>;
      const products = productsRes.data as Record<string, unknown>;
      const categories = categoriesRes.data as Record<string, unknown>;
      const promos = promosRes.data as Record<string, unknown>;
      const media = mediaRes.data as Record<string, unknown>;
      const content = contentRes.data as Record<string, unknown>;
      const settings = settingsRes.data as Record<string, unknown>;

      setData((prev) => ({
        ...prev,
        dbDriver: (overview.dbDriver as "sqlite" | "supabase") ?? prev.dbDriver,
        stats: (overview.stats as AdminDashboardBootstrap["stats"]) ?? prev.stats,
        auditLogs:
          (overview.auditLogs as AdminDashboardBootstrap["auditLogs"]) ??
          prev.auditLogs,
        products:
          (products.products as AdminDashboardBootstrap["products"]) ??
          prev.products,
        categories:
          (categories.categories as AdminDashboardBootstrap["categories"]) ??
          prev.categories,
        promotions:
          (promos.promotions as AdminDashboardBootstrap["promotions"]) ??
          prev.promotions,
        media: (media.assets as AdminDashboardBootstrap["media"]) ?? prev.media,
        content: {
          home:
            (content.home as AdminDashboardBootstrap["content"]["home"]) ??
            prev.content.home,
          about:
            (content.about as AdminDashboardBootstrap["content"]["about"]) ??
            prev.content.about,
          contacts:
            (content.contacts as AdminDashboardBootstrap["content"]["contacts"]) ??
            prev.content.contacts,
        },
        settings:
          (settings.settings as AdminDashboardBootstrap["settings"]) ??
          prev.settings,
      }));
    } catch {
      notify("Не удалось обновить данные панели.", true);
    }
  }

  async function handleLogout() {
    if (IS_STATIC_EXPORT) {
      logoutStaticAdmin();
      router.push("/admin/login");
      return;
    }
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/admin/login");
    router.refresh();
  }

  if (!authChecked) {
    return <div className="min-h-screen bg-[#F6F1E9]" />;
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#F6F1E9]">
      {/* Верхняя строка управления */}
      <header className="sticky top-0 z-30 border-b border-[#161210]/10 bg-[#F6F1E9]/95 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-[1380px] items-center justify-between gap-3 px-4 sm:px-6 lg:px-10">
          <div className="flex min-w-0 items-center gap-3">
            <Link
              href="/"
              className="font-serif text-[28px] font-medium leading-none tracking-[-0.03em] text-[#161210]"
            >
              noir<span className="text-[#8C745D]">.</span>
            </Link>
            <span className="hidden border-l border-[#161210]/14 pl-3 font-sans text-[10px] uppercase tracking-[0.22em] text-[#7A624B] sm:inline-block">
              {IS_STATIC_EXPORT
                ? "Browser CMS · LocalStorage"
                : "Management CMS"}
            </span>
          </div>

          <div className="flex items-center gap-2 sm:gap-2.5">
            <Link
              href="/"
              target={IS_STATIC_EXPORT ? undefined : "_blank"}
              className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[#161210]/15 bg-[#FAF6F0] px-4 font-sans text-[10.5px] font-medium uppercase tracking-[0.16em] text-[#161210] transition-colors hover:border-[#161210] hover:bg-[#EFE8DC]"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Открыть сайт</span>
              <span className="sm:hidden">Сайт</span>
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full border border-[#8E3B2E]/25 bg-[#FDF5F3] px-4 font-sans text-[10.5px] font-medium uppercase tracking-[0.16em] text-[#7B281B] transition-colors hover:bg-[#F9E7E3]"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Выйти</span>
            </button>
          </div>
        </div>

        {/* Округлые вкладки разделов в стиле страницы меню */}
        <div className="border-t border-[#161210]/8">
          <nav
            aria-label="Разделы администрирования"
            className="no-scrollbar mx-auto flex max-w-[1380px] items-center gap-2 overflow-x-auto px-4 py-3 sm:px-6 lg:px-10"
          >
            {TABS.map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  aria-current={active ? "page" : undefined}
                  className={`inline-flex shrink-0 cursor-pointer items-center gap-2 rounded-full border px-4 py-2 font-sans text-[11px] font-medium uppercase tracking-[0.15em] transition-colors ${
                    active
                      ? "border-[#161210] bg-[#161210] text-[#F6F1E9]"
                      : "border-[#161210]/14 bg-[#EFE8DC]/70 text-[#5C534B] hover:border-[#8C745D] hover:text-[#161210]"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </nav>
        </div>
      </header>

      {/* Всплывающее уведомление */}
      {toast && (
        <div className="fixed bottom-4 left-4 right-4 z-50 sm:left-auto sm:max-w-md">
          <div
            role="status"
            className={`flex items-center gap-2.5 rounded-2xl border px-4 py-3 text-xs shadow-lg sm:text-sm ${
              toast.isError
                ? "border-[#8E3B2E] bg-[#FDF5F3] text-[#7B281B]"
                : "border-[#161210] bg-[#161210] text-[#F6F1E9]"
            }`}
          >
            {toast.isError ? (
              <AlertCircle className="h-4 w-4 shrink-0" />
            ) : (
              <CheckCircle2 className="h-4 w-4 shrink-0 text-[#D7C3AE]" />
            )}
            <span>{toast.msg}</span>
          </div>
        </div>
      )}

      {/* Активная вкладка */}
      <main className="mx-auto w-full max-w-[1380px] flex-1 px-4 py-7 sm:px-6 lg:px-10 lg:py-9">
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
