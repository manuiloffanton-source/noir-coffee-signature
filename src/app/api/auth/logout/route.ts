import { NextResponse } from "next/server";
import { getCurrentAdminSession, SESSION_COOKIE_NAME } from "@/lib/auth/session";
import { sqliteRepo } from "@/lib/db/sqliteAdapter";

export const runtime = "nodejs";

export async function POST() {
  const session = await getCurrentAdminSession();
  if (session) {
    sqliteRepo.logAdminAction(session.email, "logout", "auth", session.userId);
  }
  const res = NextResponse.json({ ok: true });
  res.cookies.set(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
  return res;
}
