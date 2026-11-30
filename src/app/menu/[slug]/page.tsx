import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { ProductDetailClient } from "@/components/menu/ProductDetailClient";
import { getPublicMenuBundle, getPublicProductBySlug } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const product = await getPublicProductBySlug(slug);
  if (!product) {
    return { title: "Позиция не найдена" };
  }
  return {
    title: product.name,
    description: product.shortDescription,
    openGraph: {
      title: `${product.name} · noir.`,
      description: product.shortDescription,
    },
  };
}

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const bundle = await getPublicMenuBundle();
  const product = bundle.products.find((p) => p.slug === slug);

  if (!product) {
    notFound();
  }

  const related = bundle.products
    .filter((p) => p.categoryId === product.categoryId && p.id !== product.id)
    .slice(0, 3);

  return (
    <>
      <SiteHeader brandName={bundle.settings.brandName} />
      <Suspense fallback={<div className="min-h-svh bg-ivory" />}>
        <ProductDetailClient product={product} relatedProducts={related} />
      </Suspense>
      <SiteFooter settings={bundle.settings} />
    </>
  );
}
