import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { ArrowRight } from "lucide-react";
import { getActiveCategories } from "@/lib/queries/storefront";
import { EmptyState } from "@/components/ui/EmptyState";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Handicraft Categories",
  description:
    "Explore Pottery & Ceramics, Textiles, Home Decor, Jewellery, Paintings, and Woodcraft curated from Indian master artisans.",
};

export default async function CategoriesPage() {
  const categories = await getActiveCategories();

  return (
    <div className="bg-indian-pattern min-h-[75vh] py-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl mb-10">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-terracotta">
            Heritage Disciplines
          </p>
          <h1 className="mt-2 font-serif text-4xl font-bold text-earthy">
            Craft Categories
          </h1>
          <p className="mt-3 text-sm text-clay leading-relaxed">
            Browse authentic Indian handicrafts organized by traditional medium,
            regional craft lineage, and studio provenance.
          </p>
        </div>

        {categories.length === 0 ? (
          <EmptyState
            title="No categories available yet"
            description="Seed the six core categories using supabase/migrations/0003_storage_and_seed.sql."
            actionLabel="Return Home"
            actionHref="/"
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
            {categories.map((cat) => (
              <Link
                key={cat.id}
                href={`/products?category=${cat.slug}`}
                className="group rounded-3xl border border-border-warm bg-surface overflow-hidden shadow-sm transition hover:shadow-xl"
              >
                <div className="relative aspect-[16/11] bg-cream-dark overflow-hidden">
                  <Image
                    src={cat.image_url || "/images/hero-crafts.jpg"}
                    alt={cat.name}
                    fill
                    sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                    className="object-cover transition duration-500 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-espresso/75 via-transparent to-transparent" />
                  <div className="absolute bottom-4 left-5 right-5 text-cream">
                    <h2 className="font-serif text-2xl font-bold">{cat.name}</h2>
                    {cat.name_hi && (
                      <p className="text-xs text-ochre mt-0.5">{cat.name_hi}</p>
                    )}
                  </div>
                </div>
                <div className="p-5 flex items-start justify-between gap-4">
                  <p className="text-sm text-clay leading-relaxed">
                    {cat.description}
                  </p>
                  <ArrowRight className="h-5 w-5 text-terracotta shrink-0 mt-1 transition group-hover:translate-x-1" />
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
