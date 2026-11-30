import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth/guard";
import { revalidatePublicSite } from "@/lib/cache";
import { sqliteRepo } from "@/lib/db/sqliteAdapter";
import { processAndStoreUploadedImage } from "@/lib/media/storage";

export const runtime = "nodejs";

export async function GET() {
  const guard = await requireAdmin();
  if (!guard.ok) return guard.response;

  const assets = sqliteRepo.listMediaAssets().map((m) => ({
    ...m,
    usageCount: sqliteRepo.findMediaUsageCount(m.url),
  }));

  return NextResponse.json({ assets });
}

export async function POST(request: Request) {
  const guard = await requireAdmin();
  if (!guard.ok) return guard.response;

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json({ error: "Ожидался multipart/form-data запрос." }, { status: 400 });
  }

  const file = formData.get("file");
  const altText = String(formData.get("altText") ?? "").trim().slice(0, 140);
  const focusX = Math.max(0, Math.min(100, Number(formData.get("focusX") ?? 50) || 50));
  const focusY = Math.max(0, Math.min(100, Number(formData.get("focusY") ?? 50) || 50));

  if (!(file instanceof File)) {
    return NextResponse.json({ error: "Файл не передан." }, { status: 400 });
  }

  try {
    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    const stored = await processAndStoreUploadedImage(buffer, file.type);

    const record = sqliteRepo.createMediaAsset({
      storageKey: stored.storageKey,
      url: stored.url,
      thumbUrl: stored.thumbUrl,
      altText: altText || file.name.replace(/\.[^.]+$/, ""),
      mimeType: stored.mimeType,
      sizeBytes: stored.sizeBytes,
      width: stored.width,
      height: stored.height,
      focusX,
      focusY,
      sourceKind: "upload",
    });

    sqliteRepo.logAdminAction(
      guard.session.email,
      "upload_media",
      "media",
      record.id,
      { url: record.url, bytes: record.sizeBytes }
    );
    revalidatePublicSite();
    return NextResponse.json({ asset: { ...record, usageCount: 0 } }, { status: 201 });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Не удалось обработать изображение.";
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}
