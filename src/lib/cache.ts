import { revalidatePath } from "next/cache";

/**
 * Мгновенная серверная инвалидация кеша публичных страниц после любых изменений в админке.
 */
export function revalidatePublicSite(productSlug?: string) {
  try {
    revalidatePath("/");
    revalidatePath("/menu");
    revalidatePath("/about");
    revalidatePath("/contacts");
    if (productSlug) {
      revalidatePath(`/menu/${productSlug}`);
    }
  } catch {
    // Игнорируем вне контекста Next.js запроса (например, при CLI-сиде)
  }
}
