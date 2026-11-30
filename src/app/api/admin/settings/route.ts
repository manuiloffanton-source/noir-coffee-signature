import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth/guard";
import { hashPassword, verifyPassword } from "@/lib/auth/session";
import { revalidatePublicSite } from "@/lib/cache";
import { sqliteRepo } from "@/lib/db/sqliteAdapter";
import { settingsInputSchema } from "@/lib/validation";

export const runtime = "nodejs";

export async function GET() {
  const guard = await requireAdmin();
  if (!guard.ok) return guard.response;

  return NextResponse.json({ settings: sqliteRepo.getSettings() });
}

export async function PUT(request: Request) {
  const guard = await requireAdmin();
  if (!guard.ok) return guard.response;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Некорректный JSON." }, { status: 400 });
  }

  const parsed = settingsInputSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Проверьте поля настроек." },
      { status: 400 }
    );
  }

  const settings = sqliteRepo.updateSettings(parsed.data);
  sqliteRepo.logAdminAction(guard.session.email, "update_settings", "site_settings", "1");
  revalidatePublicSite();
  return NextResponse.json({ settings });
}

export async function PATCH(request: Request) {
  const guard = await requireAdmin();
  if (!guard.ok) return guard.response;

  let body: { currentPassword?: string; newPassword?: string };
  try {
    body = (await request.json()) as { currentPassword?: string; newPassword?: string };
  } catch {
    return NextResponse.json({ error: "Некорректный JSON." }, { status: 400 });
  }

  const currentPass = String(body.currentPassword ?? "");
  const newPass = String(body.newPassword ?? "");
  if (newPass.length < 8) {
    return NextResponse.json({ error: "Новый пароль должен быть не короче 8 символов." }, { status: 400 });
  }

  const user = sqliteRepo.findAdminByEmail(guard.session.email);
  if (!user || !verifyPassword(currentPass, user.passwordHash)) {
    return NextResponse.json({ error: "Текущий пароль указан неверно." }, { status: 400 });
  }

  sqliteRepo.updateAdminPassword(guard.session.email, hashPassword(newPass));
  sqliteRepo.logAdminAction(guard.session.email, "change_password", "auth", user.id);
  return NextResponse.json({ ok: true });
}
