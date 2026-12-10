"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Search,
  ShoppingCart,
  Heart,
  User,
  Menu,
  X,
  Bell,
  ShieldCheck,
  Store,
  LogOut,
  MapPin,
  Package,
} from "lucide-react";
import { useLocale } from "@/lib/i18n/context";
import { useStorefront } from "@/components/providers/StorefrontProvider";
import { LanguageSelector } from "@/components/i18n/LanguageSelector";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/env";

const QUICK_CATEGORIES = [
  { label: "All Crafts", labelHi: "सभी शिल्प", href: "/products" },
  { label: "Pottery & Ceramics", labelHi: "मिट्टी के बर्तन", href: "/products?category=pottery-ceramics" },
  { label: "Textiles", labelHi: "वस्त्र एवं हथकरघा", href: "/products?category=textiles" },
  { label: "Home Decor", labelHi: "गृह सज्जा", href: "/products?category=home-decor" },
  { label: "Jewellery", labelHi: "आभूषण", href: "/products?category=jewellery" },
  { label: "Paintings", labelHi: "चित्रकला", href: "/products?category=paintings" },
  { label: "Woodcraft", labelHi: "काष्ठकला", href: "/products?category=woodcraft" },
  { label: "Top Rated", labelHi: "सर्वोच्च रेटेड", href: "/products?sort=rating" },
  { label: "Craft Deals", labelHi: "विशेष ऑफ़र", href: "/products?deals=true" },
  { label: "Artisans", labelHi: "कारीगर", href: "/artisans" },
  { label: "About", labelHi: "हमारे बारे में", href: "/about" },
];

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { locale, t } = useLocale();
  const {
    userId,
    userName,
    isAdmin,
    isApprovedArtisan,
    cartCount,
    wishlistIds,
    unreadCount,
    notifications,
    markNotificationRead,
    markAllNotificationsRead,
    refreshSessionData,
  } = useStorefront();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchCategory, setSearchCategory] = useState("");

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (searchCategory) params.set("category", searchCategory);
    if (searchQuery.trim()) params.set("q", searchQuery.trim());
    const qs = params.toString();
    router.push(qs ? `/products?${qs}` : "/products");
    setMobileOpen(false);
  };

  const handleSignOut = async () => {
    if (isSupabaseConfigured()) {
      const supabase = createClient();
      await supabase.auth.signOut();
    }
    await refreshSessionData();
    setMobileOpen(false);
    router.push("/");
    router.refresh();
  };

  return (
    <header className="sticky top-0 z-40 shadow-sm">
      {/* Top utility bar */}
      <div className="bg-espresso text-cream/90 text-[11px] py-1.5 px-4">
        <div className="max-w-[1400px] mx-auto flex items-center justify-between gap-2">
          <p className="truncate">
            <strong>HASTKALA</strong> — {t.brand.tagline} · Free Pan-India
            Shipping on ₹1,499+ · Cash on Delivery Available
          </p>
          <div className="flex items-center gap-4 shrink-0">
            <Link
              href="/artisan/onboarding"
              className="hidden sm:inline hover:text-ochre transition"
            >
              {t.nav.becomeArtisan}
            </Link>
            <Link
              href="/about"
              className={`hidden sm:inline transition ${
                pathname === "/about"
                  ? "text-ochre font-semibold"
                  : "hover:text-ochre"
              }`}
            >
              {t.nav.about}
            </Link>
            <Link
              href="/contact"
              className="hidden md:inline hover:text-ochre transition"
            >
              {t.nav.contact}
            </Link>
            <LanguageSelector variant="header" />
          </div>
        </div>
      </div>

      {/* Main Amazon/Flipkart-style marketplace header */}
      <div className="bg-earthy text-cream border-b border-cream/10">
        <div className="max-w-[1400px] mx-auto px-2.5 sm:px-6 py-2.5 flex items-center gap-1.5 sm:gap-5">
          <button
            type="button"
            className="lg:hidden p-1.5 rounded-lg text-cream hover:bg-cream/10 shrink-0"
            onClick={() => setMobileOpen((o) => !o)}
            aria-label={mobileOpen ? "Close menu" : "Open menu"}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>

          {/* Logo */}
          <Link href="/" className="flex items-center gap-1.5 sm:gap-2 shrink-0 group">
            <span className="flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-xl bg-terracotta text-white font-serif text-base sm:text-lg font-bold shadow-sm group-hover:bg-terracotta-dark transition">
              ह
            </span>
            <div className="leading-tight">
              <span className="font-serif text-lg sm:text-2xl font-bold tracking-wide text-cream block">
                HASTKALA
              </span>
              <span className="text-[10px] text-ochre hidden sm:block">
                artisan.in
              </span>
            </div>
          </Link>

          {/* Deliver-to indicator (Amazon style) */}
          <Link
            href={userId ? "/account" : "/shipping-policy"}
            className="hidden xl:flex items-center gap-1.5 rounded-lg px-2 py-1 hover:bg-cream/10 transition shrink-0"
          >
            <MapPin className="h-4 w-4 text-ochre shrink-0" />
            <div className="text-left leading-tight">
              <span className="block text-[10px] text-cream/70">
                Deliver across
              </span>
              <span className="block text-xs font-semibold text-cream">
                All India · COD
              </span>
            </div>
          </Link>

          {/* Prominent Category + Search Bar */}
          <form
            onSubmit={handleSearch}
            className="hidden md:flex flex-1 items-center rounded-xl overflow-hidden bg-surface text-espresso shadow-sm focus-within:ring-2 focus-within:ring-ochre"
          >
            <select
              value={searchCategory}
              onChange={(e) => setSearchCategory(e.target.value)}
              aria-label="Search category"
              className="bg-cream-dark/80 border-r border-border-warm px-3 py-2.5 text-xs font-medium text-earthy focus:outline-none max-w-36"
            >
              <option value="">All Crafts</option>
              <option value="pottery-ceramics">Pottery &amp; Ceramics</option>
              <option value="textiles">Textiles</option>
              <option value="home-decor">Home Decor</option>
              <option value="jewellery">Jewellery</option>
              <option value="paintings">Paintings</option>
              <option value="woodcraft">Woodcraft</option>
            </select>

            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search handcrafted pottery, Banarasi silk, Madhubani art, brass decor..."
              aria-label="Search HASTKALA handicrafts"
              className="flex-1 bg-surface px-4 py-2 text-sm text-espresso placeholder:text-clay/70 focus:outline-none"
            />

            <button
              type="submit"
              aria-label="Search"
              className="bg-terracotta hover:bg-terracotta-dark text-white px-5 py-2.5 transition flex items-center justify-center"
            >
              <Search className="h-4 w-4" />
            </button>
          </form>

          {/* Right Account / Seller / Admin / Orders / Wishlist / Cart */}
          <div className="ml-auto flex items-center gap-1 sm:gap-3 shrink-0">
            {isApprovedArtisan && (
              <Link
                href="/seller"
                className="hidden xl:inline-flex items-center gap-1.5 rounded-lg border border-cream/20 px-2.5 py-1.5 text-xs font-medium text-cream hover:bg-cream/10 transition"
              >
                <Store className="h-3.5 w-3.5 text-ochre" />
                {t.nav.sellerDashboard}
              </Link>
            )}

            {isAdmin && (
              <Link
                href="/admin"
                className="hidden xl:inline-flex items-center gap-1.5 rounded-lg bg-terracotta/90 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-terracotta transition"
              >
                <ShieldCheck className="h-3.5 w-3.5" />
                {t.nav.adminDashboard}
              </Link>
            )}

            {/* Account */}
            <Link
              href={userId ? "/account" : "/auth"}
              className="flex items-center gap-1 rounded-lg px-1 sm:px-2 py-1 hover:bg-cream/10 transition"
            >
              <span className="sm:hidden inline-flex items-center gap-1 rounded-full border border-cream/25 px-2 py-1 text-[10px] font-semibold text-cream whitespace-nowrap">
                <User className="h-3 w-3 text-ochre" />
                <span>{userId ? t.nav.account : t.nav.signIn}</span>
              </span>
              <div className="hidden sm:block text-left leading-tight">
                <span className="block text-[10px] text-cream/75">
                  {userId ? `Hello, ${userName || "Patron"}` : "Hello, Sign in"}
                </span>
                <span className="block text-xs font-bold text-cream">
                  {userId ? "Account & Lists" : "Sign In / Join"}
                </span>
              </div>
            </Link>

            {/* Orders */}
            <Link
              href={userId ? "/orders" : "/auth?redirectTo=/orders"}
              className="hidden sm:flex items-center gap-1.5 rounded-lg px-2 py-1 hover:bg-cream/10 transition"
            >
              <div className="text-left leading-tight">
                <span className="block text-[10px] text-cream/75">Returns</span>
                <span className="block text-xs font-bold text-cream">
                  &amp; Orders
                </span>
              </div>
            </Link>

            {/* Notifications */}
            {userId && (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setNotifOpen((prev) => !prev)}
                  className="relative p-2 rounded-lg text-cream hover:bg-cream/10 transition"
                  aria-label="Notifications"
                >
                  <Bell className="h-5 w-5" />
                  {unreadCount > 0 && (
                    <span className="absolute top-0.5 right-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-terracotta px-1 text-[10px] font-bold text-white">
                      {unreadCount > 9 ? "9+" : unreadCount}
                    </span>
                  )}
                </button>

                {notifOpen && (
                  <div className="absolute right-0 mt-2 w-80 rounded-2xl border border-border-warm bg-surface text-espresso shadow-xl p-3 z-50">
                    <div className="flex items-center justify-between pb-2 mb-2 border-b border-border-warm">
                      <span className="text-xs font-semibold uppercase tracking-wider text-earthy">
                        {t.notifications.title}
                      </span>
                      {unreadCount > 0 && (
                        <button
                          type="button"
                          onClick={() => markAllNotificationsRead()}
                          className="text-xs text-terracotta hover:underline"
                        >
                          {t.notifications.markAllRead}
                        </button>
                      )}
                    </div>
                    {notifications.length === 0 ? (
                      <p className="text-xs text-clay py-6 text-center">
                        {t.notifications.empty}
                      </p>
                    ) : (
                      <div className="max-h-72 overflow-y-auto space-y-2">
                        {notifications.slice(0, 8).map((n) => (
                          <div
                            key={n.id}
                            onClick={() => {
                              if (!n.is_read) markNotificationRead(n.id);
                              setNotifOpen(false);
                              if (n.link) router.push(n.link);
                            }}
                            className={`cursor-pointer rounded-xl p-2.5 text-xs transition ${
                              n.is_read
                                ? "bg-cream/40 text-clay hover:bg-cream-dark/50"
                                : "bg-terracotta-soft/60 text-espresso hover:bg-terracotta-soft"
                            }`}
                          >
                            <p className="font-semibold">{n.title}</p>
                            <p className="mt-0.5 line-clamp-2 opacity-90">
                              {n.message}
                            </p>
                          </div>
                        ))}
                      </div>
                    )}
                    <Link
                      href="/account#notifications"
                      onClick={() => setNotifOpen(false)}
                      className="mt-2 block text-center text-xs font-medium text-terracotta hover:underline pt-2 border-t border-border-warm"
                    >
                      View all in Account
                    </Link>
                  </div>
                )}
              </div>
            )}

            {/* Wishlist */}
            <Link
              href="/wishlist"
              className="relative p-1.5 sm:p-2 rounded-lg text-cream hover:bg-cream/10 transition"
              aria-label={t.nav.wishlist}
            >
              <Heart className="h-5 w-5" />
              {wishlistIds.length > 0 && (
                <span className="absolute top-0.5 right-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-ochre px-1 text-[10px] font-bold text-espresso">
                  {wishlistIds.length}
                </span>
              )}
            </Link>

            {/* Cart */}
            <Link
              href="/cart"
              className="relative flex items-center gap-1.5 rounded-lg px-1.5 sm:px-2.5 py-1.5 text-cream hover:bg-cream/10 transition"
              aria-label={t.nav.cart}
            >
              <div className="relative">
                <ShoppingCart className="h-5 w-5" />
                <span className="absolute -top-2 -right-2 flex h-4 min-w-4 items-center justify-center rounded-full bg-terracotta px-1 text-[10px] font-bold text-white">
                  {cartCount}
                </span>
              </div>
              <span className="hidden sm:inline text-xs font-bold ml-1">
                {t.nav.cart}
              </span>
            </Link>
          </div>
        </div>

        {/* Mobile Search Bar */}
        <div className="md:hidden px-3 pb-2.5">
          <form
            onSubmit={handleSearch}
            className="flex items-center rounded-xl overflow-hidden bg-surface text-espresso"
          >
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t.catalog.searchPlaceholder}
              className="flex-1 px-3.5 py-2 text-sm text-espresso focus:outline-none"
            />
            <button
              type="submit"
              aria-label="Search"
              className="bg-terracotta px-4 py-2.5 text-white"
            >
              <Search className="h-4 w-4" />
            </button>
          </form>
        </div>
      </div>

      {/* Category & Quick-Shop Sub-bar (Flipkart / Amazon style) */}
      <nav
        aria-label="Quick category navigation"
        className="bg-surface border-b border-border-warm"
      >
        <div className="max-w-[1400px] mx-auto px-3 sm:px-6 flex items-center gap-1 overflow-x-auto no-scrollbar py-1.5 text-xs font-medium">
          {QUICK_CATEGORIES.map((item) => {
            const active =
              pathname === item.href ||
              (item.href === "/products" && pathname === "/products");
            const displayLabel =
              item.href === "/products"
                ? t.nav.shop
                : item.href === "/artisans"
                ? t.nav.artisans
                : item.href === "/about"
                ? t.nav.about
                : item.href === "/products?sort=rating"
                ? t.catalog.sortRating
                : locale === "hi"
                ? item.labelHi
                : item.label;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`whitespace-nowrap rounded-full px-3 py-1 transition ${
                  active
                    ? "bg-terracotta-soft text-terracotta-dark font-semibold"
                    : "text-earthy/85 hover:bg-cream-dark hover:text-terracotta"
                }`}
              >
                {displayLabel}
              </Link>
            );
          })}
          <Link
            href="/categories"
            className="whitespace-nowrap rounded-full px-3 py-1 text-terracotta font-semibold hover:bg-terracotta-soft/50 transition ml-auto"
          >
            {t.nav.categories} →
          </Link>
        </div>
      </nav>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="lg:hidden border-b border-border-warm bg-surface px-4 py-4 space-y-2 text-sm font-medium">
          <Link
            href="/products"
            onClick={() => setMobileOpen(false)}
            className="block rounded-lg px-3 py-2 text-earthy hover:bg-cream-dark"
          >
            {t.nav.shop}
          </Link>
          <Link
            href="/categories"
            onClick={() => setMobileOpen(false)}
            className="block rounded-lg px-3 py-2 text-earthy hover:bg-cream-dark"
          >
            {t.nav.categories}
          </Link>
          <Link
            href="/artisans"
            onClick={() => setMobileOpen(false)}
            className="block rounded-lg px-3 py-2 text-earthy hover:bg-cream-dark"
          >
            {t.nav.artisans}
          </Link>
          <Link
            href="/about"
            onClick={() => setMobileOpen(false)}
            className="block rounded-lg px-3 py-2 text-earthy hover:bg-cream-dark"
          >
            {t.nav.about}
          </Link>
          <Link
            href="/contact"
            onClick={() => setMobileOpen(false)}
            className="block rounded-lg px-3 py-2 text-earthy hover:bg-cream-dark"
          >
            {t.nav.contact}
          </Link>
          <Link
            href="/artisan/onboarding"
            onClick={() => setMobileOpen(false)}
            className="block rounded-lg px-3 py-2 text-terracotta hover:bg-terracotta-soft/50"
          >
            {t.nav.becomeArtisan}
          </Link>
          {!userId && (
            <div className="pt-2 mt-2 border-t border-border-warm grid grid-cols-2 gap-2">
              <Link
                href="/auth"
                onClick={() => setMobileOpen(false)}
                className="inline-flex items-center justify-center rounded-xl border border-earthy/25 bg-cream px-3 py-2 text-xs font-semibold text-earthy hover:bg-cream-dark"
              >
                {t.nav.signIn}
              </Link>
              <Link
                href="/auth?mode=register"
                onClick={() => setMobileOpen(false)}
                className="inline-flex items-center justify-center rounded-xl bg-terracotta px-3 py-2 text-xs font-semibold text-white hover:bg-terracotta-dark"
              >
                Create Account
              </Link>
            </div>
          )}
          {userId && (
            <>
              <Link
                href="/orders"
                onClick={() => setMobileOpen(false)}
                className="flex items-center gap-2 rounded-lg px-3 py-2 text-earthy hover:bg-cream-dark"
              >
                <Package className="h-4 w-4" />
                {t.nav.orders}
              </Link>
              {isApprovedArtisan && (
                <Link
                  href="/seller"
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center gap-2 rounded-lg px-3 py-2 text-earthy hover:bg-cream-dark"
                >
                  <Store className="h-4 w-4" />
                  {t.nav.sellerDashboard}
                </Link>
              )}
              {isAdmin && (
                <Link
                  href="/admin"
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center gap-2 rounded-lg px-3 py-2 text-terracotta-dark hover:bg-terracotta-soft/50"
                >
                  <ShieldCheck className="h-4 w-4" />
                  {t.nav.adminDashboard}
                </Link>
              )}
              <button
                type="button"
                onClick={handleSignOut}
                className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-rose-700 hover:bg-rose-50"
              >
                <LogOut className="h-4 w-4" />
                {t.nav.signOut}
              </button>
            </>
          )}
        </div>
      )}
    </header>
  );
}
