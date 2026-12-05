import React from "react";
import type { Metadata } from "next";
import { requireAuthenticatedUser } from "@/lib/auth/session";
import { OnboardingClient } from "@/components/seller/OnboardingClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Artisan Onboarding",
  description:
    "Apply to become a verified artisan studio on HASTKALA and share your craft story.",
};

export default async function ArtisanOnboardingPage() {
  const ctx = await requireAuthenticatedUser("/artisan/onboarding");

  return (
    <div className="bg-indian-pattern min-h-[75vh]">
      <OnboardingClient
        userId={ctx.user!.id}
        existingApplication={ctx.artisanProfile}
      />
    </div>
  );
}
