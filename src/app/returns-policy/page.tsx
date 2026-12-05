import React from "react";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Returns & Craft Guarantee",
  description: "HASTKALA return eligibility, transit damage protection, and refunds.",
};

export default function ReturnsPolicyPage() {
  return (
    <div className="bg-cream min-h-[75vh] py-14">
      <article className="max-w-3xl mx-auto px-4 sm:px-6 space-y-6 text-sm text-espresso/85 leading-relaxed">
        <h1 className="font-serif text-4xl font-bold text-earthy">
          Returns &amp; Craft Guarantee
        </h1>

        <section className="space-y-2">
          <h2 className="font-serif text-2xl font-bold text-earthy">
            Transit Damage Protection
          </h2>
          <p>
            If your pottery, woodcraft, or home decor piece arrives damaged in
            transit, please contact us within 48 hours of delivery with photos
            of the outer packaging and item. We arrange a replacement from the
            artisan studio or a full refund.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-serif text-2xl font-bold text-earthy">
            7-Day Return Window
          </h2>
          <p>
            Unused, unwashed items in original packaging may be returned within
            7 days of delivery. Because handmade crafts are created in small
            batches, subtle organic variations in glaze, handloom weave, or
            carving are celebrated hallmarks of authenticity rather than defects.
          </p>
        </section>
      </article>
    </div>
  );
}
