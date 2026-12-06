import React from "react";
import Image from "next/image";
import { Code2, Cpu, Lightbulb, Quote, Sparkles, UserRound } from "lucide-react";
import type { FounderProfile } from "@/types/database";
import { DEFAULT_FOUNDER_PROFILE } from "@/lib/founder-defaults";

export interface FounderSectionProps {
  /**
   * Dynamic founder profile loaded from Supabase (`founder_profiles` table),
   * falling back to verified defaults when omitted.
   */
  founder?: FounderProfile;
  /**
   * Optional explicit override for portrait path/URL.
   */
  portraitSrc?: string | null;
}

function getInitials(name: string): string {
  const parts = name.split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "BY";
  return parts
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("");
}

function renderTagIcon(tag: string) {
  const normalized = tag.toLowerCase();
  if (normalized.includes("robot") || normalized.includes("tech")) {
    return <Cpu className="h-3 w-3 text-ochre" aria-hidden="true" />;
  }
  if (normalized.includes("cod") || normalized.includes("dev") || normalized.includes("soft")) {
    return <Code2 className="h-3 w-3 text-ochre" aria-hidden="true" />;
  }
  return <Sparkles className="h-3 w-3 text-ochre" aria-hidden="true" />;
}

export function FounderSection({
  founder = DEFAULT_FOUNDER_PROFILE,
  portraitSrc,
}: FounderSectionProps) {
  const activePortrait =
    portraitSrc !== undefined ? portraitSrc : founder.portrait_url;
  const initials = getInitials(founder.name);

  return (
    <section
      id="founder"
      aria-labelledby="founder-heading"
      className="py-14 sm:py-16 scroll-mt-24 bg-gradient-to-b from-cream via-maroon-soft/45 to-cream border-y border-border-warm"
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        <div className="text-center max-w-2xl mx-auto space-y-2.5">
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-maroon">
            Founder &amp; Creator
          </p>
          <h2
            id="founder-heading"
            className="font-serif text-3xl sm:text-4xl lg:text-5xl font-bold text-earthy"
          >
            Meet the Mind Behind HASTKALA
          </h2>
          <p className="text-sm sm:text-base text-clay">
            A student-led technology initiative rooted in purpose, craftsmanship,
            and thoughtful engineering.
          </p>
        </div>

        <div className="rounded-3xl border border-maroon/20 bg-surface shadow-xl overflow-hidden">
          <div className="grid grid-cols-1 lg:grid-cols-12">
            {/* Portrait Column — Admin-Editable Image or Placeholder */}
            <div className="lg:col-span-5 bg-gradient-to-br from-maroon-dark via-maroon to-earthy p-8 sm:p-10 flex flex-col items-center justify-center text-center text-cream relative">
              <div
                aria-hidden="true"
                className="absolute inset-0 opacity-15 pointer-events-none"
                style={{
                  backgroundImage:
                    "radial-gradient(circle at 2px 2px, rgba(198,146,58,0.45) 1px, transparent 0)",
                  backgroundSize: "20px 20px",
                }}
              />

              {/* Jharokha-inspired arched portrait frame */}
              <div className="relative z-10 w-52 sm:w-60 aspect-[4/5] rounded-t-full rounded-b-3xl border-2 border-ochre/65 bg-maroon-dark/70 p-2.5 shadow-2xl">
                {activePortrait ? (
                  <div className="relative h-full w-full overflow-hidden rounded-t-full rounded-b-2xl">
                    <Image
                      src={activePortrait}
                      alt={`${founder.name} — ${founder.role_title}`}
                      fill
                      sizes="240px"
                      className="object-cover"
                    />
                  </div>
                ) : (
                  <div
                    role="img"
                    aria-label={`Founder portrait placeholder for ${founder.name}`}
                    className="h-full w-full rounded-t-full rounded-b-2xl border border-ochre/30 bg-gradient-to-b from-maroon/90 to-espresso/95 flex flex-col items-center justify-center px-4 space-y-3"
                  >
                    <div className="flex h-20 w-20 items-center justify-center rounded-full border border-ochre/50 bg-ochre/15 text-ochre shadow-inner">
                      <UserRound className="h-9 w-9" aria-hidden="true" />
                    </div>
                    <div className="space-y-1">
                      <span className="inline-block font-serif text-3xl font-bold tracking-widest text-cream">
                        {initials}
                      </span>
                      <p className="text-[11px] uppercase tracking-[0.18em] text-ochre/90">
                        Founder Portrait Slot
                      </p>
                      <p className="text-[11px] text-cream/65 leading-snug">
                        Editable from Admin Console → Founder
                      </p>
                    </div>
                  </div>
                )}
              </div>

              <div className="relative z-10 mt-6 space-y-1.5">
                <h3 className="font-serif text-3xl font-bold text-cream">
                  {founder.name}
                </h3>
                <p className="text-xs sm:text-sm font-medium text-ochre tracking-wide">
                  {founder.role_title}
                </p>
                {founder.focus_tags.length > 0 && (
                  <div className="pt-2 flex flex-wrap items-center justify-center gap-2 text-[11px] text-cream/85">
                    {founder.focus_tags.map((tag) => (
                      <span
                        key={tag}
                        className="inline-flex items-center gap-1 rounded-full border border-cream/20 bg-cream/10 px-2.5 py-1"
                      >
                        {renderTagIcon(tag)}
                        {tag}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Founder Story, Inspiration, Vision & Personal Message */}
            <div className="lg:col-span-7 p-7 sm:p-10 space-y-6 flex flex-col justify-between">
              <div className="space-y-5">
                <div className="space-y-2">
                  <p className="text-xs font-semibold uppercase tracking-[0.2em] text-terracotta">
                    {founder.subtitle}
                  </p>
                  <h3 className="font-serif text-2xl sm:text-3xl font-bold text-earthy">
                    {founder.headline}
                  </h3>
                  <p className="text-sm sm:text-base text-clay leading-relaxed">
                    {founder.bio}
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="rounded-2xl border border-border-warm bg-cream/70 p-4 space-y-1.5">
                    <div className="flex items-center gap-2 text-maroon font-semibold text-xs uppercase tracking-wider">
                      <Lightbulb className="h-4 w-4 text-ochre" aria-hidden="true" />
                      <span>Inspiration</span>
                    </div>
                    <p className="text-xs sm:text-sm text-clay leading-relaxed">
                      {founder.inspiration}
                    </p>
                  </div>

                  <div className="rounded-2xl border border-border-warm bg-cream/70 p-4 space-y-1.5">
                    <div className="flex items-center gap-2 text-maroon font-semibold text-xs uppercase tracking-wider">
                      <Sparkles className="h-4 w-4 text-terracotta" aria-hidden="true" />
                      <span>Vision for HASTKALA</span>
                    </div>
                    <p className="text-xs sm:text-sm text-clay leading-relaxed">
                      {founder.vision}
                    </p>
                  </div>
                </div>
              </div>

              {/* Personal Message Quote */}
              <blockquote className="rounded-2xl border-l-4 border-maroon bg-maroon-soft/60 p-5 sm:p-6 space-y-3">
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-maroon">
                  <Quote className="h-4 w-4 text-ochre" aria-hidden="true" />
                  <span>Founder&apos;s Personal Message</span>
                </div>
                <p className="font-serif text-lg sm:text-xl italic text-earthy leading-relaxed">
                  &ldquo;{founder.personal_message}&rdquo;
                </p>
                <footer className="text-xs font-semibold text-terracotta-dark">
                  — {founder.name}, {founder.role_title}
                </footer>
              </blockquote>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
