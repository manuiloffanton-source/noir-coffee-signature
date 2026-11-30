import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth/guard";
import { revalidatePublicSite } from "@/lib/cache";
import { sqliteRepo } from "@/lib/db/sqliteAdapter";
import { promotionInputSchema } from "@/lib/validation";

export const runtime = "nodejs";

export async function GET() {
  const guard = await requireAdmin();
  if (!guard.ok) return guard.response;

  return NextResponse.json({
    promotions: sqliteRepo.listPromotions(),
    products: sqliteRepo.listProducts(true).filter((p) => !p.isArchived),
  });
}

export async function POST(request: Request) {
  const guard = await requireAdmin();
  if (!guard.ok) return guard.response;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Некорректный JSON." }, { status: 400 });
  }

  const parsed = promotionInputSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Проверьте параметры акции." },
      { status: 400 }
    );
  }

  try {
    const created = sqliteRepo.createPromotion(parsed.data);
    sqliteRepo.logAdminAction(
      guard.session.email,
      "create_promotion",
      "promotion",
      created.id,
      { title: created.title, status: created.status }
    );
    revalidatePublicSite();
    return NextResponse.json({ promotion: created }, { status: 201 });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Ошибка сохранения акции.";
    return NextResponse.json(
      { error: msg.includes("UNIQUE") ? "Акция с таким slug уже существует." : msg },
      { status: msg.includes("UNIQUE") ? 409 : 400 }
    );
  }
}
