import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth/guard";
import { revalidatePublicSite } from "@/lib/cache";
import { sqliteRepo } from "@/lib/db/sqliteAdapter";
import { productInputSchema } from "@/lib/validation";

export const runtime = "nodejs";

export async function GET() {
  const guard = await requireAdmin();
  if (!guard.ok) return guard.response;

  return NextResponse.json({
    products: sqliteRepo.listProducts(true),
    categories: sqliteRepo.listCategories(true),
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

  const parsed = productInputSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Ошибка валидации продукта." },
      { status: 400 }
    );
  }

  try {
    const created = sqliteRepo.createProduct({
      ...parsed.data,
      allergens: parsed.data.allergens ?? null,
    });
    sqliteRepo.logAdminAction(
      guard.session.email,
      "create_product",
      "product",
      created.id,
      { name: created.name, price: created.basePriceRub }
    );
    revalidatePublicSite(created.slug);
    return NextResponse.json({ product: created }, { status: 201 });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Ошибка сохранения.";
    const status = message.includes("UNIQUE") ? 409 : 400;
    return NextResponse.json(
      { error: status === 409 ? "Позиция с таким slug уже существует." : message },
      { status }
    );
  }
}
