import React from "react";
import type { Metadata } from "next";
import { getCategories, getProducts, getSiteStats, getTags } from "@/lib/db";
import { BRAND } from "@/config/brand";
import { RibbonTitle } from "@/components/ui/Ornaments";
import { ProductsCatalog } from "@/components/products/ProductsCatalog";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Our Healthy Bakes & Snacks",
  description: `Explore all naturally made, preservative-free millet cakes, brownies, cookies, and traditional sweets from ${BRAND.name}.`,
};

export default async function ProductsPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string }>;
}) {
  const params = await searchParams;
  const [products, categories, tags, stats] = await Promise.all([
    getProducts(),
    getCategories(),
    getTags(),
    getSiteStats(),
  ]);

  return (
    <div className="mx-auto max-w-7xl px-4 pt-28 pb-20 sm:px-6 lg:px-8">
      <div className="mb-12">
        <RibbonTitle
          as="h1"
          eyebrow="Small-Batch Kitchen Menu"
          title="Our Wholesome Bakes"
          subtitle="Every snack is freshly prepared to order with sprouted millets, stone-milled grains, and unrefined jaggery."
        />
      </div>

      <ProductsCatalog
        initialProducts={products}
        categories={categories}
        tags={tags}
        hideEmptyCategories={stats.hide_empty_categories ?? false}
        initialCategory={params.category || "all"}
      />
    </div>
  );
}
