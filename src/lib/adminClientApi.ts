"use client";

import {
  handleStaticAdminRequest,
  handleStaticMediaUpload,
  IS_STATIC_EXPORT,
  type StaticApiResult,
} from "./staticCmsStore";

/**
 * Единая точка обращения клиентской админ-панели к API:
 * - На сервере (Node.js / SQLite / Supabase) отправляет реальные HTTP-запросы с HttpOnly cookie.
 * - В статическом режиме (GitHub Pages) делегирует в клиентскую CMS (localStorage).
 */
export async function adminApiRequest(
  path: string,
  options: {
    method?: string;
    body?: unknown;
  } = {}
): Promise<StaticApiResult> {
  const method = options.method ?? "GET";

  if (IS_STATIC_EXPORT) {
    return handleStaticAdminRequest(path, method, options.body);
  }

  try {
    const res = await fetch(path, {
      method,
      headers:
        options.body !== undefined ? { "Content-Type": "application/json" } : undefined,
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
    });
    const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
    return {
      ok: res.ok,
      status: res.status,
      data,
    };
  } catch {
    return {
      ok: false,
      status: 0,
      data: { error: "Сетевая ошибка при обращении к серверу." },
    };
  }
}

export async function adminUploadImage(
  file: File,
  meta: { altText: string; focusX: number; focusY: number },
  onProgress?: (pct: number) => void
): Promise<StaticApiResult> {
  if (IS_STATIC_EXPORT) {
    onProgress?.(40);
    const res = await handleStaticMediaUpload(file, meta);
    onProgress?.(100);
    return res;
  }

  return new Promise<StaticApiResult>((resolve) => {
    const formData = new FormData();
    formData.append("file", file);
    formData.append("altText", meta.altText.trim());
    formData.append("focusX", String(meta.focusX));
    formData.append("focusY", String(meta.focusY));

    const xhr = new XMLHttpRequest();
    xhr.open("POST", "/api/admin/media", true);
    xhr.upload.onprogress = (evt) => {
      if (evt.lengthComputable && onProgress) {
        onProgress(Math.min(95, Math.round((evt.loaded / evt.total) * 100)));
      }
    };
    xhr.onload = () => {
      onProgress?.(100);
      try {
        const data = JSON.parse(xhr.responseText || "{}") as Record<string, unknown>;
        resolve({
          ok: xhr.status >= 200 && xhr.status < 300,
          status: xhr.status,
          data,
        });
      } catch {
        resolve({
          ok: false,
          status: xhr.status,
          data: { error: "Неожиданный ответ сервера при загрузке." },
        });
      }
    };
    xhr.onerror = () => {
      resolve({
        ok: false,
        status: 0,
        data: { error: "Сетевая ошибка при загрузке файла." },
      });
    };
    xhr.send(formData);
  });
}
