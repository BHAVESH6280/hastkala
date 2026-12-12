"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  BadgeCheck,
  Heart,
  MapPin,
  Minus,
  Plus,
  ShoppingCart,
  ShieldCheck,
  Sparkles,
  CheckCircle2,
  Zap,
  Truck,
  RotateCcw,
  Star,
} from "lucide-react";
import type { Product, ProductReview } from "@/types/database";
import { formatINR, getLocalizedProductContent } from "@/lib/i18n/dictionaries";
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
  const router = useRouter();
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
  const [pincode, setPincode] = useState("");
  const [pincodeMsg, setPincodeMsg] = useState<string | null>(null);
  const [reviews, setReviews] = useState<ProductReview[]>(initialReviews);
  const [rating, setRating] = useState(5);
  const [reviewTitle, setReviewTitle] = useState("");
  const [reviewComment, setReviewComment] = useState("");
  const [submittingReview, setSubmittingReview] = useState(false);

  const isWishlisted = wishlistIds.includes(product.id);
  const outOfStock = product.stock_quantity <= 0;
  const localized = getLocalizedProductContent(product, locale);
  const title = localized.title;

  const price = Number(product.price_inr);
  const compareAt = product.compare_at_price_inr
    ? Number(product.compare_at_price_inr)
    : null;
  const hasDiscount = compareAt !== null && compareAt > price;
  const discountPct = hasDiscount
    ? Math.round(((compareAt - price) / compareAt) * 100)
    : 0;

  const ratingCounts = useMemo(() => {
    const counts: Record<number, number> = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
    for (const r of reviews) {
      counts[r.rating] = (counts[r.rating] ?? 0) + 1;
    }
    return counts;
  }, [reviews]);

  const handleCheckPincode = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = pincode.trim();
    if (!/^[1-9][0-9]{5}$/.test(cleaned)) {
      setPincodeMsg("Please enter a valid 6-digit Indian PIN code.");
      return;
    }
    setPincodeMsg(
      `Deliverable to ${cleaned} · Estimated 4–7 business days · Cash on Delivery available.`
    );
  };

  const cartItemPayload = {
    productId: product.id,
    slug: product.slug,
    title: product.title,
    titleHi: product.title_hi,
    priceInr: price,
    image: gallery[0],
    artisanName: product.artisan?.studio_name ?? "HASTKALA Artisan",
    artisanSlug: product.artisan?.slug ?? "",
    stockQuantity: product.stock_quantity,
  };

  const handleBuyNow = async () => {
    await addToCart(cartItemPayload, qty);
    router.push("/checkout");
  };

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
        .select("*")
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
    <div className="max-w-[1400px] mx-auto px-4 sm:px-6 py-8">
      {/* Breadcrumb */}
      <nav
        aria-label="Breadcrumb"
        className="text-xs text-clay mb-6 flex flex-wrap gap-2"
      >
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

      {/* Amazon / Flipkart 3-Column Product Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Col 1: Vertical Thumbnails + Main Image */}
        <div className="lg:col-span-5 flex flex-col-reverse sm:flex-row gap-3">
          {gallery.length > 1 && (
            <div className="flex sm:flex-col gap-2.5 overflow-x-auto sm:overflow-visible">
              {gallery.map((img, i) => (
                <button
                  key={`${img}-${i}`}
                  type="button"
                  onClick={() => setSelectedImage(img)}
                  className={`relative h-16 w-16 shrink-0 rounded-xl overflow-hidden border-2 transition ${
                    selectedImage === img
                      ? "border-terracotta"
                      : "border-border-warm opacity-75 hover:opacity-100"
                  }`}
                >
                  <Image
                    src={img}
                    alt={`${title} view ${i + 1}`}
                    fill
                    sizes="64px"
                    className="object-cover"
                  />
                </button>
              ))}
            </div>
          )}

          <div className="relative flex-1 aspect-[4/4.6] rounded-3xl overflow-hidden border border-border-warm bg-cream-dark">
            <Image
              src={selectedImage}
              alt={title}
              fill
              preload
              sizes="(max-width: 1024px) 100vw, 40vw"
              className="object-cover"
            />
          </div>
        </div>

        {/* Col 2: Product Details, Pincode Check & Craft Story */}
        <div className="lg:col-span-4 space-y-5">
          <div>
            {product.artisan && (
              <Link
                href={`/artisans/${product.artisan.slug}`}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-terracotta hover:underline"
              >
                <span>Visit {product.artisan.studio_name}</span>
                {product.artisan.verified_badge && (
                  <BadgeCheck className="h-3.5 w-3.5 text-sage" />
                )}
              </Link>
            )}
            <h1 className="mt-1 font-serif text-3xl font-bold text-earthy leading-tight">
              {title}
            </h1>
            {localized.isAiTranslated && (
              <span className="mt-1.5 inline-flex items-center gap-1 rounded-full border border-ochre/50 bg-amber-50 px-2.5 py-0.5 text-[10px] font-medium text-earthy">
                <Sparkles className="h-3 w-3 text-terracotta" />
                AI-translated product details
              </span>
            )}
            <div className="mt-2.5 flex flex-wrap items-center gap-3">
              <a href="#reviews" className="inline-flex items-center gap-2">
                <span className="inline-flex items-center gap-1 rounded bg-sage px-2 py-0.5 text-xs font-bold text-white">
                  {Number(product.avg_rating) > 0
                    ? Number(product.avg_rating).toFixed(1)
                    : "New"}
                  <Star className="h-3 w-3 fill-current" />
                </span>
                <span className="text-xs text-clay hover:text-terracotta">
                  {reviews.length || product.review_count} ratings &amp; reviews
                </span>
              </a>
              {product.origin_region && (
                <span className="inline-flex items-center gap-1 text-xs text-clay">
                  <MapPin className="h-3.5 w-3.5 text-terracotta" />
                  {product.origin_region}
                </span>
              )}
            </div>
          </div>

          <div className="py-4 border-y border-border-warm space-y-1">
            <div className="flex items-baseline gap-3">
              {discountPct > 0 && (
                <span className="text-xl font-medium text-terracotta">
                  -{discountPct}%
                </span>
              )}
              <span className="text-3xl font-bold text-espresso">
                {formatINR(price)}
              </span>
            </div>
            {hasDiscount && compareAt && (
              <p className="text-xs text-clay">
                M.R.P.:{" "}
                <span className="line-through">{formatINR(compareAt)}</span>
              </p>
            )}
            <p className="text-xs text-clay">Inclusive of all taxes</p>
          </div>

          {/* Delivery PIN code checker */}
          <div className="rounded-2xl border border-border-warm bg-surface p-4 space-y-2.5">
            <p className="text-xs font-semibold text-earthy flex items-center gap-1.5">
              <Truck className="h-4 w-4 text-terracotta" />
              Check Delivery &amp; COD Availability
            </p>
            <form onSubmit={handleCheckPincode} className="flex gap-2">
              <input
                type="text"
                maxLength={6}
                value={pincode}
                onChange={(e) => setPincode(e.target.value)}
                placeholder="Enter 6-digit PIN code"
                className="flex-1 rounded-xl border border-border-warm bg-cream/60 px-3 py-1.5 text-xs"
              />
              <button
                type="submit"
                className="rounded-xl bg-earthy px-4 py-1.5 text-xs font-semibold text-cream hover:bg-terracotta transition"
              >
                Check
              </button>
            </form>
            {pincodeMsg && (
              <p className="text-xs text-sage font-medium">{pincodeMsg}</p>
            )}
          </div>

          <p className="text-sm text-espresso/90 leading-relaxed">
            {localized.description}
          </p>

          {/* Specifications */}
          <div className="rounded-2xl border border-border-warm bg-surface p-4 space-y-3">
            <h2 className="font-serif text-lg font-bold text-earthy">
              About This Craft
            </h2>
            <dl className="grid grid-cols-1 gap-2.5 text-xs">
              {localized.materials && (
                <div className="flex justify-between gap-4 border-b border-border-warm/60 pb-2">
                  <dt className="font-semibold text-earthy">Materials</dt>
                  <dd className="text-clay text-right">{localized.materials}</dd>
                </div>
              )}
              {product.craft_technique && (
                <div className="flex justify-between gap-4 border-b border-border-warm/60 pb-2">
                  <dt className="font-semibold text-earthy">Craft Technique</dt>
                  <dd className="text-clay text-right">{product.craft_technique}</dd>
                </div>
              )}
              {product.dimensions && (
                <div className="flex justify-between gap-4 border-b border-border-warm/60 pb-2">
                  <dt className="font-semibold text-earthy">Dimensions</dt>
                  <dd className="text-clay text-right">{product.dimensions}</dd>
                </div>
              )}
              {product.origin_region && (
                <div className="flex justify-between gap-4 border-b border-border-warm/60 pb-2">
                  <dt className="font-semibold text-earthy">Craft Origin</dt>
                  <dd className="text-clay text-right">
                    {product.origin_region}
                  </dd>
                </div>
              )}
              {localized.careInstructions && (
                <div>
                  <dt className="font-semibold text-earthy mb-0.5">
                    Care Instructions
                  </dt>
                  <dd className="text-clay">{localized.careInstructions}</dd>
                </div>
              )}
            </dl>
          </div>

          {localized.craftStory && (
            <div className="rounded-2xl border border-border-warm bg-terracotta-soft/35 p-4 space-y-1.5">
              <h2 className="flex items-center gap-1.5 font-serif text-lg font-bold text-earthy">
                <Sparkles className="h-4 w-4 text-terracotta" />
                The Craft Story
              </h2>
              <p className="text-xs text-espresso/85 leading-relaxed">
                {localized.craftStory}
              </p>
            </div>
          )}
        </div>

        {/* Col 3: Amazon-style Buy Box */}
        <aside className="lg:col-span-3">
          <div className="rounded-3xl border border-border-warm bg-surface p-5 space-y-4 sticky top-28 shadow-sm">
            <div className="flex items-baseline justify-between">
              <span className="text-2xl font-bold text-espresso">
                {formatINR(price)}
              </span>
              <span
                className={`text-xs font-semibold px-2.5 py-0.5 rounded-full ${
                  outOfStock
                    ? "bg-rose-50 text-rose-800"
                    : product.stock_quantity <= product.low_stock_threshold
                    ? "bg-amber-50 text-amber-800"
                    : "bg-emerald-50 text-emerald-800"
                }`}
              >
                {outOfStock
                  ? t.catalog.outOfStock
                  : product.stock_quantity <= product.low_stock_threshold
                  ? `${t.catalog.lowStock} (${product.stock_quantity})`
                  : t.catalog.inStock}
              </span>
            </div>

            <p className="text-xs text-clay leading-relaxed">
              {price >= 1499 ? (
                <span className="text-sage font-semibold">
                  FREE Delivery pan-India
                </span>
              ) : (
                <>
                  ₹99 shipping (Free on orders{" "}
                  <strong className="text-earthy">₹1,499+</strong>)
                </>
              )}
              . Dispatched in 2–4 business days.
            </p>

            {/* Quantity selector */}
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-earthy">Quantity</span>
              <div className="inline-flex items-center rounded-full border border-border-warm bg-cream/60 px-1.5 py-0.5">
                <button
                  type="button"
                  disabled={outOfStock || qty <= 1}
                  onClick={() => setQty((q) => Math.max(1, q - 1))}
                  aria-label="Decrease quantity"
                  className="p-1.5 text-earthy hover:text-terracotta disabled:opacity-40"
                >
                  <Minus className="h-3.5 w-3.5" />
                </button>
                <span className="w-7 text-center font-semibold">{qty}</span>
                <button
                  type="button"
                  disabled={outOfStock || qty >= product.stock_quantity}
                  onClick={() =>
                    setQty((q) => Math.min(product.stock_quantity, q + 1))
                  }
                  aria-label="Increase quantity"
                  className="p-1.5 text-earthy hover:text-terracotta disabled:opacity-40"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            <div className="space-y-2.5 pt-1">
              <button
                type="button"
                disabled={outOfStock}
                onClick={() => addToCart(cartItemPayload, qty)}
                className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-ochre px-5 py-3 text-xs font-bold text-espresso hover:brightness-95 transition disabled:opacity-40"
              >
                <ShoppingCart className="h-4 w-4" />
                {outOfStock ? t.catalog.outOfStock : t.catalog.addToCart}
              </button>

              <button
                type="button"
                disabled={outOfStock}
                onClick={handleBuyNow}
                className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-terracotta px-5 py-3 text-xs font-bold text-white hover:bg-terracotta-dark transition disabled:opacity-40"
              >
                <Zap className="h-4 w-4" />
                Buy Now
              </button>

              <button
                type="button"
                onClick={() => toggleWishlist(product.id)}
                className={`w-full inline-flex items-center justify-center gap-2 rounded-full border py-2.5 text-xs font-semibold transition ${
                  isWishlisted
                    ? "border-terracotta bg-terracotta-soft text-terracotta-dark"
                    : "border-border-warm text-earthy hover:border-terracotta"
                }`}
              >
                <Heart
                  className={`h-3.5 w-3.5 ${isWishlisted ? "fill-current" : ""}`}
                />
                {isWishlisted ? t.catalog.removeFromWishlist : t.catalog.saveToWishlist}
              </button>
            </div>

            <div className="pt-3 border-t border-border-warm space-y-2 text-[11px] text-clay">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-sage shrink-0" />
                <span>Cash on Delivery &amp; verified artisan studio</span>
              </div>
              <div className="flex items-center gap-2">
                <RotateCcw className="h-4 w-4 text-terracotta shrink-0" />
                <span>7-day craft guarantee &amp; damage protection</span>
              </div>
              {product.artisan && (
                <p className="pt-1">
                  Sold by{" "}
                  <Link
                    href={`/artisans/${product.artisan.slug}`}
                    className="font-semibold text-earthy hover:text-terracotta underline"
                  >
                    {product.artisan.studio_name}
                  </Link>
                </p>
              )}
            </div>
          </div>
        </aside>
      </div>

      {/* Reviews Section with Rating Breakdown */}
      <section
        id="reviews"
        className="mt-14 pt-10 border-t border-border-warm grid grid-cols-1 lg:grid-cols-12 gap-10"
      >
        <div className="lg:col-span-5 space-y-6">
          <div>
            <h2 className="font-serif text-2xl font-bold text-earthy">
              Customer Reviews
            </h2>
            <div className="mt-2 flex items-center gap-3">
              <StarRating
                rating={Number(product.avg_rating)}
                reviewCount={reviews.length || product.review_count}
                size={18}
              />
            </div>

            {/* Rating Distribution Bars */}
            <div className="mt-4 space-y-1.5">
              {[5, 4, 3, 2, 1].map((star) => {
                const count = ratingCounts[star] ?? 0;
                const pct =
                  reviews.length > 0
                    ? Math.round((count / reviews.length) * 100)
                    : 0;
                return (
                  <div
                    key={star}
                    className="flex items-center gap-3 text-xs text-clay"
                  >
                    <span className="w-8 font-medium">{star} ★</span>
                    <div className="flex-1 h-2 rounded-full bg-cream-dark overflow-hidden">
                      <div
                        className="h-full bg-ochre rounded-full"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <span className="w-9 text-right">{pct}%</span>
                  </div>
                );
              })}
            </div>
          </div>

          <form
            onSubmit={handleSubmitReview}
            className="rounded-2xl border border-border-warm bg-surface p-5 space-y-4"
          >
            <h3 className="font-serif text-lg font-semibold text-earthy">
              Review this Handicraft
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
                placeholder="Describe the quality, packaging, and craft finish..."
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
                      {rev.reviewer_name ||
                        rev.profile?.full_name ||
                        "HASTKALA Patron"}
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
