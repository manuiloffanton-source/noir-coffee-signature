import { NextResponse } from "next/server";
import { getCurrentAdminSession, type AdminSessionPayload } from "./session";

export type AdminGuardResult =
  | { ok: true; session: AdminSessionPayload }
  | { ok: false; response: NextResponse };

/**
 * Единая серверная проверка прав администратора для всех защищённых API-маршрутов.
 * Без валидной подписанной сессии возвращает 401; без активной роли admin/owner — 403.
 */
export async function requireAdmin(): Promise<AdminGuardResult> {
  const session = await getCurrentAdminSession();
  if (!session) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Требуется авторизация администратора." },
        { status: 401 }
      ),
    };
  }

  if (session.role !== "owner" && session.role !== "admin") {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Недостаточно прав для выполнения операции." },
        { status: 403 }
      ),
    };
  }

  return { ok: true, session };
}
