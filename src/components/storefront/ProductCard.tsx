"use client";

import React from "react";
import Link from "next/link";
import Image from "next/image";
import { Heart, ShoppingBag, BadgeCheck } from "lucide-react";
import type { Product } from "@/types/database";
import { formatINR } from "@/lib/i18n/dictionaries";
import { useLocale } from "@/lib/i18n/context";
import { useStorefront } from "@/components/providers/StorefrontProvider";
import { StarRating } from "@/components/ui/StarRating";

export function ProductCard({ product }: { product: Product }) {
  const { locale, t } = useLocale();
  const { addToCart, toggleWishlist, wishlistIds } = useStorefront();

  const imageUrl =
    product.primary_image_url ||
    product.images?.[0] ||
    "/images/hero-crafts.jpg";
  const isWishlisted = wishlistIds.includes(product.id);
  const title = locale === "hi" && product.title_hi ? product.title_hi : product.title;
  const categoryName =
    locale === "hi" && product.category?.name_hi
      ? product.category.name_hi
      : product.category?.name ?? "";

  const outOfStock = product.stock_quantity <= 0;
  const lowStock =
    !outOfStock && product.stock_quantity <= product.low_stock_threshold;

  const hasDiscount =
    product.compare_at_price_inr &&
    Number(product.compare_at_price_inr) > Number(product.price_inr);

  return (
    <article className="group flex flex-col rounded-2xl border border-border-warm bg-surface overflow-hidden transition duration-300 hover:shadow-lg hover:-translate-y-0.5">
      <div className="relative aspect-[4/5] bg-cream-dark overflow-hidden">
        <Link href={`/products/${product.slug}`} className="block h-full w-full">
          <Image
            src={imageUrl}
            alt={title}
            fill
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
            className="object-cover transition duration-500 group-hover:scale-105"
          />
        </Link>

        {/* Wishlist button */}
        <button
          type="button"
          onClick={() => toggleWishlist(product.id)}
          aria-label={
            isWishlisted ? t.catalog.removeFromWishlist : t.catalog.saveToWishlist
          }
          className={`absolute top-3 right-3 flex h-9 w-9 items-center justify-center rounded-full backdrop-blur-sm transition ${
            isWishlisted
              ? "bg-terracotta text-white"
              : "bg-cream/90 text-earthy hover:bg-terracotta hover:text-white"
          }`}
        >
          <Heart className={`h-4 w-4 ${isWishlisted ? "fill-current" : ""}`} />
        </button>

        {/* Stock / featured badges */}
        <div className="absolute top-3 left-3 flex flex-col gap-1.5">
          {outOfStock && (
            <span className="rounded-full bg-espresso/85 px-2.5 py-1 text-[11px] font-medium text-cream">
              {t.catalog.outOfStock}
            </span>
          )}
          {lowStock && (
            <span className="rounded-full bg-amber-100/95 px-2.5 py-1 text-[11px] font-medium text-amber-900">
              {t.catalog.lowStock}
            </span>
          )}
        </div>
      </div>

      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-center justify-between gap-2 text-[11px] uppercase tracking-wider text-clay">
          <span className="truncate">{categoryName}</span>
          {product.origin_region && (
            <span className="truncate text-terracotta/90">
              {product.origin_region}
            </span>
          )}
        </div>

        <Link
          href={`/products/${product.slug}`}
          className="mt-1.5 font-serif text-lg font-semibold text-earthy line-clamp-2 hover:text-terracotta transition"
        >
          {title}
        </Link>

        {product.artisan && (
          <Link
            href={`/artisans/${product.artisan.slug}`}
            className="mt-1 inline-flex items-center gap-1 text-xs text-clay hover:text-terracotta"
          >
            <span className="truncate">by {product.artisan.studio_name}</span>
            {product.artisan.verified_badge && (
              <BadgeCheck className="h-3.5 w-3.5 text-sage shrink-0" />
            )}
          </Link>
        )}

        <div className="mt-2">
          <StarRating
            rating={Number(product.avg_rating)}
            reviewCount={product.review_count}
          />
        </div>

        <div className="mt-auto pt-4 flex items-center justify-between gap-2">
          <div>
            <span className="text-base font-bold text-espresso">
              {formatINR(Number(product.price_inr))}
            </span>
            {hasDiscount && (
              <span className="ml-2 text-xs text-clay line-through">
                {formatINR(Number(product.compare_at_price_inr))}
              </span>
            )}
          </div>

          <button
            type="button"
            disabled={outOfStock}
            onClick={() =>
              addToCart({
                productId: product.id,
                slug: product.slug,
                title: product.title,
                titleHi: product.title_hi,
                priceInr: Number(product.price_inr),
                image: imageUrl,
                artisanName: product.artisan?.studio_name ?? "HASTKALA Artisan",
                artisanSlug: product.artisan?.slug ?? "",
                stockQuantity: product.stock_quantity,
              })
            }
            className="inline-flex items-center gap-1.5 rounded-full bg-earthy px-3.5 py-2 text-xs font-medium text-cream transition hover:bg-terracotta disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <ShoppingBag className="h-3.5 w-3.5" />
            <span>{outOfStock ? t.catalog.outOfStock : t.catalog.addToCart}</span>
          </button>
        </div>
      </div>
    </article>
  );
}
