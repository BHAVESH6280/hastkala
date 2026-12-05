import React from "react";
import type { Metadata } from "next";
import { requireApprovedArtisan } from "@/lib/auth/session";
import { SellerNav } from "@/components/seller/SellerNav";
import { SellerProfileClient } from "@/components/seller/SellerProfileClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Studio Profile | Seller Studio",
};

export default async function SellerProfilePage() {
  const ctx = await requireApprovedArtisan();

  return (
    <div className="bg-cream min-h-[80vh]">
      <SellerNav studioName={ctx.artisanProfile.studio_name} />
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <h1 className="font-serif text-3xl font-bold text-earthy mb-6">
          Artisan Studio &amp; Storytelling
        </h1>
        <SellerProfileClient artisan={ctx.artisanProfile} />
      </div>
    </div>
  );
}
