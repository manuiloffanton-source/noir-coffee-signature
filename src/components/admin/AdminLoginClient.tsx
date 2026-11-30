"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { m } from "motion/react";
import { Lock, ArrowLeft, CheckCircle2, AlertCircle } from "lucide-react";
import {
  IS_STATIC_EXPORT,
  loginStaticAdmin,
  STATIC_DEMO_DEFAULT_PASS,
  STATIC_DEMO_EMAIL,
} from "@/lib/staticCmsStore";

export function AdminLoginClient({ dbDriver }: { dbDriver: "sqlite" | "supabase" }) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [recoverMode, setRecoverMode] = useState(false);
  const [recoverInfo, setRecoverInfo] = useState<string | null>(null);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setRecoverInfo(null);
    setLoading(true);

    if (IS_STATIC_EXPORT) {
      const ok = loginStaticAdmin(email, password);
      if (!ok) {
        setError("Неверный логин или пароль. Используйте данные, указанные ниже.");
        setLoading(false);
        return;
      }
      router.push("/admin");
      router.refresh();
      return;
    }

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), password }),
      });
      const data = (await res.json()) as { error?: string; ok?: boolean };
      if (!res.ok) {
        setError(data.error ?? "Не удалось выполнить вход.");
        setLoading(false);
        return;
      }
      router.push("/admin");
      router.refresh();
    } catch {
      setError("Сетевая ошибка при входе. Проверьте соединение.");
      setLoading(false);
    }
  }

  async function handleRecover(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setRecoverInfo(null);

    if (IS_STATIC_EXPORT) {
      setRecoverInfo(
        `Для входа в демонстрационную панель используйте логин ${STATIC_DEMO_EMAIL} и пароль ${STATIC_DEMO_DEFAULT_PASS} (указаны в карточке ниже).`
      );
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/recover", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim() }),
      });
      const data = (await res.json()) as { message?: string; error?: string };
      if (!res.ok) {
        setError(data.error ?? "Ошибка восстановления.");
      } else {
        setRecoverInfo(
          data.message ??
            "Если учётная запись существует, инструкции отправлены на указанную почту."
        );
      }
    } catch {
      setError("Ошибка сети при запросе восстановления.");
    } finally {
      setLoading(false);
    }
  }

  function fillDemoCredentials() {
    setEmail(STATIC_DEMO_EMAIL);
    setPassword(STATIC_DEMO_DEFAULT_PASS);
    setError(null);
  }

  return (
    <div className="min-h-screen flex flex-col justify-between px-4 py-6 sm:px-6 lg:px-10 bg-[#F5F2EC]">
      <div className="max-w-md w-full mx-auto flex items-center justify-between pt-2">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.18em] text-[#5D554B] hover:text-[#141414] transition-colors py-2"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          На сайт NOIR
        </Link>
        <span className="text-[11px] uppercase tracking-[0.2em] text-[#8A8073]">
          {IS_STATIC_EXPORT
            ? "Browser CMS"
            : dbDriver === "supabase"
              ? "Cloud DB"
              : "Local SQLite"}
        </span>
      </div>

      <m.div
        initial={{ opacity: 0.9, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
        className="max-w-md w-full mx-auto my-8 bg-white border border-[#E4DFD5] p-6 sm:p-9 shadow-[0_24px_60px_-32px_rgba(20,20,20,0.16)]"
      >
        <div className="flex items-center gap-2.5 text-[11px] uppercase tracking-[0.22em] text-[#7A6F63] mb-3">
          <Lock className="w-3.5 h-3.5" />
          <span>NOIR Management</span>
        </div>

        <h1 className="font-serif text-3xl sm:text-4xl text-[#141414] leading-tight">
          {recoverMode ? "Восстановление доступа" : "Вход в панель"}
        </h1>
        <p className="mt-2 text-sm text-[#5D554B] leading-relaxed">
          {recoverMode
            ? "Укажите email администратора. Локально сброс пароля выполняется через CLI, а в Supabase — по письму."
            : "Авторизуйтесь для управления меню, категориями, акциями, медиатекой и текстами витрины."}
        </p>

        {error && (
          <div
            role="alert"
            className="mt-5 flex items-start gap-2.5 border border-[#8E3B2E]/30 bg-[#FDF5F3] px-3.5 py-3 text-xs sm:text-sm text-[#7B281B]"
          >
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {recoverInfo && (
          <div
            role="status"
            className="mt-5 flex items-start gap-2.5 border border-[#3E5C45]/30 bg-[#F2F7F3] px-3.5 py-3 text-xs sm:text-sm text-[#28422E]"
          >
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{recoverInfo}</span>
          </div>
        )}

        <form onSubmit={recoverMode ? handleRecover : handleLogin} className="mt-6 space-y-4">
          <div>
            <label
              htmlFor="admin-email"
              className="block text-[11px] uppercase tracking-[0.18em] text-[#5D554B] mb-1.5"
            >
              Логин (Email)
            </label>
            <input
              id="admin-email"
              type="email"
              required
              autoComplete="username"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={STATIC_DEMO_EMAIL}
              className="w-full h-11 px-3.5 bg-[#FAF8F4] border border-[#DDD6C9] text-sm text-[#141414] placeholder:text-[#9D9386] focus:outline-none focus:border-[#141414]"
            />
          </div>

          {!recoverMode && (
            <div>
              <label
                htmlFor="admin-password"
                className="block text-[11px] uppercase tracking-[0.18em] text-[#5D554B] mb-1.5"
              >
                Пароль
              </label>
              <input
                id="admin-password"
                type="password"
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full h-11 px-3.5 bg-[#FAF8F4] border border-[#DDD6C9] text-sm text-[#141414] placeholder:text-[#9D9386] focus:outline-none focus:border-[#141414]"
              />
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full h-11 bg-[#141414] text-[#F5F2EC] text-xs uppercase tracking-[0.2em] hover:bg-[#2B2723] disabled:opacity-60 transition-colors cursor-pointer"
          >
            {loading
              ? "Проверка..."
              : recoverMode
                ? "Отправить запрос"
                : "Войти в CMS"}
          </button>
        </form>

        {/* Данные доступа для заказчика */}
        <div className="mt-6 border border-[#DFD8CA] bg-[#FAF8F4] p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10.5px] font-medium uppercase tracking-[0.18em] text-[#6B5A45]">
              Данные для входа (заказчику)
            </span>
            {!recoverMode && (
              <button
                type="button"
                onClick={fillDemoCredentials}
                className="text-[10.5px] uppercase tracking-[0.14em] underline underline-offset-4 text-[#141414] hover:text-[#6B5A45] cursor-pointer"
              >
                Подставить
              </button>
            )}
          </div>
          <div className="mt-2 space-y-1 text-xs sm:text-sm text-[#141414]">
            <div>
              <span className="text-[#6B6257]">Логин: </span>
              <code className="font-mono font-medium select-all">{STATIC_DEMO_EMAIL}</code>
            </div>
            <div>
              <span className="text-[#6B6257]">Пароль: </span>
              <code className="font-mono font-medium select-all">{STATIC_DEMO_DEFAULT_PASS}</code>
            </div>
          </div>
        </div>

        <div className="mt-5 pt-4 border-t border-[#ECE7DD] flex items-center justify-between text-xs text-[#6B6257]">
          <button
            type="button"
            onClick={() => {
              setRecoverMode((v) => !v);
              setError(null);
              setRecoverInfo(null);
            }}
            className="underline underline-offset-4 hover:text-[#141414] cursor-pointer"
          >
            {recoverMode ? "Вернуться ко входу" : "Забыли пароль?"}
          </button>
          <span className="text-[11px] text-[#8A8073]">Защищённая сессия</span>
        </div>
      </m.div>

      <div className="max-w-md w-full mx-auto text-center text-[11px] text-[#8A8073] pb-2">
        NOIR COFFEE • Signature CMS • Индексация отключена
      </div>
    </div>
  );
}
