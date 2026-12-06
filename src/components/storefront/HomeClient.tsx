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
  Tag,
  IndianRupee,
} from "lucide-react";
import type { ArtisanProfile, Category, Product } from "@/types/database";
import { useLocale } from "@/lib/i18n/context";
import { ProductCard } from "@/components/storefront/ProductCard";
import { EmptyState } from "@/components/ui/EmptyState";

const BUDGET_BUCKETS = [
  { label: "Under ₹999", sub: "Everyday Terracotta & Gifts", href: "/products?maxPrice=999" },
  { label: "₹1,000 – ₹2,499", sub: "Handloom & Folk Art", href: "/products?minPrice=1000&maxPrice=2499" },
  { label: "₹2,500 – ₹4,999", sub: "Artisanal Home & Brass", href: "/products?minPrice=2500&maxPrice=4999" },
  { label: "₹5,000 & Above", sub: "Heirloom Collectibles", href: "/products?minPrice=5000" },
];

export function HomeClient({
  categories,
  featuredProducts,
  dealProducts,
  topRatedProducts,
  artisans,
  supabaseReady,
}: {
  categories: Category[];
  featuredProducts: Product[];
  dealProducts: Product[];
  topRatedProducts: Product[];
  artisans: ArtisanProfile[];
  supabaseReady: boolean;
}) {
  const { locale, t } = useLocale();

  return (
    <div className="bg-cream">
      {/* FLIPKART-STYLE CATEGORY VISUAL STRIP */}
      {categories.length > 0 && (
        <section className="bg-surface border-b border-border-warm">
          <div className="max-w-[1400px] mx-auto px-4 sm:px-6 py-3">
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-3">
              {categories.map((cat) => {
                const name =
                  locale === "hi" && cat.name_hi ? cat.name_hi : cat.name;
                return (
                  <Link
                    key={cat.id}
                    href={`/products?category=${cat.slug}`}
                    className="group flex flex-col items-center text-center p-2 rounded-2xl hover:bg-cream transition"
                  >
                    <div className="relative h-14 w-14 sm:h-16 sm:w-16 rounded-2xl overflow-hidden border border-border-warm bg-cream-dark shadow-sm">
                      <Image
                        src={cat.image_url || "/images/hero-crafts.jpg"}
                        alt={name}
                        fill
                        sizes="64px"
                        className="object-cover transition duration-300 group-hover:scale-110"
                      />
                    </div>
                    <span className="mt-1.5 text-xs font-semibold text-earthy group-hover:text-terracotta line-clamp-1">
                      {name}
                    </span>
                  </Link>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* AMAZON-STYLE HERO + 4-QUAD MERCHANDISING GRID */}
      <section className="bg-indian-pattern border-b border-border-warm">
        <div className="max-w-[1400px] mx-auto px-4 sm:px-6 py-8 lg:py-10 space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            {/* Hero Banner */}
            <div className="lg:col-span-8 relative rounded-3xl overflow-hidden border border-border-warm bg-earthy text-cream shadow-md min-h-[340px] flex items-end">
              <Image
                src="/images/hero-crafts.jpg"
                alt="Authentic Indian handicrafts including terracotta pottery, Banarasi textile, brass diya, and carved rosewood"
                fill
                preload
                sizes="(max-width: 1024px) 100vw, 66vw"
                className="object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-r from-espresso/90 via-espresso/60 to-transparent" />
              <div className="relative z-10 p-6 sm:p-10 max-w-xl space-y-4">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-terracotta px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-white">
                  <Sparkles className="h-3 w-3" />
                  {t.home.heroBadge}
                </span>
                <h1 className="font-serif text-3xl sm:text-5xl font-bold leading-[1.08]">
                  {t.home.heroTitle}
                </h1>
                <p className="text-xs sm:text-sm text-cream/85 leading-relaxed">
                  {t.home.heroDesc}
                </p>
                <div className="flex flex-wrap gap-3 pt-1">
                  <Link
                    href="/products"
                    className="inline-flex items-center gap-2 rounded-full bg-terracotta px-6 py-2.5 text-xs sm:text-sm font-semibold text-white hover:bg-terracotta-dark transition"
                  >
                    {t.home.exploreCrafts}
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                  <Link
                    href="/artisan/onboarding"
                    className="inline-flex items-center gap-2 rounded-full border border-cream/35 bg-espresso/40 backdrop-blur-sm px-5 py-2.5 text-xs sm:text-sm font-semibold text-cream hover:bg-cream/15 transition"
                  >
                    {t.nav.becomeArtisan}
                  </Link>
                </div>
              </div>
            </div>

            {/* Side Merchandising Cards (Amazon/Flipkart style) */}
            <div className="lg:col-span-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-4">
              <div className="rounded-3xl border border-border-warm bg-surface p-5 flex flex-col justify-between shadow-sm">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-terracotta flex items-center gap-1.5">
                    <IndianRupee className="h-3.5 w-3.5" />
                    Shop by Budget
                  </p>
                  <h2 className="mt-1 font-serif text-xl font-bold text-earthy">
                    Handcrafted for Every Home
                  </h2>
                </div>
                <div className="mt-3 grid grid-cols-2 gap-2">
                  {BUDGET_BUCKETS.map((b) => (
                    <Link
                      key={b.href}
                      href={b.href}
                      className="rounded-xl border border-border-warm bg-cream/60 p-2.5 hover:border-terracotta transition"
                    >
                      <p className="text-xs font-bold text-earthy">{b.label}</p>
                      <p className="text-[10px] text-clay mt-0.5 line-clamp-1">
                        {b.sub}
                      </p>
                    </Link>
                  ))}
                </div>
              </div>

              <div className="rounded-3xl border border-border-warm bg-terracotta-soft/60 p-5 flex items-center justify-between gap-4 shadow-sm">
                <div className="space-y-1.5">
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-terracotta-dark">
                    <Tag className="h-3.5 w-3.5" />
                    Direct Artisan Value
                  </span>
                  <h2 className="font-serif text-xl font-bold text-earthy">
                    Cash on Delivery + Tracked Shipping
                  </h2>
                  <p className="text-xs text-clay">
                    Complimentary shipping on orders ₹1,499+.
                  </p>
                </div>
                <Link
                  href="/products?deals=true"
                  className="shrink-0 rounded-full bg-earthy px-4 py-2 text-xs font-semibold text-cream hover:bg-terracotta transition"
                >
                  View Deals
                </Link>
              </div>
            </div>
          </div>

          {!supabaseReady && (
            <div className="rounded-2xl border border-amber-300 bg-amber-50/90 p-4 text-xs text-amber-950">
              <strong>Database Setup Pending:</strong> Connect your Supabase
              project in <code>.env.local</code> to load live products and accounts.
            </div>
          )}
        </div>
      </section>

      {/* TRUST STRIP */}
      <section className="border-b border-border-warm bg-surface">
        <div className="max-w-[1400px] mx-auto px-4 sm:px-6 py-5 grid grid-cols-1 md:grid-cols-3 gap-5">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-terracotta-soft text-terracotta">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-serif text-base font-bold text-earthy">
                {t.home.trust1Title}
              </h2>
              <p className="text-xs text-clay">{t.home.trust1Desc}</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-terracotta-soft text-terracotta">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-serif text-base font-bold text-earthy">
                {t.home.trust2Title}
              </h2>
              <p className="text-xs text-clay">{t.home.trust2Desc}</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-terracotta-soft text-terracotta">
              <Truck className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-serif text-base font-bold text-earthy">
                {t.home.trust3Title}
              </h2>
              <p className="text-xs text-clay">{t.home.trust3Desc}</p>
            </div>
          </div>
        </div>
      </section>

      {/* FEATURED / BESTSELLING HANDICRAFTS */}
      <section className="max-w-[1400px] mx-auto px-4 sm:px-6 py-10 space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-terracotta">
              {t.home.featuredEyebrow}
            </p>
            <h2 className="mt-1 font-serif text-3xl font-bold text-earthy">
              {t.home.featuredTitle}
            </h2>
          </div>
          <Link
            href="/products"
            className="inline-flex items-center gap-1.5 rounded-full border border-border-warm bg-surface px-4 py-2 text-xs font-semibold text-earthy hover:border-terracotta hover:text-terracotta transition"
          >
            {t.home.viewAllProducts} <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {featuredProducts.length === 0 ? (
          <EmptyState
            icon={<Store className="h-6 w-6" />}
            title="Live Marketplace Ready for First Artisan Listings"
            description="No products are published yet. Register as an artisan at /artisan/onboarding, approve the studio in /admin/artisans, and publish handcrafted works from /seller."
            actionLabel="Open Artisan Onboarding"
            actionHref="/artisan/onboarding"
          />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {featuredProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </section>

      {/* DEALS & OFFERS SHELF (shown when discounted products exist) */}
      {dealProducts.length > 0 && (
        <section className="max-w-[1400px] mx-auto px-4 sm:px-6 py-8 space-y-5">
          <div className="rounded-3xl border border-border-warm bg-surface p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.2em] text-terracotta">
                  Artisan Offers
                </p>
                <h2 className="mt-1 font-serif text-2xl sm:text-3xl font-bold text-earthy">
                  Today&apos;s Craft Deals
                </h2>
              </div>
              <Link
                href="/products?deals=true"
                className="text-xs font-semibold text-terracotta hover:underline"
              >
                See all deals →
              </Link>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {dealProducts.slice(0, 4).map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* TOP RATED SHELF (shown when products exist) */}
      {topRatedProducts.length > 0 && (
        <section className="max-w-[1400px] mx-auto px-4 sm:px-6 py-8 space-y-5">
          <div className="flex items-end justify-between gap-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-terracotta">
                Customer Favorites
              </p>
              <h2 className="mt-1 font-serif text-3xl font-bold text-earthy">
                Highest Rated Crafts
              </h2>
            </div>
            <Link
              href="/products?sort=rating"
              className="text-xs font-semibold text-terracotta hover:underline"
            >
              View all top rated →
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {topRatedProducts.slice(0, 4).map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </section>
      )}

      {/* SIX TIMELESS CRAFT DISCIPLINES (Full Category Cards) */}
      <section className="max-w-[1400px] mx-auto px-4 sm:px-6 py-10">
        <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-terracotta">
              {t.home.categoriesEyebrow}
            </p>
            <h2 className="mt-1 font-serif text-3xl font-bold text-earthy">
              {t.home.categoriesTitle}
            </h2>
          </div>
          <Link
            href="/categories"
            className="text-xs font-semibold text-terracotta hover:underline"
          >
            Explore All Categories →
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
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
                className="group relative rounded-2xl overflow-hidden border border-border-warm bg-surface shadow-sm transition hover:shadow-md flex items-center gap-4 p-3"
              >
                <div className="relative h-24 w-24 rounded-xl overflow-hidden bg-cream-dark shrink-0">
                  <Image
                    src={cat.image_url || "/images/hero-crafts.jpg"}
                    alt={name}
                    fill
                    sizes="96px"
                    className="object-cover transition duration-500 group-hover:scale-105"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <h3 className="font-serif text-xl font-bold text-earthy group-hover:text-terracotta transition">
                    {name}
                  </h3>
                  <p className="mt-1 text-xs text-clay line-clamp-2">{desc}</p>
                </div>
                <ArrowRight className="h-4 w-4 text-terracotta shrink-0 mr-2" />
              </Link>
            );
          })}
        </div>
      </section>

      {/* ARTISANS SPOTLIGHT */}
      <section className="bg-cream-dark/60 border-y border-border-warm py-12">
        <div className="max-w-[1400px] mx-auto px-4 sm:px-6">
          <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-terracotta">
                {t.home.artisansEyebrow}
              </p>
              <h2 className="mt-1 font-serif text-3xl font-bold text-earthy">
                {t.home.artisansTitle}
              </h2>
            </div>
            <Link
              href="/artisans"
              className="text-xs font-semibold text-terracotta hover:underline"
            >
              {t.home.viewAllArtisans} →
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
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {artisans.slice(0, 3).map((artisan) => (
                <Link
                  key={artisan.id}
                  href={`/artisans/${artisan.slug}`}
                  className="group rounded-2xl border border-border-warm bg-surface p-5 transition hover:shadow-md"
                >
                  <div className="flex items-center gap-3.5">
                    <div className="relative h-14 w-14 rounded-full overflow-hidden bg-cream-dark border border-border-warm shrink-0">
                      <Image
                        src={artisan.avatar_url || "/images/artisan-workshop.jpg"}
                        alt={artisan.studio_name}
                        fill
                        sizes="56px"
                        className="object-cover"
                      />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <h3 className="font-serif text-xl font-bold text-earthy truncate group-hover:text-terracotta">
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
                  <p className="mt-3 text-xs text-clay line-clamp-3 leading-relaxed">
                    {artisan.biography}
                  </p>
                </Link>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* SELL ON HASTKALA CTA */}
      <section className="max-w-[1400px] mx-auto px-4 sm:px-6 py-12">
        <div className="rounded-3xl overflow-hidden bg-terracotta-motif text-cream grid grid-cols-1 lg:grid-cols-12 items-center shadow-xl">
          <div className="lg:col-span-7 p-8 sm:p-10 space-y-4">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-ochre">
              {t.home.storyEyebrow}
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl font-bold leading-tight">
              {t.home.storyTitle}
            </h2>
            <p className="text-sm text-cream/85 leading-relaxed max-w-2xl">
              {t.home.storyDesc}
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <Link
                href="/artisan/onboarding"
                className="inline-flex items-center gap-2 rounded-full bg-terracotta px-6 py-3 text-xs sm:text-sm font-semibold text-white hover:bg-terracotta-dark transition"
              >
                {t.home.applyArtisan}
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/about"
                className="inline-flex items-center gap-2 rounded-full border border-cream/30 px-6 py-3 text-xs sm:text-sm font-semibold text-cream hover:bg-cream/10 transition"
              >
                {t.nav.about}
              </Link>
            </div>
          </div>
          <div className="lg:col-span-5 relative min-h-[240px] h-full">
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
