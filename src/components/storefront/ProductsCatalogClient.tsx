"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Search, SlidersHorizontal, RotateCcw, Store } from "lucide-react";
import type { Category, Product } from "@/types/database";
import { useLocale } from "@/lib/i18n/context";
import { ProductCard } from "@/components/storefront/ProductCard";
import { EmptyState } from "@/components/ui/EmptyState";

export function ProductsCatalogClient({
  products,
  total,
  categories,
  initialFilters,
}: {
  products: Product[];
  total: number;
  categories: Category[];
  initialFilters: {
    q: string;
    category: string;
    minPrice: string;
    maxPrice: string;
    minRating: string;
    sort: string;
    page: number;
  };
}) {
  const router = useRouter();
  const { locale, t } = useLocale();

  const [q, setQ] = useState(initialFilters.q);
  const [category, setCategory] = useState(initialFilters.category);
  const [minPrice, setMinPrice] = useState(initialFilters.minPrice);
  const [maxPrice, setMaxPrice] = useState(initialFilters.maxPrice);
  const [minRating, setMinRating] = useState(initialFilters.minRating);
  const [sort, setSort] = useState(initialFilters.sort);

  const pushFilters = (overrides?: Partial<typeof initialFilters>) => {
    const next = {
      q,
      category,
      minPrice,
      maxPrice,
      minRating,
      sort,
      page: 1,
      ...overrides,
    };

    const params = new URLSearchParams();
    if (next.q.trim()) params.set("q", next.q.trim());
    if (next.category) params.set("category", next.category);
    if (next.minPrice) params.set("minPrice", next.minPrice);
    if (next.maxPrice) params.set("maxPrice", next.maxPrice);
    if (next.minRating) params.set("minRating", next.minRating);
    if (next.sort && next.sort !== "newest") params.set("sort", next.sort);
    if (next.page > 1) params.set("page", String(next.page));

    const qs = params.toString();
    router.push(qs ? `/products?${qs}` : "/products");
  };

  const resetFilters = () => {
    setQ("");
    setCategory("");
    setMinPrice("");
    setMaxPrice("");
    setMinRating("");
    setSort("newest");
    router.push("/products");
  };

  const totalPages = Math.max(1, Math.ceil(total / 12));

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="mb-8">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-terracotta">
          HASTKALA Collection
        </p>
        <h1 className="mt-2 font-serif text-3xl sm:text-4xl font-bold text-earthy">
          {t.catalog.title}
        </h1>
        <p className="mt-2 text-sm text-clay">{t.catalog.subtitle}</p>
      </div>

      {/* Filters toolbar */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          pushFilters();
        }}
        className="rounded-2xl border border-border-warm bg-surface p-4 sm:p-5 mb-8 space-y-4 shadow-sm"
      >
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-4 relative">
            <Search className="h-4 w-4 text-clay absolute left-3.5 top-3" />
            <input
              type="search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder={t.catalog.searchPlaceholder}
              aria-label="Search crafts"
              className="w-full rounded-xl border border-border-warm bg-cream/50 pl-10 pr-4 py-2.5 text-sm text-espresso focus:border-terracotta focus:outline-none"
            />
          </div>

          <div className="md:col-span-3">
            <select
              value={category}
              onChange={(e) => {
                setCategory(e.target.value);
                pushFilters({ category: e.target.value });
              }}
              aria-label="Filter by category"
              className="w-full rounded-xl border border-border-warm bg-cream/50 px-3 py-2.5 text-sm text-espresso focus:border-terracotta focus:outline-none"
            >
              <option value="">{t.catalog.allCategories}</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.slug}>
                  {locale === "hi" && cat.name_hi ? cat.name_hi : cat.name}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <select
              value={minRating}
              onChange={(e) => {
                setMinRating(e.target.value);
                pushFilters({ minRating: e.target.value });
              }}
              aria-label="Minimum rating"
              className="w-full rounded-xl border border-border-warm bg-cream/50 px-3 py-2.5 text-sm text-espresso focus:border-terracotta focus:outline-none"
            >
              <option value="">{t.catalog.anyRating}</option>
              <option value="4">4★ &amp; above</option>
              <option value="3">3★ &amp; above</option>
            </select>
          </div>

          <div className="md:col-span-3">
            <select
              value={sort}
              onChange={(e) => {
                setSort(e.target.value);
                pushFilters({ sort: e.target.value });
              }}
              aria-label="Sort products"
              className="w-full rounded-xl border border-border-warm bg-cream/50 px-3 py-2.5 text-sm text-espresso focus:border-terracotta focus:outline-none"
            >
              <option value="newest">{t.catalog.sortNewest}</option>
              <option value="price_asc">{t.catalog.sortPriceAsc}</option>
              <option value="price_desc">{t.catalog.sortPriceDesc}</option>
              <option value="rating">{t.catalog.sortRating}</option>
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-clay">
              <SlidersHorizontal className="h-3.5 w-3.5" />
              Price Range:
            </span>
            <input
              type="number"
              min={0}
              value={minPrice}
              onChange={(e) => setMinPrice(e.target.value)}
              placeholder={t.catalog.minPrice}
              aria-label="Minimum price in INR"
              className="w-28 rounded-xl border border-border-warm bg-cream/50 px-3 py-1.5 text-xs text-espresso focus:border-terracotta focus:outline-none"
            />
            <span className="text-xs text-clay">–</span>
            <input
              type="number"
              min={0}
              value={maxPrice}
              onChange={(e) => setMaxPrice(e.target.value)}
              placeholder={t.catalog.maxPrice}
              aria-label="Maximum price in INR"
              className="w-28 rounded-xl border border-border-warm bg-cream/50 px-3 py-1.5 text-xs text-espresso focus:border-terracotta focus:outline-none"
            />
            <button
              type="submit"
              className="rounded-full bg-terracotta px-4 py-1.5 text-xs font-semibold text-white hover:bg-terracotta-dark transition"
            >
              {t.catalog.applyFilters}
            </button>
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1 rounded-full border border-border-warm px-3.5 py-1.5 text-xs font-medium text-clay hover:text-earthy transition"
            >
              <RotateCcw className="h-3 w-3" />
              {t.catalog.clearFilters}
            </button>
          </div>

          <p className="text-xs text-clay">
            {total} {total === 1 ? "craft" : "crafts"} found
          </p>
        </div>
      </form>

      {/* Product Grid */}
      {products.length === 0 ? (
        <EmptyState
          icon={<Store className="h-6 w-6" />}
          title={t.catalog.noProductsTitle}
          description={t.catalog.noProductsDesc}
          actionLabel={t.catalog.clearFilters}
          onAction={resetFilters}
        />
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {products.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>

          {totalPages > 1 && (
            <div className="mt-10 flex items-center justify-center gap-2">
              {Array.from({ length: totalPages }).map((_, idx) => {
                const pageNum = idx + 1;
                const active = pageNum === initialFilters.page;
                return (
                  <button
                    key={pageNum}
                    type="button"
                    onClick={() => pushFilters({ page: pageNum })}
                    className={`h-9 w-9 rounded-full text-xs font-semibold transition ${
                      active
                        ? "bg-terracotta text-white"
                        : "border border-border-warm bg-surface text-earthy hover:border-terracotta"
                    }`}
                  >
                    {pageNum}
                  </button>
                );
              })}
            </div>
          )}
        </>
      )}
    </div>
  );
}
