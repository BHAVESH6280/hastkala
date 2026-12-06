"use client";

import React from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  Heart,
  ShoppingCart,
  BadgeCheck,
  Star,
  Zap,
  Truck,
} from "lucide-react";
import type { Product } from "@/types/database";
import { formatINR, getLocalizedProductContent } from "@/lib/i18n/dictionaries";
import { useLocale } from "@/lib/i18n/context";
import { useStorefront } from "@/components/providers/StorefrontProvider";

export function ProductCard({ product }: { product: Product }) {
  const router = useRouter();
  const { locale, t } = useLocale();
  const { addToCart, toggleWishlist, wishlistIds } = useStorefront();

  const imageUrl =
    product.primary_image_url ||
    product.images?.[0] ||
    "/images/hero-crafts.jpg";
  const isWishlisted = wishlistIds.includes(product.id);
  const localized = getLocalizedProductContent(product, locale);
  const title = localized.title;
  const categoryName =
    locale === "hi" && product.category?.name_hi
      ? product.category.name_hi
      : product.category?.name ?? "";

  const outOfStock = product.stock_quantity <= 0;
  const lowStock =
    !outOfStock && product.stock_quantity <= product.low_stock_threshold;

  const price = Number(product.price_inr);
  const compareAt = product.compare_at_price_inr
    ? Number(product.compare_at_price_inr)
    : null;
  const hasDiscount = compareAt !== null && compareAt > price;
  const discountPct = hasDiscount
    ? Math.round(((compareAt - price) / compareAt) * 100)
    : 0;

  const cartPayload = {
    productId: product.id,
    slug: product.slug,
    title: product.title,
    titleHi: product.title_hi,
    priceInr: price,
    image: imageUrl,
    artisanName: product.artisan?.studio_name ?? "HASTKALA Artisan",
    artisanSlug: product.artisan?.slug ?? "",
    stockQuantity: product.stock_quantity,
  };

  const handleBuyNow = async () => {
    await addToCart(cartPayload, 1);
    router.push("/checkout");
  };

  return (
    <article className="group flex flex-col rounded-2xl border border-border-warm bg-surface overflow-hidden transition duration-200 hover:shadow-lg hover:border-terracotta/40">
      <div className="relative aspect-[4/4.3] bg-cream-dark overflow-hidden">
        <Link href={`/products/${product.slug}`} className="relative block h-full w-full">
          <Image
            src={imageUrl}
            alt={title}
            fill
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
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
          className={`absolute top-2.5 right-2.5 flex h-8 w-8 items-center justify-center rounded-full shadow-sm backdrop-blur-sm transition ${
            isWishlisted
              ? "bg-terracotta text-white"
              : "bg-cream/90 text-earthy hover:bg-terracotta hover:text-white"
          }`}
        >
          <Heart className={`h-4 w-4 ${isWishlisted ? "fill-current" : ""}`} />
        </button>

        {/* Discount / Stock badges */}
        <div className="absolute top-2.5 left-2.5 flex flex-col gap-1">
          {discountPct > 0 && (
            <span className="rounded-md bg-terracotta px-2 py-0.5 text-[11px] font-bold text-white shadow-sm">
              {discountPct}% OFF
            </span>
          )}
          {outOfStock && (
            <span className="rounded-md bg-espresso/90 px-2 py-0.5 text-[11px] font-medium text-cream">
              {t.catalog.outOfStock}
            </span>
          )}
          {lowStock && (
            <span className="rounded-md bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-900">
              Only {product.stock_quantity} left
            </span>
          )}
        </div>
      </div>

      <div className="flex flex-1 flex-col p-3.5 space-y-2">
        <div className="flex items-center justify-between gap-2 text-[11px] text-clay">
          <span className="uppercase tracking-wider truncate">
            {categoryName}
          </span>
          {product.origin_region && (
            <span className="truncate text-terracotta font-medium">
              {product.origin_region}
            </span>
          )}
        </div>

        <Link
          href={`/products/${product.slug}`}
          className="font-serif text-lg font-semibold text-earthy line-clamp-2 leading-snug hover:text-terracotta transition"
        >
          {title}
        </Link>

        {/* Flipkart-style Rating Pill + Artisan */}
        <div className="flex items-center justify-between gap-2">
          <div className="inline-flex items-center gap-1 rounded bg-sage px-1.5 py-0.5 text-[11px] font-bold text-white">
            <span>
              {Number(product.avg_rating) > 0
                ? Number(product.avg_rating).toFixed(1)
                : "New"}
            </span>
            <Star className="h-2.5 w-2.5 fill-current" />
          </div>
          <span className="text-[11px] text-clay">
            ({product.review_count})
          </span>
          {product.artisan && (
            <Link
              href={`/artisans/${product.artisan.slug}`}
              className="ml-auto inline-flex items-center gap-1 text-[11px] text-clay hover:text-terracotta truncate"
            >
              <span className="truncate">{product.artisan.studio_name}</span>
              {product.artisan.verified_badge && (
                <BadgeCheck className="h-3.5 w-3.5 text-sage shrink-0" />
              )}
            </Link>
          )}
        </div>

        {/* Price block */}
        <div className="pt-1">
          <div className="flex items-baseline gap-2 flex-wrap">
            <span className="text-lg font-bold text-espresso">
              {formatINR(price)}
            </span>
            {hasDiscount && compareAt && (
              <>
                <span className="text-xs text-clay line-through">
                  {formatINR(compareAt)}
                </span>
                <span className="text-xs font-semibold text-sage">
                  Save {formatINR(compareAt - price)}
                </span>
              </>
            )}
          </div>
          <p className="mt-0.5 inline-flex items-center gap-1 text-[11px] text-clay">
            <Truck className="h-3 w-3 text-terracotta" />
            {price >= 1499
              ? "Free Pan-India Delivery · COD"
              : "COD Available · Free Delivery ₹1,499+"}
          </p>
        </div>

        {/* Dual Action Buttons: Add to Cart + Buy Now */}
        <div className="mt-auto pt-2 grid grid-cols-2 gap-2">
          <button
            type="button"
            disabled={outOfStock}
            onClick={() => addToCart(cartPayload, 1)}
            className="inline-flex items-center justify-center gap-1 rounded-full border border-earthy bg-cream/60 px-2.5 py-2 text-xs font-semibold text-earthy transition hover:bg-earthy hover:text-cream disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <ShoppingCart className="h-3.5 w-3.5" />
            <span>{outOfStock ? "Sold Out" : "Add to Cart"}</span>
          </button>

          <button
            type="button"
            disabled={outOfStock}
            onClick={handleBuyNow}
            className="inline-flex items-center justify-center gap-1 rounded-full bg-terracotta px-2.5 py-2 text-xs font-semibold text-white transition hover:bg-terracotta-dark disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <Zap className="h-3.5 w-3.5" />
            <span>Buy Now</span>
          </button>
        </div>
      </div>
    </article>
  );
}
