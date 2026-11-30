import { NextResponse } from "next/server";
import {
  authenticateAdminCredentials,
  checkLoginRateLimit,
  clearFailedLogins,
  recordFailedLogin,
  SESSION_COOKIE_NAME,
  shouldUseSecureCookie,
  signSessionToken,
} from "@/lib/auth/session";
import { sqliteRepo } from "@/lib/db/sqliteAdapter";
import { loginInputSchema } from "@/lib/validation";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    "local";

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Некорректный формат запроса." },
      { status: 400 }
    );
  }

  const parsed = loginInputSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Проверьте email и пароль." },
      { status: 400 }
    );
  }

  const email = parsed.data.email.toLowerCase();
  const rateKey = `${ip}:${email}`;
  const limit = checkLoginRateLimit(rateKey);
  if (!limit.allowed) {
    return NextResponse.json(
      {
        error: `Слишком много неудачных попыток входа. Повторите через ${Math.ceil(limit.retryAfterSec / 60)} мин.`,
      },
      { status: 429 }
    );
  }

  const session = await authenticateAdminCredentials(email, parsed.data.password);
  if (!session) {
    recordFailedLogin(rateKey);
    return NextResponse.json(
      { error: "Неверный email или пароль." },
      { status: 401 }
    );
  }

  clearFailedLogins(rateKey);
  const token = signSessionToken({
    userId: session.userId,
    email: session.email,
    role: session.role,
  });

  sqliteRepo.logAdminAction(session.email, "login", "auth", session.userId);

  const response = NextResponse.json({
    ok: true,
    user: { email: session.email, role: session.role },
  });

  response.cookies.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 8,
    secure: shouldUseSecureCookie(request.headers),
  });

  return response;
}
