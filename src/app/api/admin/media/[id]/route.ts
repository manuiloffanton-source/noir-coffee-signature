import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth/guard";
import { revalidatePublicSite } from "@/lib/cache";
import { sqliteRepo } from "@/lib/db/sqliteAdapter";
import { deleteStoredImageFiles } from "@/lib/media/storage";

export const runtime = "nodejs";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const guard = await requireAdmin();
  if (!guard.ok) return guard.response;

  const { id } = await context.params;
  let body: { focusX?: number; focusY?: number; altText?: string };
  try {
    body = (await request.json()) as { focusX?: number; focusY?: number; altText?: string };
  } catch {
    return NextResponse.json({ error: "Некорректный JSON." }, { status: 400 });
  }

  const focusX = Math.max(0, Math.min(100, Number(body.focusX ?? 50)));
  const focusY = Math.max(0, Math.min(100, Number(body.focusY ?? 50)));
  const updated = sqliteRepo.updateMediaFocus(
    id,
    focusX,
    focusY,
    typeof body.altText === "string" ? body.altText.trim().slice(0, 140) : undefined
  );

  if (!updated) {
    return NextResponse.json({ error: "Медиа-файл не найден." }, { status: 404 });
  }

  sqliteRepo.logAdminAction(guard.session.email, "update_media_focus", "media", id, {
    focusX,
    focusY,
  });
  revalidatePublicSite();
  return NextResponse.json({ asset: updated });
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const guard = await requireAdmin();
  if (!guard.ok) return guard.response;

  const { id } = await context.params;
  const asset = sqliteRepo.listMediaAssets().find((m) => m.id === id);
  if (!asset) {
    return NextResponse.json({ error: "Изображение не найдено." }, { status: 404 });
  }
  if (asset.sourceKind === "seed") {
    return NextResponse.json(
      { error: "Базовые seed-изображения защищены от удаления." },
      { status: 400 }
    );
  }

  const res = sqliteRepo.deleteMediaAsset(id);
  if (!res.deleted) {
    return NextResponse.json({ error: res.error }, { status: 409 });
  }

  if (res.storageKey) {
    deleteStoredImageFiles(res.storageKey);
  }
  sqliteRepo.logAdminAction(guard.session.email, "delete_media", "media", id);
  revalidatePublicSite();
  return NextResponse.json({ ok: true });
}
