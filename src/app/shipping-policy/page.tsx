import React from "react";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Shipping Policy",
  description: "Pan-India shipping timelines, rates, and packaging care.",
};

export default function ShippingPolicyPage() {
  return (
    <div className="bg-cream min-h-[75vh] py-14">
      <article className="max-w-3xl mx-auto px-4 sm:px-6 space-y-6 text-sm text-espresso/85 leading-relaxed">
        <h1 className="font-serif text-4xl font-bold text-earthy">
          Shipping Policy
        </h1>

        <section className="space-y-2">
          <h2 className="font-serif text-2xl font-bold text-earthy">
            Dispatch &amp; Transit Timelines
          </h2>
          <p>
            Each piece is packed directly by the artisan studio using protective,
            earth-conscious cushioning. In-stock crafts are typically dispatched
            within 2–4 business days, with pan-India delivery in 4–8 business
            days depending on pin code.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-serif text-2xl font-bold text-earthy">
            Shipping Fees
          </h2>
          <p>
            Orders of ₹1,499 or more qualify for complimentary pan-India
            shipping. Orders below ₹1,499 carry a flat ₹99 shipping fee.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-serif text-2xl font-bold text-earthy">
            Order Tracking
          </h2>
          <p>
            Once an artisan packs and ships your order, courier and tracking
            details appear automatically on your Order Tracking page and in your
            HASTKALA notifications.
          </p>
        </section>
      </article>
    </div>
  );
}
