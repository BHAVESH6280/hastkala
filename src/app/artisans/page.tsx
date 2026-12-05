import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { BadgeCheck, MapPin, Search, Sparkles } from "lucide-react";
import { getApprovedArtisans } from "@/lib/queries/storefront";
import { EmptyState } from "@/components/ui/EmptyState";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Artisans & Heritage Studios",
  description:
    "Meet verified Indian master artisans, weavers, potters, painters, and woodcarvers behind HASTKALA.",
};

export default async function ArtisansPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q : "";
  const state = typeof sp.state === "string" ? sp.state : "";

  const artisans = await getApprovedArtisans({
    q: q || undefined,
    state: state || undefined,
  });

  return (
    <div className="bg-indian-pattern min-h-[75vh] py-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-terracotta">
              Master Karigars
            </p>
            <h1 className="mt-2 font-serif text-4xl font-bold text-earthy">
              Artisans Across India
            </h1>
            <p className="mt-2 text-sm text-clay leading-relaxed">
              Every studio on HASTKALA is verified for authentic handmade practice,
              regional craft lineage, and fair direct-to-patron pricing.
            </p>
          </div>
          <Link
            href="/artisan/onboarding"
            className="inline-flex items-center gap-2 rounded-full bg-terracotta px-5 py-2.5 text-xs font-semibold text-white hover:bg-terracotta-dark transition shrink-0"
          >
            <Sparkles className="h-4 w-4" />
            Apply to Join as Artisan
          </Link>
        </div>

        {/* Search form */}
        <form
          action="/artisans"
          method="get"
          className="rounded-2xl border border-border-warm bg-surface p-4 mb-8 grid grid-cols-1 sm:grid-cols-12 gap-3"
        >
          <div className="sm:col-span-6 relative">
            <Search className="h-4 w-4 text-clay absolute left-3.5 top-3" />
            <input
              type="search"
              name="q"
              defaultValue={q}
              placeholder="Search studio name, craft, or city..."
              className="w-full rounded-xl border border-border-warm bg-cream/50 pl-10 pr-4 py-2 text-sm text-espresso"
            />
          </div>
          <div className="sm:col-span-4">
            <input
              type="text"
              name="state"
              defaultValue={state}
              placeholder="Filter by state (e.g. Rajasthan, Bihar)"
              className="w-full rounded-xl border border-border-warm bg-cream/50 px-4 py-2 text-sm text-espresso"
            />
          </div>
          <div className="sm:col-span-2 flex gap-2">
            <button
              type="submit"
              className="w-full rounded-full bg-earthy px-4 py-2 text-xs font-semibold text-cream hover:bg-terracotta transition"
            >
              Filter
            </button>
          </div>
        </form>

        {artisans.length === 0 ? (
          <EmptyState
            title="No approved artisan studios match your search"
            description="Artisans are verified by our curation team before appearing publicly. Apply to onboard your workshop or clear filters."
            actionLabel="Apply as an Artisan"
            actionHref="/artisan/onboarding"
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {artisans.map((artisan) => (
              <Link
                key={artisan.id}
                href={`/artisans/${artisan.slug}`}
                className="group rounded-3xl border border-border-warm bg-surface overflow-hidden shadow-sm transition hover:shadow-xl flex flex-col"
              >
                <div className="relative h-40 bg-cream-dark overflow-hidden">
                  <Image
                    src={artisan.banner_url || "/images/artisan-workshop.jpg"}
                    alt={`${artisan.studio_name} workshop`}
                    fill
                    sizes="(max-width: 768px) 100vw, 33vw"
                    className="object-cover transition duration-500 group-hover:scale-105"
                  />
                </div>
                <div className="p-6 flex-1 flex flex-col">
                  <div className="flex items-center gap-3 -mt-12 mb-3 relative z-10">
                    <div className="relative h-16 w-16 rounded-full overflow-hidden border-4 border-surface bg-cream-dark shadow">
                      <Image
                        src={
                          artisan.avatar_url || "/images/artisan-workshop.jpg"
                        }
                        alt={artisan.studio_name}
                        fill
                        sizes="64px"
                        className="object-cover"
                      />
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <h2 className="font-serif text-2xl font-bold text-earthy group-hover:text-terracotta transition">
                      {artisan.studio_name}
                    </h2>
                    {artisan.verified_badge && (
                      <BadgeCheck className="h-4 w-4 text-sage shrink-0" />
                    )}
                  </div>
                  <p className="text-xs font-semibold text-terracotta mt-0.5">
                    {artisan.craft_specialization} •{" "}
                    {artisan.years_of_experience} yrs experience
                  </p>
                  <p className="mt-1 inline-flex items-center gap-1 text-xs text-clay">
                    <MapPin className="h-3.5 w-3.5" />
                    {artisan.location_city}, {artisan.location_state}
                  </p>
                  <p className="mt-3 text-sm text-clay line-clamp-3 leading-relaxed">
                    {artisan.biography}
                  </p>
                  <span className="mt-auto pt-4 text-xs font-semibold text-terracotta">
                    Read Craft Story &amp; Shop →
                  </span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
