import React from "react";
import type { Metadata } from "next";
import {
  getActiveCategories,
  getPublishedProducts,
} from "@/lib/queries/storefront";
import { ProductsCatalogClient } from "@/components/storefront/ProductsCatalogClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Handicraft Catalogue",
  description:
    "Search and filter authentic Indian handicrafts across pottery, handloom textiles, home decor, jewellery, folk paintings, and woodcraft.",
};

export default async function ProductsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q : "";
  const category = typeof sp.category === "string" ? sp.category : "";
  const minPrice = typeof sp.minPrice === "string" ? sp.minPrice : "";
  const maxPrice = typeof sp.maxPrice === "string" ? sp.maxPrice : "";
  const minRating = typeof sp.minRating === "string" ? sp.minRating : "";
  const inStock = sp.inStock === "true";
  const deals = sp.deals === "true";
  const sort =
    typeof sp.sort === "string" &&
    ["newest", "price_asc", "price_desc", "rating"].includes(sp.sort)
      ? (sp.sort as "newest" | "price_asc" | "price_desc" | "rating")
      : "newest";
  const page =
    typeof sp.page === "string" ? Math.max(1, Number(sp.page) || 1) : 1;

  const [categories, { products, total }] = await Promise.all([
    getActiveCategories(),
    getPublishedProducts({
      q: q || undefined,
      category: category || undefined,
      minPrice: minPrice ? Number(minPrice) : undefined,
      maxPrice: maxPrice ? Number(maxPrice) : undefined,
      minRating: minRating ? Number(minRating) : undefined,
      inStockOnly: inStock,
      dealsOnly: deals,
      sort,
      page,
      pageSize: 12,
    }),
  ]);

  return (
    <div className="bg-cream min-h-[75vh]">
      <ProductsCatalogClient
        products={products}
        total={total}
        categories={categories}
        initialFilters={{
          q,
          category,
          minPrice,
          maxPrice,
          minRating,
          inStock,
          deals,
          sort,
          page,
        }}
      />
    </div>
  );
}
