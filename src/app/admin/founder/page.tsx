import React from "react";
import type { Metadata } from "next";
import { requireAdminUser } from "@/lib/auth/session";
import { getFounderProfile } from "@/lib/founder";
import { AdminNav } from "@/components/admin/AdminNav";
import { AdminFounderClient } from "@/components/admin/AdminFounderClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Founder Profile & Photo | Admin",
};

export default async function AdminFounderPage() {
  const { user } = await requireAdminUser();
  const founder = await getFounderProfile();

  return (
    <div className="bg-cream min-h-[80vh]">
      <AdminNav />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
        <div>
          <h1 className="font-serif text-3xl font-bold text-earthy">
            Founder Profile &amp; Portrait
          </h1>
          <p className="mt-1 text-sm text-clay">
            Upload or replace the founder photograph and edit the Founder
            section shown on the About HASTKALA page.
          </p>
        </div>

        <AdminFounderClient initialFounder={founder} adminUserId={user.id} />
      </div>
    </div>
  );
}
