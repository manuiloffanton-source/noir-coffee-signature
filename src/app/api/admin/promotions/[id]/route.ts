import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth/guard";
import { revalidatePublicSite } from "@/lib/cache";
import { sqliteRepo } from "@/lib/db/sqliteAdapter";
import { promotionInputSchema } from "@/lib/validation";

export const runtime = "nodejs";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const guard = await requireAdmin();
  if (!guard.ok) return guard.response;

  const { id } = await context.params;
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Некорректный JSON." }, { status: 400 });
  }

  // Для частичного PATCH проверяем поля отдельно (чтобы можно было менять только status)
  const existing = sqliteRepo.listPromotions().find((p) => p.id === id);
  if (!existing) {
    return NextResponse.json({ error: "Акция не найдена." }, { status: 404 });
  }

  const merged = {
    slug: existing.slug,
    title: existing.title,
    subtitle: existing.subtitle,
    description: existing.description,
    coverImageUrl: existing.coverImageUrl,
    accentTone: existing.accentTone,
    startsAt: existing.startsAt,
    endsAt: existing.endsAt,
    status: existing.status,
    discountType: existing.discountType,
    discountValue: existing.discountValue,
    priority: existing.priority,
    displayOrder: existing.displayOrder,
    showOnHome: existing.showOnHome,
    showInMenu: existing.showInMenu,
    products: existing.products.map((p) => ({
      productId: p.productId,
      specialPriceRub: p.specialPriceRub,
    })),
    ...(typeof body === "object" && body !== null ? body : {}),
  };

  const parsed = promotionInputSchema.safeParse(merged);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Ошибка валидации акции." },
      { status: 400 }
    );
  }

  const updated = sqliteRepo.updatePromotion(id, parsed.data);
  if (!updated) {
    return NextResponse.json({ error: "Акция не найдена." }, { status: 404 });
  }

  sqliteRepo.logAdminAction(
    guard.session.email,
    "update_promotion",
    "promotion",
    updated.id,
    { title: updated.title, status: updated.status }
  );
  revalidatePublicSite();
  return NextResponse.json({ promotion: updated });
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const guard = await requireAdmin();
  if (!guard.ok) return guard.response;

  const { id } = await context.params;
  const ok = sqliteRepo.deletePromotion(id);
  if (!ok) {
    return NextResponse.json({ error: "Акция не найдена." }, { status: 404 });
  }

  sqliteRepo.logAdminAction(guard.session.email, "delete_promotion", "promotion", id);
  revalidatePublicSite();
  return NextResponse.json({ ok: true });
}
