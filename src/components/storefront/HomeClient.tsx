"use client";

import React from "react";
import Link from "next/link";
import Image from "next/image";
import {
  ArrowRight,
  ShieldCheck,
  Sparkles,
  Truck,
  MapPin,
  BadgeCheck,
  Store,
} from "lucide-react";
import type { ArtisanProfile, Category, Product } from "@/types/database";
import { useLocale } from "@/lib/i18n/context";
import { ProductCard } from "@/components/storefront/ProductCard";
import { HeritageDivider } from "@/components/ui/IndianPattern";
import { EmptyState } from "@/components/ui/EmptyState";

export function HomeClient({
  categories,
  featuredProducts,
  artisans,
  supabaseReady,
}: {
  categories: Category[];
  featuredProducts: Product[];
  artisans: ArtisanProfile[];
  supabaseReady: boolean;
}) {
  const { locale, t } = useLocale();

  return (
    <div className="bg-cream">
      {/* HERO SECTION */}
      <section className="relative overflow-hidden bg-indian-pattern border-b border-border-warm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-6 space-y-6 animate-fade-up">
              <div className="inline-flex items-center gap-2 rounded-full border border-terracotta/30 bg-terracotta-soft/80 px-4 py-1.5 text-xs font-semibold uppercase tracking-wider text-terracotta-dark">
                <Sparkles className="h-3.5 w-3.5" />
                {t.home.heroBadge}
              </div>

              <h1 className="font-serif text-4xl sm:text-5xl lg:text-6xl font-bold leading-[1.08] text-earthy">
                {t.home.heroTitle}
              </h1>

              <p className="text-base sm:text-lg text-clay leading-relaxed max-w-xl">
                {t.home.heroDesc}
              </p>

              <div className="flex flex-wrap items-center gap-4 pt-2">
                <Link
                  href="/products"
                  className="inline-flex items-center gap-2 rounded-full bg-terracotta px-7 py-3.5 text-sm font-semibold text-white shadow-sm transition hover:bg-terracotta-dark"
                >
                  {t.home.exploreCrafts}
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/artisans"
                  className="inline-flex items-center gap-2 rounded-full border border-earthy/30 bg-surface px-7 py-3.5 text-sm font-semibold text-earthy transition hover:border-terracotta hover:text-terracotta"
                >
                  {t.home.meetArtisans}
                </Link>
              </div>

              {!supabaseReady && (
                <div className="rounded-2xl border border-amber-300 bg-amber-50/90 p-4 text-xs text-amber-950">
                  <strong>Database Setup Pending:</strong> Connect your Supabase
                  project in <code>.env.local</code> and run the SQL migrations in{" "}
                  <code>supabase/migrations/</code> to load live products, artisans,
                  and accounts.
                </div>
              )}
            </div>

            <div className="lg:col-span-6">
              <div className="relative aspect-[4/3] rounded-3xl overflow-hidden border border-border-warm shadow-xl bg-cream-dark">
                <Image
                  src="/images/hero-crafts.jpg"
                  alt="Authentic Indian handicrafts including terracotta pottery, Banarasi textile, brass diya, and carved rosewood"
                  fill
                  preload
                  sizes="(max-width: 1024px) 100vw, 50vw"
                  className="object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-espresso/55 via-transparent to-transparent" />
                <div className="absolute bottom-5 left-5 right-5 flex items-end justify-between text-cream">
                  <div>
                    <p className="text-xs uppercase tracking-[0.2em] text-ochre font-semibold">
                      HASTKALA
                    </p>
                    <p className="font-serif text-xl sm:text-2xl font-semibold">
                      {t.brand.tagline}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* TRUST BAR */}
      <section className="border-b border-border-warm bg-surface">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="flex items-start gap-4">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-terracotta-soft text-terracotta">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-serif text-lg font-semibold text-earthy">
                {t.home.trust1Title}
              </h2>
              <p className="mt-1 text-xs text-clay leading-relaxed">
                {t.home.trust1Desc}
              </p>
            </div>
          </div>

          <div className="flex items-start gap-4">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-terracotta-soft text-terracotta">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-serif text-lg font-semibold text-earthy">
                {t.home.trust2Title}
              </h2>
              <p className="mt-1 text-xs text-clay leading-relaxed">
                {t.home.trust2Desc}
              </p>
            </div>
          </div>

          <div className="flex items-start gap-4">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-terracotta-soft text-terracotta">
              <Truck className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-serif text-lg font-semibold text-earthy">
                {t.home.trust3Title}
              </h2>
              <p className="mt-1 text-xs text-clay leading-relaxed">
                {t.home.trust3Desc}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* CATEGORIES SECTION */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-terracotta">
              {t.home.categoriesEyebrow}
            </p>
            <h2 className="mt-2 font-serif text-3xl sm:text-4xl font-bold text-earthy">
              {t.home.categoriesTitle}
            </h2>
            <p className="mt-2 text-sm text-clay max-w-2xl">
              {t.home.categoriesDesc}
            </p>
          </div>
          <Link
            href="/categories"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-terracotta hover:text-terracotta-dark"
          >
            {t.nav.categories} <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {categories.length === 0 ? (
          <EmptyState
            title="Categories awaiting database seed"
            description="Run the Supabase SQL migration 0003_storage_and_seed.sql to initialize the six core craft disciplines."
            actionLabel="Browse Catalogue"
            actionHref="/products"
          />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {categories.map((cat) => {
              const name = locale === "hi" && cat.name_hi ? cat.name_hi : cat.name;
              const desc =
                locale === "hi" && cat.description_hi
                  ? cat.description_hi
                  : cat.description;
              return (
                <Link
                  key={cat.id}
                  href={`/products?category=${cat.slug}`}
                  className="group relative rounded-2xl overflow-hidden border border-border-warm bg-surface shadow-sm transition hover:shadow-lg"
                >
                  <div className="relative aspect-[16/10] bg-cream-dark overflow-hidden">
                    <Image
                      src={cat.image_url || "/images/hero-crafts.jpg"}
                      alt={name}
                      fill
                      sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                      className="object-cover transition duration-500 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-espresso/75 via-espresso/20 to-transparent" />
                    <div className="absolute bottom-4 left-4 right-4 text-cream">
                      <h3 className="font-serif text-2xl font-bold">{name}</h3>
                    </div>
                  </div>
                  <div className="p-4 flex items-center justify-between gap-3">
                    <p className="text-xs text-clay line-clamp-2">{desc}</p>
                    <ArrowRight className="h-4 w-4 text-terracotta shrink-0 transition group-hover:translate-x-1" />
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <HeritageDivider />
      </div>

      {/* FEATURED / LATEST PRODUCTS */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-terracotta">
              {t.home.featuredEyebrow}
            </p>
            <h2 className="mt-2 font-serif text-3xl sm:text-4xl font-bold text-earthy">
              {t.home.featuredTitle}
            </h2>
            <p className="mt-2 text-sm text-clay max-w-2xl">
              {t.home.featuredDesc}
            </p>
          </div>
          <Link
            href="/products"
            className="inline-flex items-center gap-1.5 rounded-full border border-border-warm bg-surface px-5 py-2.5 text-sm font-semibold text-earthy hover:border-terracotta hover:text-terracotta transition"
          >
            {t.home.viewAllProducts} <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {featuredProducts.length === 0 ? (
          <EmptyState
            icon={<Store className="h-6 w-6" />}
            title="Curated crafts appear here once artisans publish"
            description="Approved artisan studios can list handcrafted works from the Seller Studio, and approved listings appear live across HASTKALA."
            actionLabel="Join as an Artisan"
            actionHref="/artisan/onboarding"
          />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {featuredProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </section>

      {/* FEATURED ARTISANS */}
      <section className="bg-cream-dark/60 border-y border-border-warm py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-terracotta">
                {t.home.artisansEyebrow}
              </p>
              <h2 className="mt-2 font-serif text-3xl sm:text-4xl font-bold text-earthy">
                {t.home.artisansTitle}
              </h2>
              <p className="mt-2 text-sm text-clay max-w-2xl">
                {t.home.artisansDesc}
              </p>
            </div>
            <Link
              href="/artisans"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-terracotta hover:text-terracotta-dark"
            >
              {t.home.viewAllArtisans} <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          {artisans.length === 0 ? (
            <EmptyState
              title="Artisan workshops are onboarding"
              description="Verified craft studios from across India appear here once approved by the HASTKALA curation team."
              actionLabel="Apply as an Artisan"
              actionHref="/artisan/onboarding"
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {artisans.slice(0, 3).map((artisan) => (
                <Link
                  key={artisan.id}
                  href={`/artisans/${artisan.slug}`}
                  className="group rounded-2xl border border-border-warm bg-surface p-6 transition hover:shadow-lg"
                >
                  <div className="flex items-center gap-4">
                    <div className="relative h-16 w-16 rounded-full overflow-hidden bg-cream-dark border border-border-warm shrink-0">
                      <Image
                        src={artisan.avatar_url || "/images/artisan-workshop.jpg"}
                        alt={artisan.studio_name}
                        fill
                        sizes="64px"
                        className="object-cover"
                      />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <h3 className="font-serif text-xl font-bold text-earthy truncate group-hover:text-terracotta transition">
                          {artisan.studio_name}
                        </h3>
                        {artisan.verified_badge && (
                          <BadgeCheck className="h-4 w-4 text-sage shrink-0" />
                        )}
                      </div>
                      <p className="text-xs font-medium text-terracotta">
                        {artisan.craft_specialization}
                      </p>
                      <p className="mt-0.5 inline-flex items-center gap-1 text-xs text-clay">
                        <MapPin className="h-3 w-3" />
                        {artisan.location_city}, {artisan.location_state}
                      </p>
                    </div>
                  </div>
                  <p className="mt-4 text-sm text-clay line-clamp-3 leading-relaxed">
                    {artisan.biography}
                  </p>
                </Link>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* STORY / CTA BANNER */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="rounded-3xl overflow-hidden bg-terracotta-motif text-cream grid grid-cols-1 lg:grid-cols-12 items-center shadow-xl">
          <div className="lg:col-span-7 p-8 sm:p-12 space-y-5">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-ochre">
              {t.home.storyEyebrow}
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl font-bold leading-tight">
              {t.home.storyTitle}
            </h2>
            <p className="text-sm sm:text-base text-cream/85 leading-relaxed max-w-2xl">
              {t.home.storyDesc}
            </p>
            <div className="flex flex-wrap gap-4 pt-2">
              <Link
                href="/artisan/onboarding"
                className="inline-flex items-center gap-2 rounded-full bg-terracotta px-6 py-3 text-sm font-semibold text-white hover:bg-terracotta-dark transition"
              >
                {t.home.applyArtisan}
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/about"
                className="inline-flex items-center gap-2 rounded-full border border-cream/30 px-6 py-3 text-sm font-semibold text-cream hover:bg-cream/10 transition"
              >
                {t.nav.about}
              </Link>
            </div>
          </div>
          <div className="lg:col-span-5 relative min-h-[280px] h-full">
            <Image
              src="/images/artisan-workshop.jpg"
              alt="Indian master potter shaping clay on a traditional spinning wheel"
              fill
              sizes="(max-width: 1024px) 100vw, 40vw"
              className="object-cover"
            />
          </div>
        </div>
      </section>
    </div>
  );
}
