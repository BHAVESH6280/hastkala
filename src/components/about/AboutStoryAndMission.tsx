import React from "react";
import Image from "next/image";
import { Compass, HeartHandshake, Landmark, Target } from "lucide-react";

const HERITAGE_GALLERY = [
  {
    src: "/images/cat-pottery.jpg",
    alt: "Handcrafted Indian pottery and ceramic vessels",
    label: "Pottery & Ceramics",
  },
  {
    src: "/images/cat-textiles.jpg",
    alt: "Traditional woven Indian handloom textiles",
    label: "Handloom Textiles",
  },
  {
    src: "/images/cat-paintings.jpg",
    alt: "Intricate Indian folk and heritage paintings",
    label: "Folk Paintings",
  },
  {
    src: "/images/cat-woodcraft.jpg",
    alt: "Hand-carved traditional Indian woodcraft",
    label: "Woodcraft",
  },
];

export function AboutStoryAndMission() {
  return (
    <section
      id="our-story"
      aria-labelledby="story-mission-heading"
      className="py-14 sm:py-16"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-14">
        {/* Our Story & Inspiration */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-6 space-y-5">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-maroon">
              Our Story &amp; Inspiration
            </p>
            <h2
              id="story-mission-heading"
              className="font-serif text-3xl sm:text-4xl font-bold text-earthy leading-tight"
            >
              Bridging Timeless Rural Craftsmanship with Everyday Digital Access
            </h2>
            <p className="text-sm sm:text-base text-clay leading-relaxed">
              Across India&apos;s towns and villages, generations of artisans
              create remarkable pottery, handwoven textiles, folk art, wood
              carvings, jewellery, and home decor. Yet much of this work remains
              limited to local markets, seasonal exhibitions, or multi-layered
              distribution chains.
            </p>
            <p className="text-sm sm:text-base text-clay leading-relaxed">
              HASTKALA began with a simple question: what if modern software,
              transparent storytelling, and Indian-language AI tools were
              designed specifically around traditional craftspeople? Instead of
              forcing artisans into complex generic marketplaces, HASTKALA aims
              to give each craft studio an identity where materials, regional
              origin, and human skill stand at the center.
            </p>
          </div>

          <div className="lg:col-span-6 grid grid-cols-2 gap-4">
            {HERITAGE_GALLERY.map((item) => (
              <div
                key={item.src}
                className="group relative aspect-[4/3] rounded-2xl overflow-hidden border border-border-warm bg-surface shadow-sm"
              >
                <Image
                  src={item.src}
                  alt={item.alt}
                  fill
                  sizes="(max-width: 768px) 50vw, 24vw"
                  className="object-cover transition duration-500 group-hover:scale-105"
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-t from-espresso/80 via-transparent to-transparent"
                />
                <span className="absolute bottom-3 left-3 right-3 text-xs sm:text-sm font-semibold text-cream drop-shadow">
                  {item.label}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Mission & Vision Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <article className="rounded-3xl border border-maroon/20 bg-surface p-7 sm:p-8 shadow-sm hover:shadow-md transition space-y-4">
            <div className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-maroon-soft text-maroon">
              <Target className="h-5 w-5" aria-hidden="true" />
            </div>
            <h3 className="font-serif text-2xl sm:text-3xl font-bold text-earthy">
              Our Mission
            </h3>
            <p className="text-sm sm:text-base text-clay leading-relaxed">
              To empower Indian artisans with an intuitive, trustworthy digital
              marketplace that promotes India&apos;s diverse handicraft
              heritage, improves digital and linguistic accessibility, and helps
              authentic handmade products reach appreciative customers across the
              country.
            </p>
          </article>

          <article className="rounded-3xl border border-ochre/35 bg-surface p-7 sm:p-8 shadow-sm hover:shadow-md transition space-y-4">
            <div className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-terracotta-soft text-terracotta-dark">
              <Compass className="h-5 w-5" aria-hidden="true" />
            </div>
            <h3 className="font-serif text-2xl sm:text-3xl font-bold text-earthy">
              Our Vision
            </h3>
            <p className="text-sm sm:text-base text-clay leading-relaxed">
              To build a technology-enabled ecosystem where language barriers and
              technical complexity never hold back a skilled maker—enabling
              artisans to present their studios proudly in their own voice and
              language while preserving cultural heritage for future
              generations.
            </p>
          </article>
        </div>

        {/* Cultural Preservation Highlight */}
        <div className="rounded-3xl border border-border-warm bg-cream-dark/70 p-7 sm:p-10 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-8 space-y-3">
            <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-maroon">
              <Landmark className="h-4 w-4 text-ochre" aria-hidden="true" />
              <span>Cultural Preservation</span>
            </div>
            <h3 className="font-serif text-2xl sm:text-3xl font-bold text-earthy">
              Protecting Regional Identity Beyond Mass Production
            </h3>
            <p className="text-sm sm:text-base text-clay leading-relaxed">
              Handmade crafts carry local motifs, natural materials, and
              regional techniques passed across families and workshops.
              HASTKALA treats craft provenance—materials, origin city and state,
              artisan biography, and traditional process—as essential product
              context so every purchase supports living cultural lineages rather
              than anonymous factory replicas.
            </p>
          </div>
          <div className="lg:col-span-4 rounded-2xl border border-ochre/30 bg-surface p-5 space-y-2 shadow-sm">
            <div className="flex items-center gap-2 text-terracotta-dark font-semibold text-sm">
              <HeartHandshake className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Respect for Provenance</span>
            </div>
            <p className="text-xs sm:text-sm text-clay leading-relaxed">
              AI translations and listing tools on HASTKALA are engineered to
              preserve factual materials, dimensions, origin regions, and
              transparent pricing without altering craft truths.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
