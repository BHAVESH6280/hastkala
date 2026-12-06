import React from "react";
import Link from "next/link";
import {
  ArrowRight,
  Bot,
  Cpu,
  Database,
  Layers,
  Mic,
  Milestone,
  ShoppingBag,
  Sparkles,
  Volume2,
} from "lucide-react";

const MARKETPLACE_FEATURES = [
  {
    icon: ShoppingBag,
    title: "Curated Craft Discovery",
    desc: "Browse pottery & ceramics, handloom textiles, home decor, folk paintings, jewellery, and carved woodcraft with price, category, and rating filters.",
  },
  {
    icon: Layers,
    title: "Artisan Studio Profiles",
    desc: "Explore craftspeople by region and craft specialization with dedicated workshop stories and direct studio catalogs.",
  },
  {
    icon: Database,
    title: "Secure Full-Stack Commerce",
    desc: "Built with wishlist saving, cart persistence, server-validated inventory checks, order tracking, and Cash on Delivery checkout.",
  },
  {
    icon: Cpu,
    title: "Seller Studio & Translation Tools",
    desc: "Approved artisans get a dedicated workspace to publish handmade items, manage stock and orders, and generate multilingual product descriptions.",
  },
];

const TECH_PILLARS = [
  {
    title: "Modern Full-Stack Web Architecture",
    desc: "Built on Next.js App Router, React, and TypeScript with server-rendered product and artisan routes, responsive Tailwind UI, and accessible keyboard navigation.",
  },
  {
    title: "Database Security & Row Level Security",
    desc: "Powered by Supabase PostgreSQL with Row Level Security policies and server-side validation so customer orders, seller catalogs, and admin verification stay protected.",
  },
  {
    title: "Structured Tool-Calling Architecture",
    desc: "AI actions map strictly to verified platform capabilities—product search, cart & wishlist actions, authenticated order lookup, and draft listing generation requiring explicit user confirmation.",
  },
];

const ROADMAP_ITEMS = [
  {
    phase: "Phase 01 · Active Foundation",
    title: "Core Marketplace, Verification & Multilingual AI",
    desc: "Verified artisan onboarding, storefront commerce, 22-language UI localization with RTL Urdu support, and voice-assisted customer & seller tooling.",
  },
  {
    phase: "Phase 02 · Planned Expansion",
    title: "Broader Dialect Voice Coverage & Curated Craft Guides",
    desc: "Deepening native speech recognition and natural voice accuracy across underrepresented regional languages and craft-cluster origin guides.",
  },
  {
    phase: "Phase 03 · Future Direction",
    title: "Craft Cluster Collaboration & Enhanced Maker Tooling",
    desc: "Supporting regional artisan collectives with streamlined bulk catalog management, richer packaging guidelines, and transparent order logistics workflows.",
  },
];

