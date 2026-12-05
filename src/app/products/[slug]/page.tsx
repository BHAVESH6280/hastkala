import React from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getProductBySlug, getProductReviews } from "@/lib/queries/storefront";
import { ProductDetailClient } from "@/components/storefront/ProductDetailClient";
import { getSiteUrl } from "@/lib/supabase/env";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) {
    return { title: "Craft Not Found" };
  }

  return {
    title: product.title,
    description:
      product.short_description || product.description.slice(0, 155),
    openGraph: {
      title: `${product.title} | HASTKALA`,
      description:
        product.short_description || product.description.slice(0, 155),
      images: product.primary_image_url ? [product.primary_image_url] : [],
    },
  };
}

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) notFound();

  const reviews = await getProductReviews(product.id);
  const siteUrl = getSiteUrl();

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.title,
    description: product.description,
    image: product.primary_image_url ? [product.primary_image_url] : [],
    brand: {
      "@type": "Brand",
      name: product.artisan?.studio_name || "HASTKALA",
    },
    offers: {
      "@type": "Offer",
      url: `${siteUrl}/products/${product.slug}`,
      priceCurrency: "INR",
      price: product.price_inr,
      availability:
        product.stock_quantity > 0
          ? "https://schema.org/InStock"
          : "https://schema.org/OutOfStock",
    },
    ...(product.review_count > 0
      ? {
          aggregateRating: {
            "@type": "AggregateRating",
            ratingValue: product.avg_rating,
            reviewCount: product.review_count,
          },
        }
      : {}),
  };

  return (
    <div className="bg-cream min-h-[75vh]">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <ProductDetailClient product={product} initialReviews={reviews} />
    </div>
  );
}
