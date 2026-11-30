"use client";

import { useState, useRef } from "react";
import { Upload, Trash2, Crosshair, AlertCircle, CheckCircle2 } from "lucide-react";
import type { MediaAssetWithUsage } from "./types";

interface AdminMediaTabProps {
  assets: MediaAssetWithUsage[];
  onRefresh: () => Promise<void>;
  onNotify: (msg: string, isError?: boolean) => void;
}

export function AdminMediaTab({ assets, onRefresh, onNotify }: AdminMediaTabProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [altText, setAltText] = useState("");
  const [focusX, setFocusX] = useState(50);
  const [focusY, setFocusY] = useState(50);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [activeFocusAssetId, setActiveFocusAssetId] = useState<string | null>(null);

  function handleUpload(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedFile) {
      setUploadError("Выберите файл изображения (JPEG, PNG, WebP или AVIF).");
      return;
    }

    setUploadError(null);
    setUploading(true);
    setProgress(5);

    const formData = new FormData();
    formData.append("file", selectedFile);
    formData.append("altText", altText.trim());
    formData.append("focusX", String(focusX));
    formData.append("focusY", String(focusY));

    const xhr = new XMLHttpRequest();
    xhr.open("POST", "/api/admin/media", true);

    xhr.upload.onprogress = (evt) => {
      if (evt.lengthComputable) {
        const pct = Math.min(95, Math.round((evt.loaded / evt.total) * 100));
        setProgress(pct);
      }
    };

    xhr.onload = async () => {
      setUploading(false);
      setProgress(100);
      try {
        const data = JSON.parse(xhr.responseText || "{}") as { error?: string };
        if (xhr.status >= 200 && xhr.status < 300) {
          setSelectedFile(null);
          setAltText("");
          if (fileInputRef.current) fileInputRef.current.value = "";
          onNotify("Изображение оптимизировано в WebP и добавлено в медиатеку.");
          await onRefresh();
        } else {
          setUploadError(data.error ?? "Сервер отклонил файл.");
        }
      } catch {
        setUploadError("Неожиданный ответ сервера при загрузке.");
      }
    };

    xhr.onerror = () => {
      setUploading(false);
      setUploadError("Сетевая ошибка при загрузке файла.");
    };

    xhr.send(formData);
  }

  async function handleImageFocusClick(
    asset: MediaAssetWithUsage,
    evt: React.MouseEvent<HTMLDivElement>
  ) {
    const rect = evt.currentTarget.getBoundingClientRect();
    const x = Math.round(((evt.clientX - rect.left) / rect.width) * 100);
    const y = Math.round(((evt.clientY - rect.top) / rect.height) * 100);
    const clampedX = Math.max(0, Math.min(100, x));
    const clampedY = Math.max(0, Math.min(100, y));

    const res = await fetch(`/api/admin/media/${asset.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ focusX: clampedX, focusY: clampedY }),
    });
    if (res.ok) {
      setActiveFocusAssetId(null);
      onNotify(`Фокус-точка обновлена: ${clampedX}% × ${clampedY}%`);
      await onRefresh();
    } else {
      onNotify("Не удалось обновить фокус-точку.", true);
    }
  }

  async function handleDelete(asset: MediaAssetWithUsage) {
    const res = await fetch(`/api/admin/media/${asset.id}`, {
      method: "DELETE",
    });
    const data = (await res.json()) as { error?: string };
    if (!res.ok) {
      onNotify(data.error ?? "Не удалось удалить файл.", true);
      return;
    }
    onNotify("Файл удалён из хранилища и базы.");
    await onRefresh();
  }

  return (
    <div className="space-y-6">
      <div className="bg-white border border-[#E4DFD5] p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-[#EFECE4]">
          <div>
            <h2 className="font-serif text-2xl text-[#141414]">Загрузка фотографии</h2>
            <p className="text-xs text-[#5D554B] mt-0.5">
              Проверка MIME и сигнатуры файла, удаление EXIF-метаданных, автоконвертация в WebP (full + thumb).
            </p>
          </div>
          <span className="text-[11px] uppercase tracking-[0.16em] text-[#7A6F63]">
            JPEG / PNG / WebP / AVIF • до 10 МБ
          </span>
        </div>

        {uploadError && (
          <div className="mt-4 flex items-start gap-2 border border-[#8E3B2E]/30 bg-[#FDF5F3] p-3 text-xs text-[#7B281B]">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{uploadError}</span>
          </div>
        )}

        <form onSubmit={handleUpload} className="mt-4 grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
          <div className="md:col-span-4">
            <label className="block text-[11px] uppercase tracking-[0.16em] text-[#5D554B] mb-1.5">
              Файл
            </label>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/avif"
              onChange={(e) => {
                setSelectedFile(e.target.files?.[0] ?? null);
                setUploadError(null);
              }}
              className="w-full text-xs text-[#5D554B] file:mr-3 file:py-2 file:px-3 file:border file:border-[#DDD6C9] file:bg-[#FAF8F4] file:text-xs file:text-[#141414] cursor-pointer"
            />
          </div>

          <div className="md:col-span-4">
            <label className="block text-[11px] uppercase tracking-[0.16em] text-[#5D554B] mb-1.5">
              Alt-описание (для доступности и SEO)
            </label>
            <input
              type="text"
              value={altText}
              onChange={(e) => setAltText(e.target.value)}
              placeholder="Фисташковый круассан на утреннем солнце"
              className="w-full h-10 px-3 bg-[#FAF8F4] border border-[#DDD6C9] text-sm"
            />
          </div>

          <div className="md:col-span-2 grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[10px] uppercase tracking-[0.14em] text-[#5D554B] mb-1.5">
                Фокус X%
              </label>
              <input
                type="number"
                min={0}
                max={100}
                value={focusX}
                onChange={(e) => setFocusX(Number(e.target.value))}
                className="w-full h-10 px-2.5 bg-[#FAF8F4] border border-[#DDD6C9] text-sm"
              />
            </div>
            <div>
              <label className="block text-[10px] uppercase tracking-[0.14em] text-[#5D554B] mb-1.5">
                Фокус Y%
              </label>
              <input
                type="number"
                min={0}
                max={100}
                value={focusY}
                onChange={(e) => setFocusY(Number(e.target.value))}
                className="w-full h-10 px-2.5 bg-[#FAF8F4] border border-[#DDD6C9] text-sm"
              />
            </div>
          </div>

          <div className="md:col-span-2">
            <button
              type="submit"
              disabled={uploading}
              className="w-full h-10 bg-[#141414] text-[#F5F2EC] text-xs uppercase tracking-[0.16em] inline-flex items-center justify-center gap-2 hover:bg-[#2B2723] disabled:opacity-60 cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" />
              {uploading ? `${progress}%` : "Загрузить"}
            </button>
          </div>
        </form>

        {uploading && (
          <div className="mt-3 w-full h-1.5 bg-[#EDE8DE] overflow-hidden">
            <div
              className="h-full bg-[#141414] transition-all duration-150"
              style={{ width: `${progress}%` }}
            />
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {assets.map((asset) => {
          const isFocusMode = activeFocusAssetId === asset.id;
          return (
            <div key={asset.id} className="bg-white border border-[#E4DFD5] flex flex-col">
              <div
                onClick={(e) => {
                  if (isFocusMode) {
                    void handleImageFocusClick(asset, e);
                  }
                }}
                className={`relative aspect-[4/3] bg-[#EAE5DC] overflow-hidden ${
                  isFocusMode ? "cursor-crosshair ring-2 ring-[#141414]" : ""
                }`}
              >
                <img
                  src={asset.thumbUrl || asset.url}
                  alt={asset.altText || "NOIR media"}
                  style={{ objectPosition: `${asset.focusX}% ${asset.focusY}%` }}
                  className="w-full h-full object-cover"
                />
                <div
                  className="absolute w-3.5 h-3.5 -ml-1.5 -mt-1.5 rounded-full border-2 border-white bg-[#141414]/80 pointer-events-none shadow"
                  style={{ left: `${asset.focusX}%`, top: `${asset.focusY}%` }}
                />
                {isFocusMode && (
                  <div className="absolute inset-x-0 bottom-0 bg-[#141414]/85 text-white text-[11px] px-2.5 py-1.5 text-center">
                    Кликните по центру главного объекта
                  </div>
                )}
              </div>

              <div className="p-3.5 flex-1 flex flex-col justify-between gap-3">
                <div>
                  <div className="text-xs font-medium text-[#141414] line-clamp-1">
                    {asset.altText || asset.storageKey}
                  </div>
                  <div className="mt-1 text-[11px] text-[#6B6257] flex flex-wrap gap-x-2 gap-y-0.5">
                    <span>{asset.width}×{asset.height}</span>
                    <span>• {(asset.sizeBytes / 1024).toFixed(0)} КБ</span>
                    <span>• Исп: {asset.usageCount}</span>
                  </div>
                  <div className="mt-1 text-[10px] font-mono text-[#8A8073] truncate">
                    {asset.url}
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#EFECE4]">
                  <button
                    type="button"
                    onClick={() =>
                      setActiveFocusAssetId(isFocusMode ? null : asset.id)
                    }
                    className={`h-8 px-2.5 text-[11px] border inline-flex items-center gap-1 cursor-pointer ${
                      isFocusMode
                        ? "border-[#141414] bg-[#141414] text-white"
                        : "border-[#DDD6C9] bg-[#FAF8F4] text-[#141414]"
                    }`}
                  >
                    <Crosshair className="w-3 h-3" />
                    {isFocusMode ? "Отмена" : `Фокус ${asset.focusX}/${asset.focusY}`}
                  </button>

                  {asset.sourceKind === "upload" ? (
                    <button
                      type="button"
                      onClick={() => handleDelete(asset)}
                      title={
                        asset.usageCount > 0
                          ? "Используется в меню (сервер защитит от удаления)"
                          : "Удалить файл"
                      }
                      className="h-8 px-2.5 border border-[#E5C9C4] bg-[#FDF5F3] text-[#7B281B] text-[11px] inline-flex items-center gap-1 hover:bg-[#F9E7E3] cursor-pointer"
                    >
                      <Trash2 className="w-3 h-3" />
                      Удалить
                    </button>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-[10px] uppercase tracking-[0.12em] text-[#8A8073]">
                      <CheckCircle2 className="w-3 h-3" />
                      Seed
                    </span>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
