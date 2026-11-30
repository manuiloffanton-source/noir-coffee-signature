import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth/guard";
import { revalidatePublicSite } from "@/lib/cache";
import { sqliteRepo } from "@/lib/db/sqliteAdapter";
import { categoryInputSchema } from "@/lib/validation";

export const runtime = "nodejs";

export async function GET() {
  const guard = await requireAdmin();
  if (!guard.ok) return guard.response;

  const categories = sqliteRepo.listCategories(true);
  const products = sqliteRepo.listProducts(true);
  const counts = new Map<string, number>();
  for (const p of products) {
    if (!p.isArchived) {
      counts.set(p.categoryId, (counts.get(p.categoryId) ?? 0) + 1);
    }
  }

  return NextResponse.json({
    categories: categories.map((c) => ({
      ...c,
      productsCount: counts.get(c.id) ?? 0,
    })),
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

  const parsed = categoryInputSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Проверьте поля категории." },
      { status: 400 }
    );
  }

  try {
    const created = sqliteRepo.createCategory(parsed.data);
    sqliteRepo.logAdminAction(
      guard.session.email,
      "create_category",
      "category",
      created.id,
      { name: created.name }
    );
    revalidatePublicSite();
    return NextResponse.json({ category: created }, { status: 201 });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Ошибка создания категории.";
    return NextResponse.json(
      { error: message.includes("UNIQUE") ? "Категория с таким slug уже есть." : message },
      { status: message.includes("UNIQUE") ? 409 : 400 }
    );
  }
}
