import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth/guard";
import { revalidatePublicSite } from "@/lib/cache";
import { sqliteRepo } from "@/lib/db/sqliteAdapter";
import { categoryInputSchema } from "@/lib/validation";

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

  const parsed = categoryInputSchema.partial().safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Ошибка валидации категории." },
      { status: 400 }
    );
  }

  const updated = sqliteRepo.updateCategory(id, parsed.data);
  if (!updated) {
    return NextResponse.json({ error: "Категория не найдена." }, { status: 404 });
  }
  sqliteRepo.logAdminAction(
    guard.session.email,
    "update_category",
    "category",
    updated.id,
    { name: updated.name, isVisible: updated.isVisible }
  );
  revalidatePublicSite();
  return NextResponse.json({ category: updated });
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const guard = await requireAdmin();
  if (!guard.ok) return guard.response;

  const { id } = await context.params;
  const url = new URL(request.url);
  const reassignTo = url.searchParams.get("reassignTo") ?? undefined;

  const result = sqliteRepo.deleteCategory(id, reassignTo);
  if (!result.deleted) {
    return NextResponse.json(
      { error: result.error, productsCount: result.count },
      { status: 409 }
    );
  }

  sqliteRepo.logAdminAction(
    guard.session.email,
    "delete_category",
    "category",
    id,
    { reassignTo }
  );
  revalidatePublicSite();
  return NextResponse.json({ ok: true });
}
