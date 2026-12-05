"use client";

import React, { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  BadgeCheck,
  Heart,
  MapPin,
  Minus,
  Plus,
  ShoppingBag,
  ShieldCheck,
  Sparkles,
  CheckCircle2,
} from "lucide-react";
import type { Product, ProductReview } from "@/types/database";
import { formatINR } from "@/lib/i18n/dictionaries";
import { useLocale } from "@/lib/i18n/context";
import { useStorefront } from "@/components/providers/StorefrontProvider";
import { useToast } from "@/components/ui/ToastProvider";
import { StarRating } from "@/components/ui/StarRating";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/env";

export function ProductDetailClient({
  product,
  initialReviews,
}: {
  product: Product;
  initialReviews: ProductReview[];
}) {
  const { locale, t } = useLocale();
  const { userId, addToCart, toggleWishlist, wishlistIds } = useStorefront();
  const { showToast } = useToast();

  const gallery = Array.from(
    new Set(
      [product.primary_image_url, ...(product.images ?? [])].filter(
        Boolean
      ) as string[]
    )
  );
  if (gallery.length === 0) gallery.push("/images/hero-crafts.jpg");

  const [selectedImage, setSelectedImage] = useState(gallery[0]);
  const [qty, setQty] = useState(1);
  const [reviews, setReviews] = useState<ProductReview[]>(initialReviews);
  const [rating, setRating] = useState(5);
  const [reviewTitle, setReviewTitle] = useState("");
  const [reviewComment, setReviewComment] = useState("");
  const [submittingReview, setSubmittingReview] = useState(false);

  const isWishlisted = wishlistIds.includes(product.id);
  const outOfStock = product.stock_quantity <= 0;
  const title =
    locale === "hi" && product.title_hi ? product.title_hi : product.title;

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userId || !isSupabaseConfigured()) {
      showToast("Please sign in to submit a review.", "info");
      return;
    }
    if (!reviewComment.trim()) {
      showToast("Please share your experience in the review comment.", "error");
      return;
    }

    setSubmittingReview(true);
    try {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("product_reviews")
        .upsert(
          {
            product_id: product.id,
            user_id: userId,
            rating,
            title: reviewTitle.trim(),
            comment: reviewComment.trim(),
          },
          { onConflict: "product_id,user_id" }
        )
        .select(`*, profile:profiles (full_name, avatar_url)`)
        .single();

      if (error) throw error;
      const saved = data as unknown as ProductReview;
      setReviews((prev) => {
        const filtered = prev.filter((r) => r.user_id !== userId);
        return [saved, ...filtered];
      });
      setReviewTitle("");
      setReviewComment("");
      showToast("Thank you! Your review has been published.", "success");
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Could not submit review.",
        "error"
      );
    } finally {
      setSubmittingReview(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="text-xs text-clay mb-6 flex flex-wrap gap-2">
        <Link href="/" className="hover:text-terracotta">
          {t.nav.home}
        </Link>
        <span>/</span>
        <Link href="/products" className="hover:text-terracotta">
          {t.nav.shop}
        </Link>
        {product.category && (
          <>
            <span>/</span>
            <Link
              href={`/products?category=${product.category.slug}`}
              className="hover:text-terracotta"
            >
              {product.category.name}
            </Link>
          </>
        )}
        <span>/</span>
        <span className="text-earthy font-medium">{title}</span>
      </nav>

      {/* Main Product Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        {/* Gallery */}
        <div className="lg:col-span-6 space-y-4">
          <div className="relative aspect-[4/5] rounded-3xl overflow-hidden border border-border-warm bg-cream-dark">
            <Image
              src={selectedImage}
              alt={title}
              fill
              preload
              sizes="(max-width: 1024px) 100vw, 50vw"
              className="object-cover"
            />
          </div>

          {gallery.length > 1 && (
            <div className="grid grid-cols-4 sm:grid-cols-5 gap-3">
              {gallery.map((img, i) => (
                <button
                  key={`${img}-${i}`}
                  type="button"
                  onClick={() => setSelectedImage(img)}
                  className={`relative aspect-square rounded-xl overflow-hidden border-2 transition ${
                    selectedImage === img
                      ? "border-terracotta"
                      : "border-border-warm opacity-75 hover:opacity-100"
                  }`}
                >
                  <Image
                    src={img}
                    alt={`${title} view ${i + 1}`}
                    fill
                    sizes="120px"
                    className="object-cover"
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Details */}
        <div className="lg:col-span-6 space-y-6">
          <div>
            {product.category && (
              <Link
                href={`/products?category=${product.category.slug}`}
                className="text-xs font-semibold uppercase tracking-[0.2em] text-terracotta"
              >
                {product.category.name}
              </Link>
            )}
            <h1 className="mt-2 font-serif text-3xl sm:text-4xl font-bold text-earthy leading-tight">
              {title}
            </h1>
            <div className="mt-3 flex flex-wrap items-center gap-4">
              <StarRating
                rating={Number(product.avg_rating)}
                reviewCount={reviews.length || product.review_count}
              />
              {product.origin_region && (
                <span className="inline-flex items-center gap-1 text-xs text-clay">
                  <MapPin className="h-3.5 w-3.5 text-terracotta" />
                  Origin: {product.origin_region}
                </span>
              )}
            </div>
          </div>

          <div className="flex items-baseline gap-3 pb-4 border-b border-border-warm">
            <span className="text-3xl font-bold text-espresso">
              {formatINR(Number(product.price_inr))}
            </span>
            {product.compare_at_price_inr &&
              Number(product.compare_at_price_inr) > Number(product.price_inr) && (
                <span className="text-base text-clay line-through">
                  {formatINR(Number(product.compare_at_price_inr))}
                </span>
              )}
            <span
              className={`ml-auto text-xs font-semibold px-3 py-1 rounded-full ${
                outOfStock
                  ? "bg-rose-50 text-rose-800"
                  : product.stock_quantity <= product.low_stock_threshold
                  ? "bg-amber-50 text-amber-800"
                  : "bg-emerald-50 text-emerald-800"
              }`}
            >
              {outOfStock
                ? t.catalog.outOfStock
                : `${product.stock_quantity} available`}
            </span>
          </div>

          <p className="text-sm sm:text-base text-espresso/90 leading-relaxed">
            {product.description}
          </p>

          {/* Purchase Controls */}
          <div className="flex flex-wrap items-center gap-3 pt-2">
            <div className="inline-flex items-center rounded-full border border-border-warm bg-surface px-2 py-1">
              <button
                type="button"
                disabled={outOfStock || qty <= 1}
                onClick={() => setQty((q) => Math.max(1, q - 1))}
                aria-label="Decrease quantity"
                className="p-2 text-earthy hover:text-terracotta disabled:opacity-40"
              >
                <Minus className="h-4 w-4" />
              </button>
              <span className="w-8 text-center text-sm font-semibold">
                {qty}
              </span>
              <button
                type="button"
                disabled={outOfStock || qty >= product.stock_quantity}
                onClick={() =>
                  setQty((q) => Math.min(product.stock_quantity, q + 1))
                }
                aria-label="Increase quantity"
                className="p-2 text-earthy hover:text-terracotta disabled:opacity-40"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>

            <button
              type="button"
              disabled={outOfStock}
              onClick={() =>
                addToCart(
                  {
                    productId: product.id,
                    slug: product.slug,
                    title: product.title,
                    titleHi: product.title_hi,
                    priceInr: Number(product.price_inr),
                    image: gallery[0],
                    artisanName:
                      product.artisan?.studio_name ?? "HASTKALA Artisan",
                    artisanSlug: product.artisan?.slug ?? "",
                    stockQuantity: product.stock_quantity,
                  },
                  qty
                )
              }
              className="flex-1 min-w-[200px] inline-flex items-center justify-center gap-2 rounded-full bg-terracotta px-6 py-3.5 text-sm font-semibold text-white transition hover:bg-terracotta-dark disabled:opacity-40"
            >
              <ShoppingBag className="h-4 w-4" />
              {outOfStock ? t.catalog.outOfStock : t.catalog.addToCart}
            </button>

            <button
              type="button"
              onClick={() => toggleWishlist(product.id)}
              aria-label={
                isWishlisted
                  ? t.catalog.removeFromWishlist
                  : t.catalog.saveToWishlist
              }
              className={`inline-flex items-center justify-center rounded-full border p-3.5 transition ${
                isWishlisted
                  ? "border-terracotta bg-terracotta-soft text-terracotta"
                  : "border-border-warm bg-surface text-earthy hover:border-terracotta"
              }`}
            >
              <Heart className={`h-5 w-5 ${isWishlisted ? "fill-current" : ""}`} />
            </button>
          </div>

          {/* Craft Story & Specifications */}
          <div className="rounded-2xl border border-border-warm bg-surface p-5 space-y-4">
            {product.craft_story && (
              <div>
                <h2 className="flex items-center gap-2 font-serif text-xl font-semibold text-earthy">
                  <Sparkles className="h-4 w-4 text-terracotta" />
                  The Story Behind This Craft
                </h2>
                <p className="mt-2 text-sm text-clay leading-relaxed">
                  {product.craft_story}
                </p>
              </div>
            )}

            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-border-warm text-xs">
              {product.materials && (
                <div>
                  <dt className="font-semibold text-earthy uppercase tracking-wider">
                    Materials
                  </dt>
                  <dd className="mt-0.5 text-clay">{product.materials}</dd>
                </div>
              )}
              {product.dimensions && (
                <div>
                  <dt className="font-semibold text-earthy uppercase tracking-wider">
                    Dimensions
                  </dt>
                  <dd className="mt-0.5 text-clay">{product.dimensions}</dd>
                </div>
              )}
              {product.care_instructions && (
                <div className="sm:col-span-2">
                  <dt className="font-semibold text-earthy uppercase tracking-wider">
                    Care Instructions
                  </dt>
                  <dd className="mt-0.5 text-clay">
                    {product.care_instructions}
                  </dd>
                </div>
              )}
            </dl>
          </div>

          {/* Artisan Card */}
          {product.artisan && (
            <Link
              href={`/artisans/${product.artisan.slug}`}
              className="flex items-center gap-4 rounded-2xl border border-border-warm bg-cream-dark/60 p-4 hover:border-terracotta transition"
            >
              <div className="relative h-14 w-14 rounded-full overflow-hidden bg-surface border border-border-warm shrink-0">
                <Image
                  src={
                    product.artisan.avatar_url || "/images/artisan-workshop.jpg"
                  }
                  alt={product.artisan.studio_name}
                  fill
                  sizes="56px"
                  className="object-cover"
                />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <p className="font-serif text-lg font-bold text-earthy truncate">
                    {product.artisan.studio_name}
                  </p>
                  {product.artisan.verified_badge && (
                    <BadgeCheck className="h-4 w-4 text-sage shrink-0" />
                  )}
                </div>
                <p className="text-xs text-clay">
                  {product.artisan.craft_specialization} •{" "}
                  {product.artisan.location_city},{" "}
                  {product.artisan.location_state}
                </p>
              </div>
              <span className="text-xs font-semibold text-terracotta shrink-0">
                Visit Studio →
              </span>
            </Link>
          )}

          <div className="flex items-center gap-2 text-xs text-clay">
            <ShieldCheck className="h-4 w-4 text-sage shrink-0" />
            <span>
              Handcrafted authenticity verified by HASTKALA. Cash on Delivery &amp;
              pan-India tracked dispatch available.
            </span>
          </div>
        </div>
      </div>

      {/* Reviews Section */}
      <section className="mt-16 pt-12 border-t border-border-warm grid grid-cols-1 lg:grid-cols-12 gap-10">
        <div className="lg:col-span-5">
          <h2 className="font-serif text-2xl font-bold text-earthy">
            Patron Reviews ({reviews.length})
          </h2>
          <p className="mt-1 text-sm text-clay">
            Share your thoughts on the craftsmanship and finish.
          </p>

          <form
            onSubmit={handleSubmitReview}
            className="mt-6 rounded-2xl border border-border-warm bg-surface p-5 space-y-4"
          >
            <h3 className="font-serif text-lg font-semibold text-earthy">
              Write a Review
            </h3>

            <div>
              <label className="block text-xs font-medium text-earthy mb-1.5">
                Rating
              </label>
              <select
                value={rating}
                onChange={(e) => setRating(Number(e.target.value))}
                className="w-full rounded-xl border border-border-warm bg-cream/50 px-3 py-2 text-sm text-espresso"
              >
                <option value={5}>5 ★ — Exceptional Craftsmanship</option>
                <option value={4}>4 ★ — Very Good</option>
                <option value={3}>3 ★ — Good</option>
                <option value={2}>2 ★ — Fair</option>
                <option value={1}>1 ★ — Needs Improvement</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-earthy mb-1.5">
                Headline
              </label>
              <input
                type="text"
                value={reviewTitle}
                onChange={(e) => setReviewTitle(e.target.value)}
                placeholder="Exquisite glaze and detailing"
                className="w-full rounded-xl border border-border-warm bg-cream/50 px-3 py-2 text-sm text-espresso"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-earthy mb-1.5">
                Your Review
              </label>
              <textarea
                rows={4}
                required
                value={reviewComment}
                onChange={(e) => setReviewComment(e.target.value)}
                placeholder="Describe the quality, packaging, and story..."
                className="w-full rounded-xl border border-border-warm bg-cream/50 px-3 py-2 text-sm text-espresso"
              />
            </div>

            <button
              type="submit"
              disabled={submittingReview}
              className="rounded-full bg-earthy px-6 py-2.5 text-xs font-semibold text-cream hover:bg-terracotta transition disabled:opacity-60"
            >
              {submittingReview ? "Publishing..." : "Submit Review"}
            </button>
          </form>
        </div>

        <div className="lg:col-span-7 space-y-4">
          {reviews.length === 0 ? (
            <div className="rounded-2xl border border-border-warm bg-surface p-8 text-center text-sm text-clay">
              No reviews yet. Be the first patron to review this creation.
            </div>
          ) : (
            reviews.map((rev) => (
              <article
                key={rev.id}
                className="rounded-2xl border border-border-warm bg-surface p-5 space-y-2"
              >
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-earthy">
                      {rev.profile?.full_name || "HASTKALA Patron"}
                    </p>
                    <p className="text-[11px] text-clay">
                      {new Date(rev.created_at).toLocaleDateString("en-IN", {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                      })}
                    </p>
                  </div>
                  <StarRating rating={rev.rating} />
                </div>

                {rev.is_verified_purchase && (
                  <p className="inline-flex items-center gap-1 text-[11px] font-medium text-sage">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Verified Purchase
                  </p>
                )}

                {rev.title && (
                  <h4 className="font-serif text-lg font-semibold text-earthy">
                    {rev.title}
                  </h4>
                )}
                <p className="text-sm text-espresso/85 leading-relaxed">
                  {rev.comment}
                </p>
              </article>
            ))
          )}
        </div>
      </section>
    </div>
  );
}
