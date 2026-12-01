"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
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
        `Для входа в демонстрационную панель используйте логин ${STATIC_DEMO_EMAIL} и пароль ${STATIC_DEMO_DEFAULT_PASS} (указаны в карточке ниже).`,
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
            "Если учётная запись существует, инструкции отправлены на указанную почту.",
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
    <div className="flex min-h-screen flex-col justify-between bg-[#F6F1E9] px-4 py-6 sm:px-6 lg:px-10">
      <div className="mx-auto flex w-full max-w-md items-center justify-between pt-2">
        <Link
          href="/"
          className="inline-flex items-center gap-2 rounded-full px-3 py-2 font-sans text-[11px] uppercase tracking-[0.18em] text-[#5C534B] transition-colors hover:bg-[#EFE8DC]/80 hover:text-[#161210]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>На сайт NOIR</span>
        </Link>
        <span className="rounded-full border border-[#161210]/12 bg-[#FAF6F0] px-3 py-1 font-sans text-[10px] uppercase tracking-[0.2em] text-[#7A624B]">
          {IS_STATIC_EXPORT
            ? "Browser CMS"
            : dbDriver === "supabase"
              ? "Cloud DB"
              : "Local SQLite"}
        </span>
      </div>

      <div className="mx-auto my-8 w-full max-w-md rounded-[28px] border border-[#161210]/10 bg-[#FAF6F0] p-6 shadow-[0_24px_60px_-32px_rgba(22,18,16,0.22)] sm:p-9">
        <div className="mb-3 flex items-center gap-2.5 font-sans text-[10.5px] uppercase tracking-[0.24em] text-[#7A624B]">
          <Lock className="h-3.5 w-3.5" />
          <span>noir. · Management</span>
        </div>

        <h1 className="font-serif text-3xl font-light leading-tight text-[#161210] sm:text-4xl">
          {recoverMode ? "Восстановление доступа" : "Вход в панель"}
        </h1>
        <p className="mt-2 font-sans text-sm leading-relaxed text-[#5C534B]">
          {recoverMode
            ? "Укажите email администратора. Локально сброс пароля выполняется через CLI, а в Supabase — по письму."
            : "Авторизуйтесь для управления меню, категориями, акциями, медиатекой и текстами витрины."}
        </p>

        {error && (
          <div
            role="alert"
            className="mt-5 flex items-start gap-2.5 rounded-2xl border border-[#8E3B2E]/25 bg-[#FDF5F3] px-4 py-3 text-xs text-[#7B281B] sm:text-sm"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {recoverInfo && (
          <div
            role="status"
            className="mt-5 flex items-start gap-2.5 rounded-2xl border border-[#3E5C45]/25 bg-[#F2F7F3] px-4 py-3 text-xs text-[#28422E] sm:text-sm"
          >
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{recoverInfo}</span>
          </div>
        )}

        <form
          onSubmit={recoverMode ? handleRecover : handleLogin}
          className="mt-6 space-y-4"
        >
          <div>
            <label
              htmlFor="admin-email"
              className="mb-1.5 block font-sans text-[10.5px] uppercase tracking-[0.2em] text-[#5C534B]"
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
              className="h-11 w-full rounded-[14px] border border-[#161210]/16 bg-[#F6F1E9] px-4 text-sm text-[#161210] placeholder:text-[#8E8479] focus:border-[#161210] focus:bg-[#FCF9F4] focus:outline-none"
            />
          </div>

          {!recoverMode && (
            <div>
              <label
                htmlFor="admin-password"
                className="mb-1.5 block font-sans text-[10.5px] uppercase tracking-[0.2em] text-[#5C534B]"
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
                className="h-11 w-full rounded-[14px] border border-[#161210]/16 bg-[#F6F1E9] px-4 text-sm text-[#161210] placeholder:text-[#8E8479] focus:border-[#161210] focus:bg-[#FCF9F4] focus:outline-none"
              />
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="h-12 w-full cursor-pointer rounded-full bg-[#161210] font-sans text-xs font-medium uppercase tracking-[0.2em] text-[#F6F1E9] shadow-[0_10px_24px_-12px_rgba(22,18,16,0.45)] transition-colors hover:bg-[#3A2C22] disabled:opacity-60"
          >
            {loading
              ? "Проверка..."
              : recoverMode
                ? "Отправить запрос"
                : "Войти в CMS"}
          </button>
        </form>

        {/* Данные доступа для заказчика */}
        <div className="mt-6 rounded-[20px] border border-[#8C745D]/25 bg-[#EFE8DC]/75 p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="font-sans text-[10px] font-medium uppercase tracking-[0.2em] text-[#7A624B]">
              Данные для входа (заказчику)
            </span>
            {!recoverMode && (
              <button
                type="button"
                onClick={fillDemoCredentials}
                className="cursor-pointer rounded-full border border-[#161210]/18 bg-[#FAF6F0] px-3 py-1 font-sans text-[10px] uppercase tracking-[0.14em] text-[#161210] transition-colors hover:bg-[#161210] hover:text-[#F6F1E9]"
              >
                Подставить
              </button>
            )}
          </div>
          <div className="mt-2.5 space-y-1 text-xs text-[#161210] sm:text-sm">
            <div>
              <span className="text-[#5C534B]">Логин: </span>
              <code className="select-all font-mono font-medium">
                {STATIC_DEMO_EMAIL}
              </code>
            </div>
            <div>
              <span className="text-[#5C534B]">Пароль: </span>
              <code className="select-all font-mono font-medium">
                {STATIC_DEMO_DEFAULT_PASS}
              </code>
            </div>
          </div>
        </div>

        <div className="mt-5 flex items-center justify-between border-t border-[#161210]/10 pt-4 text-xs text-[#5C534B]">
          <button
            type="button"
            onClick={() => {
              setRecoverMode((v) => !v);
              setError(null);
              setRecoverInfo(null);
            }}
            className="cursor-pointer underline underline-offset-4 hover:text-[#161210]"
          >
            {recoverMode ? "Вернуться ко входу" : "Забыли пароль?"}
          </button>
          <span className="font-sans text-[10.5px] uppercase tracking-[0.16em] text-[#7D7369]">
            Защищённая сессия
          </span>
        </div>
      </div>

      <div className="mx-auto w-full max-w-md pb-2 text-center font-sans text-[10.5px] uppercase tracking-[0.18em] text-[#7D7369]">
        NOIR COFFEE · Signature CMS · Индексация отключена
      </div>
    </div>
  );
}
