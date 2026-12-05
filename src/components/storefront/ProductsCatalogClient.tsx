"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Search,
  SlidersHorizontal,
  RotateCcw,
  Store,
  X,
} from "lucide-react";
import type { Category, Product } from "@/types/database";
import { useLocale } from "@/lib/i18n/context";
import { ProductCard } from "@/components/storefront/ProductCard";
import { EmptyState } from "@/components/ui/EmptyState";

const PRICE_PRESETS = [
  { label: "Under ₹500", min: "", max: "500" },
  { label: "₹500 – ₹1,499", min: "500", max: "1499" },
  { label: "₹1,500 – ₹3,000", min: "1500", max: "3000" },
  { label: "₹3,000 – ₹7,500", min: "3000", max: "7500" },
  { label: "Above ₹7,500", min: "7500", max: "" },
];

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
    inStock: boolean;
    deals: boolean;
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
  const [inStock, setInStock] = useState(initialFilters.inStock);
  const [deals, setDeals] = useState(initialFilters.deals);
  const [sort, setSort] = useState(initialFilters.sort);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const pushFilters = (overrides?: Partial<typeof initialFilters>) => {
    const next = {
      q,
      category,
      minPrice,
      maxPrice,
      minRating,
      inStock,
      deals,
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
    if (next.inStock) params.set("inStock", "true");
    if (next.deals) params.set("deals", "true");
    if (next.sort && next.sort !== "newest") params.set("sort", next.sort);
    if (next.page > 1) params.set("page", String(next.page));

    const qs = params.toString();
    router.push(qs ? `/products?${qs}` : "/products");
    setMobileFiltersOpen(false);
  };

  const resetFilters = () => {
    setQ("");
    setCategory("");
    setMinPrice("");
    setMaxPrice("");
    setMinRating("");
    setInStock(false);
    setDeals(false);
    setSort("newest");
    router.push("/products");
    setMobileFiltersOpen(false);
  };

  const totalPages = Math.max(1, Math.ceil(total / 12));

  const FilterPanel = (
    <div className="space-y-6">
      {/* Categories */}
      <div>
        <h2 className="text-xs font-bold uppercase tracking-wider text-earthy mb-2.5">
          Department / Craft
        </h2>
        <div className="space-y-1.5 text-sm">
          <button
            type="button"
            onClick={() => {
              setCategory("");
              pushFilters({ category: "" });
            }}
            className={`block w-full text-left rounded-lg px-2.5 py-1.5 text-xs transition ${
              category === ""
                ? "bg-terracotta-soft text-terracotta-dark font-semibold"
                : "text-clay hover:bg-cream-dark"
            }`}
          >
            {t.catalog.allCategories}
          </button>
          {categories.map((cat) => {
            const label =
              locale === "hi" && cat.name_hi ? cat.name_hi : cat.name;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => {
                  setCategory(cat.slug);
                  pushFilters({ category: cat.slug });
                }}
                className={`block w-full text-left rounded-lg px-2.5 py-1.5 text-xs transition ${
                  category === cat.slug
                    ? "bg-terracotta-soft text-terracotta-dark font-semibold"
                    : "text-clay hover:bg-cream-dark"
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Price Presets + Custom */}
      <div className="pt-4 border-t border-border-warm">
        <h2 className="text-xs font-bold uppercase tracking-wider text-earthy mb-2.5">
          Price (INR)
        </h2>
        <div className="space-y-1.5 mb-3">
          {PRICE_PRESETS.map((preset) => {
            const active =
              minPrice === preset.min && maxPrice === preset.max;
            return (
              <button
                key={preset.label}
                type="button"
                onClick={() => {
                  setMinPrice(preset.min);
                  setMaxPrice(preset.max);
                  pushFilters({ minPrice: preset.min, maxPrice: preset.max });
                }}
                className={`block w-full text-left rounded-lg px-2.5 py-1.5 text-xs transition ${
                  active
                    ? "bg-terracotta-soft text-terracotta-dark font-semibold"
                    : "text-clay hover:bg-cream-dark"
                }`}
              >
                {preset.label}
              </button>
            );
          })}
        </div>
        <div className="flex items-center gap-1.5">
          <input
            type="number"
            min={0}
            value={minPrice}
            onChange={(e) => setMinPrice(e.target.value)}
            placeholder="₹ Min"
            className="w-full rounded-lg border border-border-warm bg-cream/60 px-2.5 py-1.5 text-xs"
          />
          <span className="text-xs text-clay">–</span>
          <input
            type="number"
            min={0}
            value={maxPrice}
            onChange={(e) => setMaxPrice(e.target.value)}
            placeholder="₹ Max"
            className="w-full rounded-lg border border-border-warm bg-cream/60 px-2.5 py-1.5 text-xs"
          />
          <button
            type="button"
            onClick={() => pushFilters()}
            className="rounded-lg bg-earthy px-2.5 py-1.5 text-xs font-semibold text-cream hover:bg-terracotta"
          >
            Go
          </button>
        </div>
      </div>

      {/* Customer Rating */}
      <div className="pt-4 border-t border-border-warm">
        <h2 className="text-xs font-bold uppercase tracking-wider text-earthy mb-2.5">
          Customer Rating
        </h2>
        <div className="space-y-1.5 text-xs">
          {[
            { label: "4★ & above", value: "4" },
            { label: "3★ & above", value: "3" },
            { label: "Any rating", value: "" },
          ].map((opt) => (
            <button
              key={opt.label}
              type="button"
              onClick={() => {
                setMinRating(opt.value);
                pushFilters({ minRating: opt.value });
              }}
              className={`block w-full text-left rounded-lg px-2.5 py-1.5 transition ${
                minRating === opt.value
                  ? "bg-terracotta-soft text-terracotta-dark font-semibold"
                  : "text-clay hover:bg-cream-dark"
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Availability & Deals */}
      <div className="pt-4 border-t border-border-warm space-y-2.5 text-xs">
        <h2 className="text-xs font-bold uppercase tracking-wider text-earthy">
          Availability &amp; Offers
        </h2>
        <label className="flex items-center gap-2 cursor-pointer text-earthy">
          <input
            type="checkbox"
            checked={inStock}
            onChange={(e) => {
              setInStock(e.target.checked);
              pushFilters({ inStock: e.target.checked });
            }}
            className="accent-terracotta"
          />
          In Stock Only
        </label>
        <label className="flex items-center gap-2 cursor-pointer text-earthy">
          <input
            type="checkbox"
            checked={deals}
            onChange={(e) => {
              setDeals(e.target.checked);
              pushFilters({ deals: e.target.checked });
            }}
            className="accent-terracotta"
          />
          Craft Deals &amp; Discounts
        </label>
      </div>

      <button
        type="button"
        onClick={resetFilters}
        className="w-full inline-flex items-center justify-center gap-1.5 rounded-full border border-border-warm py-2 text-xs font-semibold text-clay hover:text-earthy"
      >
        <RotateCcw className="h-3.5 w-3.5" />
        {t.catalog.clearFilters}
      </button>
    </div>
  );

  return (
    <div className="max-w-[1400px] mx-auto px-4 sm:px-6 py-8">
      {/* Top Results & Search Bar */}
      <div className="rounded-2xl border border-border-warm bg-surface p-4 mb-6 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-sm">
        <div>
          <h1 className="font-serif text-2xl sm:text-3xl font-bold text-earthy">
            {t.catalog.title}
          </h1>
          <p className="text-xs text-clay mt-0.5">
            {total} {total === 1 ? "result" : "results"}
            {q ? ` for "${q}"` : ""}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              pushFilters();
            }}
            className="relative flex-1 sm:w-64"
          >
            <Search className="h-3.5 w-3.5 text-clay absolute left-3 top-2.5" />
            <input
              type="search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder={t.catalog.searchPlaceholder}
              className="w-full rounded-full border border-border-warm bg-cream/60 pl-8 pr-3 py-1.5 text-xs text-espresso focus:border-terracotta focus:outline-none"
            />
          </form>

          <button
            type="button"
            onClick={() => setMobileFiltersOpen(true)}
            className="lg:hidden inline-flex items-center gap-1.5 rounded-full border border-border-warm px-4 py-1.5 text-xs font-semibold text-earthy"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            Filters
          </button>

          <select
            value={sort}
            onChange={(e) => {
              setSort(e.target.value);
              pushFilters({ sort: e.target.value });
            }}
            aria-label="Sort products"
            className="rounded-full border border-border-warm bg-cream/60 px-3.5 py-1.5 text-xs font-medium text-earthy focus:border-terracotta focus:outline-none"
          >
            <option value="newest">{t.catalog.sortNewest}</option>
            <option value="price_asc">{t.catalog.sortPriceAsc}</option>
            <option value="price_desc">{t.catalog.sortPriceDesc}</option>
            <option value="rating">{t.catalog.sortRating}</option>
          </select>
        </div>
      </div>

      {/* Main Split: Left Faceted Sidebar + Product Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <aside className="hidden lg:block lg:col-span-3">
          <div className="rounded-2xl border border-border-warm bg-surface p-5 sticky top-28">
            {FilterPanel}
          </div>
        </aside>

        <div className="lg:col-span-9">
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
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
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
      </div>

      {/* Mobile Filters Drawer */}
      {mobileFiltersOpen && (
        <div className="fixed inset-0 z-50 lg:hidden bg-espresso/50 flex justify-end">
          <div className="w-80 max-w-full bg-surface h-full p-5 overflow-y-auto shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-border-warm">
              <span className="font-serif text-xl font-bold text-earthy">
                Filters
              </span>
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                aria-label="Close filters"
              >
                <X className="h-5 w-5 text-earthy" />
              </button>
            </div>
            {FilterPanel}
          </div>
        </div>
      )}
    </div>
  );
}
