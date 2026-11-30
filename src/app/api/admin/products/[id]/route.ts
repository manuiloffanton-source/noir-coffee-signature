import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth/guard";
import { revalidatePublicSite } from "@/lib/cache";
import { sqliteRepo } from "@/lib/db/sqliteAdapter";
import { productInputSchema } from "@/lib/validation";

export const runtime = "nodejs";

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const guard = await requireAdmin();
  if (!guard.ok) return guard.response;

  const { id } = await context.params;
  const product = sqliteRepo.getProductById(id);
  if (!product) {
    return NextResponse.json({ error: "Продукт не найден." }, { status: 404 });
  }
  return NextResponse.json({ product });
}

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

  const parsed = productInputSchema.partial().safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Ошибка валидации полей." },
      { status: 400 }
    );
  }

  try {
    const updated = sqliteRepo.updateProduct(id, parsed.data);
    if (!updated) {
      return NextResponse.json({ error: "Продукт не найден." }, { status: 404 });
    }
    sqliteRepo.logAdminAction(
      guard.session.email,
      "update_product",
      "product",
      updated.id,
      { name: updated.name, price: updated.basePriceRub, isAvailable: updated.isAvailable }
    );
    revalidatePublicSite(updated.slug);
    return NextResponse.json({ product: updated });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Ошибка обновления.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const guard = await requireAdmin();
  if (!guard.ok) return guard.response;

  const { id } = await context.params;
  const url = new URL(request.url);
  const hard = url.searchParams.get("hard") === "true";

  const existing = sqliteRepo.getProductById(id);
  if (!existing) {
    return NextResponse.json({ error: "Продукт не найден." }, { status: 404 });
  }

  sqliteRepo.deleteProduct(id, !hard);
  sqliteRepo.logAdminAction(
    guard.session.email,
    hard ? "delete_product" : "archive_product",
    "product",
    id,
    { name: existing.name }
  );
  revalidatePublicSite(existing.slug);
  return NextResponse.json({ ok: true, archived: !hard });
}
