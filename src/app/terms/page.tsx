import React from "react";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Terms of Service",
  description: "Terms governing patron and artisan use of HASTKALA.",
};

export default function TermsPage() {
  return (
    <div className="bg-cream min-h-[75vh] py-14">
      <article className="max-w-3xl mx-auto px-4 sm:px-6 space-y-6 text-sm text-espresso/85 leading-relaxed">
        <h1 className="font-serif text-4xl font-bold text-earthy">
          Terms of Service
        </h1>
        <p className="text-xs text-clay">Effective Date: December 2026</p>

        <section className="space-y-2">
          <h2 className="font-serif text-2xl font-bold text-earthy">
            1. Marketplace Role
          </h2>
          <p>
            HASTKALA is a curated marketplace connecting customers with verified
            independent Indian artisans and craft collectives. All handmade
            products carry natural variations in grain, glaze, weave, and hue
            inherent to authentic craftsmanship.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-serif text-2xl font-bold text-earthy">
            2. Artisan Studio Standards
          </h2>
          <p>
            Artisan sellers must supply accurate descriptions, authentic craft
            provenance, truthful stock counts, and timely dispatch updates.
            Mass-produced or counterfeit listings are subject to removal.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-serif text-2xl font-bold text-earthy">
            3. Pricing, Inventory &amp; Payments
          </h2>
          <p>
            All prices are listed in Indian Rupees (INR). Product availability
            and pricing are validated server-side at the moment of order
            placement. Cash on Delivery is available where configured; online
            payments via Razorpay are accepted only when merchant credentials
            are active.
          </p>
        </section>
      </article>
    </div>
  );
}
