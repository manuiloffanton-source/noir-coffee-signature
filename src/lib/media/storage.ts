import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";

export const MAX_UPLOAD_BYTES = 8 * 1024 * 1024; // 8 МБ
export const ALLOWED_UPLOAD_MIME = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/avif",
]);

const UPLOAD_ROOT = path.join(process.cwd(), "storage", "uploads");
const FULL_DIR = path.join(UPLOAD_ROOT, "full");
const THUMB_DIR = path.join(UPLOAD_ROOT, "thumb");

export interface ProcessedImageResult {
  storageKey: string;
  url: string;
  thumbUrl: string;
  mimeType: string;
  sizeBytes: number;
  width: number;
  height: number;
}

/**
 * Безопасный пайплайн обработки пользовательских фотографий:
 * - Проверяет допустимый MIME и реальные байты изображения через sharp (отклоняет HTML, SVG, JS, EXE).
 * - Удаляет EXIF/метаданные (.rotate() без keepMetadata).
 * - Оптимизирует до WebP в двух размерах: полный (<= 1400px) и миниатюра (400px).
 * - Сохраняет в объектное локальное хранилище (storage/uploads/), а не в БД в виде Base64.
 */
export async function processAndStoreUploadedImage(
  buffer: Buffer,
  declaredMime: string
): Promise<ProcessedImageResult> {
  if (!ALLOWED_UPLOAD_MIME.has(declaredMime)) {
    throw new Error("Неподдерживаемый формат файла. Разрешены JPG, PNG, WebP и AVIF.");
  }

  if (buffer.byteLength === 0 || buffer.byteLength > MAX_UPLOAD_BYTES) {
    throw new Error("Размер файла должен быть от 1 байта до 8 МБ.");
  }

  // Строгая проверка сигнатуры через декодер изображений sharp
  let meta: sharp.Metadata;
  try {
    meta = await sharp(buffer, { failOn: "error" }).metadata();
  } catch {
    throw new Error("Файл не является корректным растровым изображением.");
  }

  if (!meta.width || !meta.height || !meta.format) {
    throw new Error("Не удалось определить размеры изображения.");
  }

  const allowedFormats = new Set(["jpeg", "png", "webp", "heif", "avif"]);
  if (!allowedFormats.has(meta.format)) {
    throw new Error("Запрещённый внутренний формат файла.");
  }

  fs.mkdirSync(FULL_DIR, { recursive: true });
  fs.mkdirSync(THUMB_DIR, { recursive: true });

  const id = crypto.randomUUID();
  const filename = `${id}.webp`;
  const fullPath = path.join(FULL_DIR, filename);
  const thumbPath = path.join(THUMB_DIR, filename);

  // Удаляем EXIF/GPS-метаданные, сохраняя корректную ориентацию
  const fullOut = await sharp(buffer)
    .rotate()
    .resize({ width: 1400, height: 1400, fit: "inside", withoutEnlargement: true })
    .webp({ quality: 82 })
    .toFile(fullPath);

  await sharp(buffer)
    .rotate()
    .resize({ width: 420, height: 420, fit: "inside", withoutEnlargement: true })
    .webp({ quality: 74 })
    .toFile(thumbPath);

  return {
    storageKey: filename,
    url: `/api/media/full/${filename}`,
    thumbUrl: `/api/media/thumb/${filename}`,
    mimeType: "image/webp",
    sizeBytes: fullOut.size,
    width: fullOut.width,
    height: fullOut.height,
  };
}

export function deleteStoredImageFiles(storageKey: string) {
  if (!/^[a-z0-9-]+\.webp$/i.test(storageKey)) return;
  for (const dir of [FULL_DIR, THUMB_DIR]) {
    const p = path.join(dir, storageKey);
    if (fs.existsSync(p)) {
      fs.unlinkSync(p);
    }
  }
}

export function resolveSafeUploadPath(variant: string, filename: string): string | null {
  if (variant !== "full" && variant !== "thumb") return null;
  if (!/^[a-z0-9-]+\.webp$/i.test(filename)) return null;
  const target = path.resolve(UPLOAD_ROOT, variant, filename);
  if (!target.startsWith(path.resolve(UPLOAD_ROOT))) return null;
  return fs.existsSync(target) ? target : null;
}
