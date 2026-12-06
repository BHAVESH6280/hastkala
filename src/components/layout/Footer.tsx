"use client";

import React from "react";
import Link from "next/link";
import { useLocale } from "@/lib/i18n/context";
import { BlockPrintBorder } from "@/components/ui/IndianPattern";

export function Footer() {
  const { t } = useLocale();

  return (
    <footer className="mt-auto bg-earthy text-cream/90">
      <BlockPrintBorder />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
          <div>
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-terracotta text-white font-serif text-lg font-bold">
                ह
              </span>
              <div>
                <p className="font-serif text-2xl font-bold tracking-wide text-cream">
                  HASTKALA
                </p>
                <p className="text-xs text-ochre">{t.brand.tagline}</p>
              </div>
            </div>
            <p className="mt-4 text-sm text-cream/75 leading-relaxed">
              {t.footer.craftPromise}
            </p>
          </div>

          <div>
            <h3 className="font-serif text-lg font-semibold text-cream mb-3">
              {t.footer.marketplace}
            </h3>
            <ul className="space-y-2 text-sm text-cream/75">
              <li>
                <Link href="/products" className="hover:text-ochre transition">
                  {t.nav.shop}
                </Link>
              </li>
              <li>
                <Link href="/categories" className="hover:text-ochre transition">
                  {t.nav.categories}
                </Link>
              </li>
              <li>
                <Link href="/artisans" className="hover:text-ochre transition">
                  {t.nav.artisans}
                </Link>
              </li>
              <li>
                <Link href="/wishlist" className="hover:text-ochre transition">
                  {t.nav.wishlist}
                </Link>
              </li>
              <li>
                <Link href="/cart" className="hover:text-ochre transition">
                  {t.nav.cart}
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="font-serif text-lg font-semibold text-cream mb-3">
              {t.footer.artisanCommunity}
            </h3>
            <ul className="space-y-2 text-sm text-cream/75">
              <li>
                <Link
                  href="/artisan/onboarding"
                  className="hover:text-ochre transition"
                >
                  {t.nav.becomeArtisan}
                </Link>
              </li>
              <li>
                <Link href="/seller" className="hover:text-ochre transition">
                  {t.nav.sellerDashboard}
                </Link>
              </li>
              <li>
                <Link href="/about" className="hover:text-ochre transition">
                  {t.nav.about}
                </Link>
              </li>
              <li>
                <Link
                  href="/about#founder"
                  className="hover:text-ochre transition"
                >
                  Founder — Bhavesh Yadav
                </Link>
              </li>
              <li>
                <Link href="/contact" className="hover:text-ochre transition">
                  {t.nav.contact}
                </Link>
              </li>
              <li>
                <Link href="/orders" className="hover:text-ochre transition">
                  {t.nav.orders}
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="font-serif text-lg font-semibold text-cream mb-3">
              {t.footer.policies}
            </h3>
            <ul className="space-y-2 text-sm text-cream/75">
              <li>
                <Link
                  href="/shipping-policy"
                  className="hover:text-ochre transition"
                >
                  Shipping Policy
                </Link>
              </li>
              <li>
                <Link
                  href="/returns-policy"
                  className="hover:text-ochre transition"
                >
                  Returns &amp; Craft Guarantee
                </Link>
              </li>
              <li>
                <Link
                  href="/privacy-policy"
                  className="hover:text-ochre transition"
                >
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link href="/terms" className="hover:text-ochre transition">
                  Terms of Service
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 pt-6 border-t border-cream/15 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-cream/65">
          <p>© {new Date().getFullYear()} {t.footer.copyright}</p>
          <p>Handcrafted across Rajasthan, Bihar, Gujarat, Kashmir, Assam &amp; Karnataka</p>
        </div>
      </div>
    </footer>
  );
}
