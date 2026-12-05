import React from "react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, HeartHandshake, ShieldCheck, Sparkles } from "lucide-react";
import { HeritageDivider } from "@/components/ui/IndianPattern";

export const metadata: Metadata = {
  title: "About HASTKALA",
  description:
    "Discover HASTKALA's mission to connect discerning patrons directly with India's master artisans. Every craft has a story.",
};

export default function AboutPage() {
  return (
    <div className="bg-cream min-h-[75vh] py-14">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
        <div className="text-center max-w-3xl mx-auto space-y-4">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-terracotta">
            Our Heritage &amp; Purpose
          </p>
          <h1 className="font-serif text-4xl sm:text-5xl font-bold text-earthy">
            Every Craft Has a Story.
          </h1>
          <p className="text-base text-clay leading-relaxed">
            HASTKALA was founded to celebrate and sustain India&apos;s living
            handicraft traditions—creating a direct, transparent bridge between
            rural master workshops and homes around the world.
          </p>
        </div>

        <div className="relative aspect-[16/8] rounded-3xl overflow-hidden border border-border-warm shadow-lg">
          <Image
            src="/images/artisan-workshop.jpg"
            alt="Indian master potter crafting clay vessels in studio"
            fill
            preload
            sizes="(max-width: 1024px) 100vw, 1024px"
            className="object-cover"
          />
        </div>

        <HeritageDivider />

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="rounded-2xl border border-border-warm bg-surface p-6 space-y-3">
            <Sparkles className="h-6 w-6 text-terracotta" />
            <h2 className="font-serif text-2xl font-bold text-earthy">
              Living Craft Lineages
            </h2>
            <p className="text-sm text-clay leading-relaxed">
              From Jaipur blue pottery and Banarasi handloom to Madhubani folk
              art and Saharanpur woodcarving, every piece reflects generations
              of regional mastery.
            </p>
          </div>

          <div className="rounded-2xl border border-border-warm bg-surface p-6 space-y-3">
            <HeartHandshake className="h-6 w-6 text-terracotta" />
            <h2 className="font-serif text-2xl font-bold text-earthy">
              Direct Studio Partnerships
            </h2>
            <p className="text-sm text-clay leading-relaxed">
              Artisans manage their own studios, pricing, inventory, and stories
              directly on HASTKALA—keeping value within craft communities.
            </p>
          </div>

          <div className="rounded-2xl border border-border-warm bg-surface p-6 space-y-3">
            <ShieldCheck className="h-6 w-6 text-terracotta" />
            <h2 className="font-serif text-2xl font-bold text-earthy">
              Verified Authenticity
            </h2>
            <p className="text-sm text-clay leading-relaxed">
              Every artisan studio and craft listing is reviewed before
              publication so patrons receive genuine, small-batch handmade work.
            </p>
          </div>
        </div>

        <div className="rounded-3xl bg-earthy text-cream p-8 sm:p-10 flex flex-col sm:flex-row items-center justify-between gap-6">
          <div>
            <h2 className="font-serif text-3xl font-bold">
              Are you an Indian artisan or craft collective?
            </h2>
            <p className="mt-2 text-sm text-cream/80">
              Apply for verification and open your digital storefront on HASTKALA.
            </p>
          </div>
          <Link
            href="/artisan/onboarding"
            className="inline-flex items-center gap-2 rounded-full bg-terracotta px-6 py-3 text-sm font-semibold text-white hover:bg-terracotta-dark transition shrink-0"
          >
            Join as Artisan <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </div>
  );
}