export function MarketplaceAndAiInnovation() {
  return (
    <section
      id="technology"
      aria-labelledby="tech-innovation-heading"
      className="py-14 sm:py-16"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-16">
        {/* Marketplace Features */}
        <div className="space-y-8">
          <div className="max-w-3xl space-y-2.5">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-terracotta">
              Platform Capabilities
            </p>
            <h2
              id="tech-innovation-heading"
              className="font-serif text-3xl sm:text-4xl font-bold text-earthy"
            >
              Marketplace Features &amp; Technical Foundation
            </h2>
            <p className="text-sm sm:text-base text-clay leading-relaxed">
              Designed from the ground up as a practical digital platform where
              discoverability for patrons meets clarity for artisans.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {MARKETPLACE_FEATURES.map((feat) => {
              const Icon = feat.icon;
              return (
                <article
                  key={feat.title}
                  className="rounded-2xl border border-border-warm bg-surface p-6 space-y-3 hover:border-terracotta/50 hover:shadow-md transition"
                >
                  <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-terracotta-soft text-terracotta-dark">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <h3 className="font-serif text-xl font-bold text-earthy">
                    {feat.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-clay leading-relaxed">
                    {feat.desc}
                  </p>
                </article>
              );
            })}
          </div>
        </div>

        {/* Technology + AI Multilingual & Voice Assistant Vision */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          <div className="lg:col-span-6 rounded-3xl border border-border-warm bg-surface p-7 sm:p-8 space-y-6">
            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-maroon">
                Technology &amp; Innovation
              </p>
              <h3 className="font-serif text-2xl sm:text-3xl font-bold text-earthy">
                Engineering Reliability for Real Commerce
              </h3>
            </div>

            <div className="space-y-4">
              {TECH_PILLARS.map((pillar) => (
                <div
                  key={pillar.title}
                  className="rounded-2xl border border-border-warm/80 bg-cream/55 p-4 space-y-1.5"
                >
                  <h4 className="font-semibold text-sm text-earthy">
                    {pillar.title}
                  </h4>
                  <p className="text-xs sm:text-sm text-clay leading-relaxed">
                    {pillar.desc}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-6 rounded-3xl bg-maroon-dark text-cream p-7 sm:p-8 border border-ochre/30 shadow-lg flex flex-col justify-between space-y-6">
            <div className="space-y-4">
              <div className="inline-flex items-center gap-2 rounded-full border border-ochre/40 bg-maroon px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-ochre">
                <Bot className="h-3.5 w-3.5" aria-hidden="true" />
                <span>HASTKALA AI · Multilingual &amp; Voice Vision</span>
              </div>
              <h3 className="font-serif text-2xl sm:text-3xl font-bold text-cream">
                Voice-First Access Across India&apos;s Linguistic Diversity
              </h3>
              <p className="text-sm text-cream/85 leading-relaxed">
                India&apos;s craftspeople and shoppers speak many languages. Our
                AI assistant is built around an extensible multilingual architecture
                targeting all 22 languages in the Eighth Schedule of the Indian
                Constitution—including full RTL support for Urdu—paired with
                speech recognition, spoken voice output, and safety confirmations.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="rounded-2xl bg-cream/10 border border-cream/15 p-4 space-y-1.5">
                <div className="flex items-center gap-2 text-ochre text-xs font-semibold uppercase tracking-wider">
                  <Mic className="h-4 w-4" aria-hidden="true" />
                  <span>Voice-Guided Seller Listing</span>
                </div>
                <p className="text-xs text-cream/80 leading-relaxed">
                  Artisans can describe a handmade item by voice or text to
                  draft titles, descriptions, categories, and prices—reviewed
                  and confirmed before publishing.
                </p>
              </div>
              <div className="rounded-2xl bg-cream/10 border border-cream/15 p-4 space-y-1.5">
                <div className="flex items-center gap-2 text-ochre text-xs font-semibold uppercase tracking-wider">
                  <Volume2 className="h-4 w-4" aria-hidden="true" />
                  <span>Natural Customer Discovery</span>
                </div>
                <p className="text-xs text-cream/80 leading-relaxed">
                  Customers can search crafts, compare pieces, open their cart
                  or wishlist, and check their own order status using text or
                  regional speech.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Future Roadmap */}
        <div id="roadmap" className="space-y-8 scroll-mt-24">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="space-y-2 max-w-2xl">
              <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-maroon">
                <Milestone className="h-4 w-4 text-ochre" aria-hidden="true" />
                <span>Future Roadmap</span>
              </div>
              <h2 className="font-serif text-3xl sm:text-4xl font-bold text-earthy">
                Building Step by Step with Craft Communities
              </h2>
            </div>
            <p className="text-xs sm:text-sm text-clay max-w-sm">
              Transparent priorities focused on practical usability, honest
              language coverage, and artisan ownership.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {ROADMAP_ITEMS.map((step) => (
              <article
                key={step.phase}
                className="rounded-2xl border border-border-warm bg-surface p-6 space-y-3 relative overflow-hidden"
              >
                <span className="inline-flex items-center gap-1.5 rounded-full bg-cream-dark px-3 py-1 text-[11px] font-semibold text-maroon">
                  <Sparkles className="h-3 w-3 text-ochre" aria-hidden="true" />
                  {step.phase}
                </span>
                <h3 className="font-serif text-xl font-bold text-earthy">
                  {step.title}
                </h3>
                <p className="text-xs sm:text-sm text-clay leading-relaxed">
                  {step.desc}
                </p>
              </article>
            ))}
          </div>
        </div>

        {/* Bottom Action Banner */}
        <div className="rounded-3xl bg-terracotta-motif text-cream p-8 sm:p-10 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6 shadow-lg">
          <div className="space-y-2 max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-ochre">
              Be Part of the Journey
            </p>
            <h2 className="font-serif text-3xl font-bold text-cream">
              Explore Authentic Indian Craftsmanship or Onboard Your Workshop
            </h2>
            <p className="text-sm text-cream/80 leading-relaxed">
              Whether you collect handcrafted objects or create traditional art
              in an Indian workshop, HASTKALA welcomes you.
            </p>
          </div>
          <div className="flex flex-wrap gap-3 shrink-0">
            <Link
              href="/products"
              className="inline-flex items-center gap-2 rounded-full bg-ochre px-6 py-3 text-sm font-semibold text-espresso hover:brightness-105 transition"
            >
              Browse Crafts
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link
              href="/artisan/onboarding"
              className="inline-flex items-center gap-2 rounded-full bg-terracotta px-6 py-3 text-sm font-semibold text-white hover:bg-terracotta-dark transition"
            >
              Join as Artisan
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
