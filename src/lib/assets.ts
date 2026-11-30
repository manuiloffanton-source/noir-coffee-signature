export const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH || "";

/**
 * Добавляет префикс NEXT_PUBLIC_BASE_PATH к локальным путям (например, /images/...),
 * когда приложение собирается для GitHub Pages (/noir-coffee-signature).
 */
export function withBasePath(url: string): string {
  if (!url || !BASE_PATH) return url;
  if (!url.startsWith("/")) return url;
  if (url === BASE_PATH || url.startsWith(`${BASE_PATH}/`)) return url;
  return `${BASE_PATH}${url}`;
}

/**
 * Применяет withBasePath к каждому URL внутри строки srcSet.
 */
export function withBasePathSrcSet(srcSet: string): string {
  if (!srcSet || !BASE_PATH) return srcSet;
  return srcSet
    .split(",")
    .map((part) => {
      const trimmed = part.trim();
      if (!trimmed) return trimmed;
      const spaceIdx = trimmed.indexOf(" ");
      if (spaceIdx === -1) return withBasePath(trimmed);
      const url = trimmed.slice(0, spaceIdx);
      const descriptor = trimmed.slice(spaceIdx);
      return `${withBasePath(url)}${descriptor}`;
    })
    .join(", ");
}
