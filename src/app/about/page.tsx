import React from "react";
import type { Metadata } from "next";
import { HeritageDivider } from "@/components/ui/IndianPattern";
import { AboutHero } from "@/components/about/AboutHero";
import { AboutStoryAndMission } from "@/components/about/AboutStoryAndMission";
import { ArtisanChallengesAndSolutions } from "@/components/about/ArtisanChallengesAndSolutions";
import { FounderSection } from "@/components/about/FounderSection";
import { MarketplaceAndAiInnovation } from "@/components/about/MarketplaceAndAiInnovation";
import { getFounderProfile } from "@/lib/founder";

export const revalidate = 60;

export const metadata: Metadata = {
  title: "About HASTKALA — Mission, Heritage & Founder",
  description:
    "HASTKALA — Every Craft Has a Story. Learn how Bhavesh Yadav founded this India-focused digital handicrafts marketplace to empower traditional artisans through technology, multilingual accessibility, and voice AI.",
  keywords: [
    "About HASTKALA",
    "HASTKALA Founder",
    "Bhavesh Yadav HASTKALA",
    "Indian handicrafts marketplace",
    "digital artisan empowerment India",
    "multilingual craft platform",
  ],
  openGraph: {
    title: "About HASTKALA — Every Craft Has a Story.",
    description:
      "Connecting traditional Indian artisans with customers through modern web engineering, cultural preservation, and Indian-language voice AI.",
    type: "website",
    images: ["/images/artisan-workshop.jpg"],
  },
};

export default async function AboutPage() {
  const founder = await getFounderProfile();

  return (
    <div className="bg-cream min-h-[75vh]">
      <AboutHero />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6">
        <HeritageDivider className="my-0" />
      </div>

      <AboutStoryAndMission />

      <ArtisanChallengesAndSolutions />

      <FounderSection founder={founder} />

      <MarketplaceAndAiInnovation />
    </div>
  );
}
