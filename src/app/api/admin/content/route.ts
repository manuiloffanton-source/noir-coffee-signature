import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth/guard";
import { revalidatePublicSite } from "@/lib/cache";
import { sqliteRepo } from "@/lib/db/sqliteAdapter";
import type { PageContentMap } from "@/lib/db/types";

export const runtime = "nodejs";

export async function GET() {
  const guard = await requireAdmin();
  if (!guard.ok) return guard.response;

  return NextResponse.json({
    home: sqliteRepo.getPageContent("home"),
    about: sqliteRepo.getPageContent("about"),
    contacts: sqliteRepo.getPageContent("contacts"),
  });
}

export async function PUT(request: Request) {
  const guard = await requireAdmin();
  if (!guard.ok) return guard.response;

  let body: { pageKey?: keyof PageContentMap; content?: unknown };
  try {
    body = (await request.json()) as { pageKey?: keyof PageContentMap; content?: unknown };
  } catch {
    return NextResponse.json({ error: "Некорректный JSON." }, { status: 400 });
  }

  const key = body.pageKey;
  if (key !== "home" && key !== "about" && key !== "contacts") {
    return NextResponse.json({ error: "Неизвестный ключ страницы." }, { status: 400 });
  }
  if (!body.content || typeof body.content !== "object") {
    return NextResponse.json({ error: "Некорректное содержимое." }, { status: 400 });
  }

  const saved = sqliteRepo.updatePageContent(
    key,
    body.content as PageContentMap[typeof key]
  );
  sqliteRepo.logAdminAction(guard.session.email, "update_page_content", "page_content", key);
  revalidatePublicSite();
  return NextResponse.json({ pageKey: key, content: saved });
}
