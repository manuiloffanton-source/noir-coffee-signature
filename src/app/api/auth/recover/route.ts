import { NextResponse } from "next/server";
import { createSupabasePublicClient, hasSupabaseConfig } from "@/lib/db/supabaseAdapter";

export const runtime = "nodejs";

export async function POST(request: Request) {
  let email = "";
  try {
    const body = (await request.json()) as { email?: string };
    email = (body.email ?? "").trim().toLowerCase();
  } catch {
    return NextResponse.json({ error: "Некорректный запрос." }, { status: 400 });
  }

  if (!email || !email.includes("@")) {
    return NextResponse.json({ error: "Укажите корректный email." }, { status: 400 });
  }

  if (hasSupabaseConfig()) {
    const supa = createSupabasePublicClient();
    const redirectTo = `${process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3110"}/admin/login`;
    await supa.auth.resetPasswordForEmail(email, { redirectTo });
    return NextResponse.json({
      ok: true,
      message: "Если аккаунт существует в Supabase Auth, письмо со ссылкой для сброса пароля отправлено.",
    });
  }

  // В локальном SQLite режиме восстановление пароля выполняется безопасно через серверный CLI
  return NextResponse.json({
    ok: true,
    mode: "local",
    message:
      "В локальном режиме сброс пароля выполняется только администратором на сервере командой `npm run create-admin -- --email=" +
      email +
      "`. Публичный сброс отключён в целях безопасности.",
  });
}
