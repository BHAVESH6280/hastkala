import React from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Image from "next/image";
import { BadgeCheck, Clock, MapPin, Sparkles } from "lucide-react";
import { getArtisanBySlug, getPublishedProducts } from "@/lib/queries/storefront";
import { ProductCard } from "@/components/storefront/ProductCard";
import { EmptyState } from "@/components/ui/EmptyState";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const artisan = await getArtisanBySlug(slug);
  if (!artisan) return { title: "Artisan Not Found" };

  return {
    title: `${artisan.studio_name} — ${artisan.craft_specialization}`,
    description: artisan.biography.slice(0, 155),
  };
}

export default async function ArtisanDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const artisan = await getArtisanBySlug(slug);
  if (!artisan) notFound();

  const { products } = await getPublishedProducts({
    artisanId: artisan.id,
    pageSize: 24,
  });

  return (
    <div className="bg-cream min-h-[75vh]">
      {/* Studio Banner */}
      <div className="relative h-64 sm:h-80 bg-earthy overflow-hidden">
        <Image
          src={artisan.banner_url || "/images/artisan-workshop.jpg"}
          alt={artisan.studio_name}
          fill
          preload
          sizes="100vw"
          className="object-cover opacity-80"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-espresso/85 via-espresso/30 to-transparent" />
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-20 relative z-10 pb-16">
        <div className="rounded-3xl border border-border-warm bg-surface p-6 sm:p-8 shadow-lg">
          <div className="flex flex-col md:flex-row md:items-center gap-6">
            <div className="relative h-24 w-24 sm:h-28 sm:w-28 rounded-full overflow-hidden border-4 border-surface bg-cream-dark shadow-md shrink-0">
              <Image
                src={artisan.avatar_url || "/images/artisan-workshop.jpg"}
                alt={artisan.studio_name}
                fill
                sizes="112px"
                className="object-cover"
              />
            </div>

            <div className="flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-serif text-3xl sm:text-4xl font-bold text-earthy">
                  {artisan.studio_name}
                </h1>
                {artisan.verified_badge && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-3 py-1 text-xs font-medium text-emerald-800">
                    <BadgeCheck className="h-3.5 w-3.5" />
                    Verified Studio
                  </span>
                )}
              </div>

              <div className="mt-2 flex flex-wrap items-center gap-4 text-sm text-clay">
                <span className="font-semibold text-terracotta">
                  {artisan.craft_specialization}
                </span>
                <span className="inline-flex items-center gap-1">
                  <MapPin className="h-4 w-4" />
                  {artisan.location_city}, {artisan.location_state}
                </span>
                <span className="inline-flex items-center gap-1">
                  <Clock className="h-4 w-4" />
                  {artisan.years_of_experience} years of practice
                </span>
              </div>
            </div>
          </div>

          <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8 pt-6 border-t border-border-warm">
            <div className="lg:col-span-5 space-y-3">
              <h2 className="font-serif text-xl font-bold text-earthy">
                Studio Biography
              </h2>
              <p className="text-sm text-espresso/85 leading-relaxed whitespace-pre-line">
                {artisan.biography}
              </p>
              {artisan.heritage_technique && (
                <div className="rounded-xl bg-cream p-4 border border-border-warm">
                  <p className="text-xs font-semibold uppercase tracking-wider text-terracotta">
                    Signature Technique
                  </p>
                  <p className="mt-1 text-sm text-earthy">
                    {artisan.heritage_technique}
                  </p>
                </div>
              )}
            </div>

            <div className="lg:col-span-7 space-y-3">
              <h2 className="flex items-center gap-2 font-serif text-xl font-bold text-earthy">
                <Sparkles className="h-4 w-4 text-terracotta" />
                The Living Craft Story
              </h2>
              <p className="text-sm text-clay leading-relaxed whitespace-pre-line">
                {artisan.story || artisan.biography}
              </p>
            </div>
          </div>
        </div>

        {/* Artisan's Products */}
        <section className="mt-12">
          <h2 className="font-serif text-3xl font-bold text-earthy mb-6">
            Creations by {artisan.studio_name} ({products.length})
          </h2>

          {products.length === 0 ? (
            <EmptyState
              title="No published creations yet"
              description="This studio is preparing new handcrafted pieces for the HASTKALA catalogue."
              actionLabel="Browse Other Crafts"
              actionHref="/products"
            />
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {products.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
