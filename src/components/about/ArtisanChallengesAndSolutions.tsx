import React from "react";
import {
  AlertCircle,
  CheckCircle2,
  Globe2,
  Languages,
  ShieldCheck,
  Sprout,
  Store,
} from "lucide-react";

const CHALLENGE_SOLUTIONS = [
  {
    icon: Store,
    challengeTitle: "Limited Direct Market Reach",
    challengeDesc:
      "Traditional artisans often depend on local fairs or intermediaries, leaving them disconnected from urban and pan-India buyers.",
    solutionTitle: "Dedicated Digital Studio Storefronts",
    solutionDesc:
      "Verified artisans receive a personal studio profile, public artisan page, and product showcase directly connecting buyers to makers.",
  },
  {
    icon: Languages,
    challengeTitle: "Language & Digital Literacy Barriers",
    challengeDesc:
      "Many craftspeople are most comfortable speaking regional Indian languages rather than typing detailed English product catalogs.",
    solutionTitle: "Multilingual & Voice-Guided Workflows",
    solutionDesc:
      "With voice-assisted listing drafts and multi-language translation across 22 Indian Schedule languages, artisans can work naturally in their own language.",
  },
  {
    icon: ShieldCheck,
    challengeTitle: "Trust & Authenticity Concerns Online",
    challengeDesc:
      "Buyers struggle to distinguish genuine handmade work from mass-produced imitations on generic e-commerce sites.",
    solutionTitle: "Artisan Onboarding & Studio Verification",
    solutionDesc:
      "Craftspeople submit studio details, craft specialization, and origin information for review before publishing items to the catalogue.",
  },
  {
    icon: Globe2,
    challengeTitle: "High Technical Overhead for Small Workshops",
    challengeDesc:
      "Independent craft studios rarely have the time or budget to build websites, manage databases, or maintain online order pipelines.",
    solutionTitle: "Integrated Seller Studio Dashboard",
    solutionDesc:
      "Artisans manage product inventory, stock counts, descriptions, translations, and customer order statuses from one accessible dashboard.",
  },
];

export function ArtisanChallengesAndSolutions() {
  return (
    <section
      id="challenges"
      aria-labelledby="challenges-heading"
      className="py-14 sm:py-16 bg-surface border-y border-border-warm"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
        <div className="max-w-3xl mx-auto text-center space-y-3">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-maroon">
            Challenges &amp; Solutions
          </p>
          <h2
            id="challenges-heading"
            className="font-serif text-3xl sm:text-4xl font-bold text-earthy"
          >
            Understanding Artisan Realities. Designing Practical Solutions.
          </h2>
          <p className="text-sm sm:text-base text-clay leading-relaxed">
            Helping traditional Indian crafts succeed online requires solving
            real barriers—visibility, trust, language access, and everyday
            usability for independent makers.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {CHALLENGE_SOLUTIONS.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.challengeTitle}
                className="rounded-3xl border border-border-warm bg-cream/60 p-6 sm:p-7 space-y-5 hover:border-ochre/60 transition"
              >
                <div className="flex items-start gap-3">
                  <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-maroon-soft text-maroon">
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </div>
                  <div className="space-y-1">
                    <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-maroon">
                      <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />
                      Artisan Challenge
                    </p>
                    <h3 className="font-serif text-xl font-bold text-earthy">
                      {item.challengeTitle}
                    </h3>
                    <p className="text-xs sm:text-sm text-clay leading-relaxed">
                      {item.challengeDesc}
                    </p>
                  </div>
                </div>

                <div className="rounded-2xl border border-sage/25 bg-surface p-4 sm:p-5 space-y-1.5">
                  <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-sage">
                    <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                    How HASTKALA Addresses It
                  </p>
                  <h4 className="font-serif text-lg font-bold text-earthy">
                    {item.solutionTitle}
                  </h4>
                  <p className="text-xs sm:text-sm text-clay leading-relaxed">
                    {item.solutionDesc}
                  </p>
                </div>
              </div>
            );
          })}
        </div>

        {/* Rural Entrepreneurship & Digital Inclusion */}
        <div className="rounded-3xl bg-gradient-to-r from-earthy via-maroon-dark to-earthy text-cream p-7 sm:p-10 shadow-md grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-8 space-y-2.5">
            <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-ochre">
              <Sprout className="h-4 w-4" aria-hidden="true" />
              <span>Rural Entrepreneurship &amp; Digital Inclusion</span>
            </div>
            <h3 className="font-serif text-2xl sm:text-3xl font-bold text-cream">
              Enabling Self-Reliant Craft Studios Across India
            </h3>
            <p className="text-sm text-cream/85 leading-relaxed">
              True digital inclusion means adapting software to people, not the
              other way around. By combining Cash on Delivery support, localized
              storefront interfaces, and voice-guided seller onboarding,
              HASTKALA aims to lower the barrier for rural craftspeople and
              small collectives to build independent digital storefronts.
            </p>
          </div>
          <div className="lg:col-span-4 grid grid-cols-2 gap-3 text-center">
            <div className="rounded-2xl bg-cream/10 border border-ochre/30 p-4">
              <p className="font-serif text-2xl font-bold text-ochre">22+</p>
              <p className="text-[11px] text-cream/80 mt-1">
                Scheduled Indian Languages Targeted
              </p>
            </div>
            <div className="rounded-2xl bg-cream/10 border border-ochre/30 p-4">
              <p className="font-serif text-2xl font-bold text-ochre">Direct</p>
              <p className="text-[11px] text-cream/80 mt-1">
                Verified Artisan Studio Profiles
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
