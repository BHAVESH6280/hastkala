import React from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowRight, Compass, Sparkles } from "lucide-react";

const SECTION_LINKS = [
  { label: "Our Story & Mission", href: "#our-story" },
  { label: "Artisan Challenges", href: "#challenges" },
  { label: "Marketplace & AI Vision", href: "#technology" },
  { label: "Meet the Founder", href: "#founder" },
  { label: "Future Roadmap", href: "#roadmap" },
];

export function AboutHero() {
  return (
    <section
      aria-labelledby="about-hero-heading"
      className="relative overflow-hidden bg-gradient-to-br from-maroon-dark via-maroon to-earthy text-cream"
    >
      {/* Subtle decorative gold/terracotta glow accents */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 -right-24 h-80 w-80 rounded-full bg-ochre/15 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 -left-24 h-72 w-72 rounded-full bg-terracotta/20 blur-3xl"
      />

      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          <div className="lg:col-span-7 space-y-6 animate-fade-up">
            <div className="inline-flex items-center gap-2 rounded-full border border-ochre/40 bg-maroon-dark/60 px-3.5 py-1.5 text-xs font-semibold tracking-wider uppercase text-ochre">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              <span>About HASTKALA</span>
            </div>

            <div className="space-y-3">
              <p className="text-sm sm:text-base font-medium tracking-wide text-ochre/95">
                HASTKALA — Every Craft Has a Story.
              </p>
              <h1
                id="about-hero-heading"
                className="font-serif text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-cream leading-[1.1]"
              >
                Connecting India&apos;s Living Craft Heritage with Modern Digital
                Technology.
              </h1>
            </div>

            <p className="text-base sm:text-lg text-cream/85 leading-relaxed max-w-2xl">
              HASTKALA is an India-focused digital handicrafts marketplace
              envisioned to connect traditional Indian artisans with customers
              through accessible technology—empowering craftspeople, honoring
              regional heritage, and helping handmade creations reach wider
              audiences.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                href="/products"
                className="inline-flex items-center gap-2 rounded-full bg-terracotta px-6 py-3 text-sm font-semibold text-white shadow-md hover:bg-terracotta-dark transition"
              >
                Explore Handcrafted Catalogue
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <a
                href="#founder"
                className="inline-flex items-center gap-2 rounded-full border border-ochre/45 bg-cream/10 px-6 py-3 text-sm font-semibold text-cream hover:bg-cream/15 transition"
              >
                <Compass className="h-4 w-4 text-ochre" aria-hidden="true" />
                Meet the Founder
              </a>
            </div>

            {/* Quick Section Jump Links */}
            <nav
              aria-label="About page sections"
              className="pt-4 border-t border-cream/15 flex flex-wrap gap-2"
            >
              {SECTION_LINKS.map((item) => (
                <a
                  key={item.href}
                  href={item.href}
                  className="rounded-full bg-cream/10 hover:bg-ochre/20 border border-cream/15 px-3 py-1 text-xs font-medium text-cream/90 transition"
                >
                  {item.label}
                </a>
              ))}
            </nav>
          </div>

          <div className="lg:col-span-5 animate-fade-up">
            <div className="relative rounded-3xl overflow-hidden border border-ochre/30 bg-espresso shadow-2xl">
              <div className="relative aspect-[4/3] sm:aspect-[5/4]">
                <Image
                  src="/images/artisan-workshop.jpg"
                  alt="Indian artisan shaping traditional clay pottery on a potter's wheel"
                  fill
                  preload
                  sizes="(max-width: 1024px) 100vw, 42vw"
                  className="object-cover"
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-t from-espresso/85 via-espresso/20 to-transparent"
                />
              </div>
              <div className="p-5 sm:p-6 bg-maroon-dark/95 border-t border-ochre/25 space-y-1.5">
                <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-ochre">
                  Built for India&apos;s Craft Clusters
                </p>
                <p className="font-serif text-xl font-semibold text-cream">
                  Craftsmanship Sustained by Digital Inclusion
                </p>
                <p className="text-xs text-cream/75 leading-relaxed">
                  From pottery wheels and handlooms to regional paintings and
                  woodcarving, every craft carries heritage worth preserving.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
