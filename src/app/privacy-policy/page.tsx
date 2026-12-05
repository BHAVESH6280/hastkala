import React from "react";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "How HASTKALA collects, uses, and protects your personal data.",
};

export default function PrivacyPolicyPage() {
  return (
    <div className="bg-cream min-h-[75vh] py-14">
      <article className="max-w-3xl mx-auto px-4 sm:px-6 space-y-6 text-sm text-espresso/85 leading-relaxed">
        <h1 className="font-serif text-4xl font-bold text-earthy">
          Privacy Policy
        </h1>
        <p className="text-xs text-clay">Effective Date: December 2026</p>

        <section className="space-y-2">
          <h2 className="font-serif text-2xl font-bold text-earthy">
            1. Information We Collect
          </h2>
          <p>
            HASTKALA collects account details (name, email, phone number),
            saved delivery addresses, order records, and artisan studio
            onboarding details strictly to operate the marketplace, fulfill
            handicraft orders, and notify patrons and artisans about order
            status.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-serif text-2xl font-bold text-earthy">
            2. Authentication &amp; Data Security
          </h2>
          <p>
            User authentication, session cookies, and database access are
            enforced through Supabase Auth and PostgreSQL Row Level Security
            (RLS). Payment card or UPI details are never stored by HASTKALA;
            online payments (when activated) are processed directly through
            Razorpay with cryptographic signature verification.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-serif text-2xl font-bold text-earthy">
            3. Sharing with Artisan Studios
          </h2>
          <p>
            When you place an order, only the recipient name, delivery address,
            and contact phone required to pack and ship your handcrafted item
            are visible to the fulfilling artisan studio.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-serif text-2xl font-bold text-earthy">
            4. Your Rights
          </h2>
          <p>
            You may update your profile and saved addresses anytime from your
            Account page or contact support@hastkala.in for account data
            inquiries.
          </p>
        </section>
      </article>
    </div>
  );
}
