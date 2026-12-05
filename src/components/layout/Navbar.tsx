"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Search,
  ShoppingBag,
  Heart,
  User,
  Menu,
  X,
  Bell,
  ShieldCheck,
  Store,
  Globe,
  LogOut,
} from "lucide-react";
import { useLocale } from "@/lib/i18n/context";
import { useStorefront } from "@/components/providers/StorefrontProvider";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/env";

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { locale, setLocale, t } = useLocale();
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

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    router.push(q ? `/products?q=${encodeURIComponent(q)}` : "/products");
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

  const navLinks = [
    { href: "/products", label: t.nav.shop },
    { href: "/categories", label: t.nav.categories },
    { href: "/artisans", label: t.nav.artisans },
    { href: "/about", label: t.nav.about },
    { href: "/contact", label: t.nav.contact },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-border-warm bg-cream/95 backdrop-blur-md">
      {/* Subtle heritage announcement strip */}
      <div className="bg-earthy text-cream text-xs py-1.5 px-4">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-2">
          <p className="truncate">
            {t.brand.tagline} — Complimentary shipping across India on orders ₹1,499+
          </p>
          <div className="flex items-center gap-3 shrink-0">
            <Link
              href="/artisan/onboarding"
              className="hidden sm:inline underline decoration-ochre/60 underline-offset-2 hover:text-ochre transition"
            >
              {t.nav.becomeArtisan}
            </Link>
            <button
              type="button"
              onClick={() => setLocale(locale === "en" ? "hi" : "en")}
              className="inline-flex items-center gap-1 rounded-full border border-cream/25 px-2.5 py-0.5 text-[11px] font-medium hover:bg-cream/10 transition"
              aria-label="Switch language between English and Hindi"
            >
              <Globe className="h-3 w-3" />
              {locale === "en" ? "हिन्दी" : "English"}
            </button>
          </div>
        </div>
      </div>

      {/* Main header */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            className="lg:hidden p-2 -ml-2 rounded-lg text-earthy hover:bg-cream-dark"
            onClick={() => setMobileOpen((o) => !o)}
            aria-label={mobileOpen ? "Close menu" : "Open menu"}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>

          <Link href="/" className="flex items-center gap-2.5 group">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-terracotta text-white font-serif text-lg font-bold shadow-sm group-hover:bg-terracotta-dark transition">
              ह
            </span>
            <div>
              <span className="font-serif text-xl sm:text-2xl font-bold tracking-wide text-earthy block leading-none">
                HASTKALA
              </span>
              <span className="text-[10px] uppercase tracking-[0.2em] text-clay hidden sm:block">
                Handcrafted India
              </span>
            </div>
          </Link>
        </div>

        {/* Desktop navigation */}
        <nav
          aria-label="Primary navigation"
          className="hidden lg:flex items-center gap-6 text-sm font-medium"
        >
          {navLinks.map((link) => {
            const active =
              pathname === link.href ||
              (link.href !== "/" && pathname.startsWith(`${link.href}/`));
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`transition py-1 border-b-2 ${
                  active
                    ? "border-terracotta text-terracotta"
                    : "border-transparent text-earthy/85 hover:text-terracotta"
                }`}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        {/* Search + Actions */}
        <div className="flex items-center gap-2 sm:gap-3">
          <form
            onSubmit={handleSearch}
            className="hidden md:flex items-center relative"
          >
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t.catalog.searchPlaceholder}
              aria-label="Search handicrafts"
              className="w-48 xl:w-60 rounded-full border border-border-warm bg-surface pl-9 pr-3 py-1.5 text-xs text-espresso placeholder:text-clay/70 focus:border-terracotta focus:outline-none"
            />
            <Search className="h-3.5 w-3.5 text-clay absolute left-3 pointer-events-none" />
          </form>

          {isApprovedArtisan && (
            <Link
              href="/seller"
              className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-border-warm bg-surface px-3 py-1.5 text-xs font-medium text-earthy hover:border-terracotta hover:text-terracotta transition"
            >
              <Store className="h-3.5 w-3.5" />
              <span className="hidden xl:inline">{t.nav.sellerDashboard}</span>
            </Link>
          )}

          {isAdmin && (
            <Link
              href="/admin"
              className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-terracotta/30 bg-terracotta-soft px-3 py-1.5 text-xs font-medium text-terracotta-dark hover:bg-terracotta hover:text-white transition"
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              <span className="hidden xl:inline">{t.nav.adminDashboard}</span>
            </Link>
          )}

          {/* Notifications */}
          {userId && (
            <div className="relative">
              <button
                type="button"
                onClick={() => setNotifOpen((prev) => !prev)}
                className="relative p-2 rounded-full text-earthy hover:bg-cream-dark transition"
                aria-label="Notifications"
              >
                <Bell className="h-5 w-5" />
                {unreadCount > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-terracotta px-1 text-[10px] font-bold text-white">
                    {unreadCount > 9 ? "9+" : unreadCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 rounded-2xl border border-border-warm bg-surface shadow-xl p-3 z-50">
                  <div className="flex items-center justify-between pb-2 mb-2 border-b border-border-warm">
                    <span className="text-xs font-semibold uppercase tracking-wider text-earthy">
                      Notifications
                    </span>
                    {unreadCount > 0 && (
                      <button
                        type="button"
                        onClick={() => markAllNotificationsRead()}
                        className="text-xs text-terracotta hover:underline"
                      >
                        Mark all read
                      </button>
                    )}
                  </div>
                  {notifications.length === 0 ? (
                    <p className="text-xs text-clay py-6 text-center">
                      No notifications yet.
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
            className="relative p-2 rounded-full text-earthy hover:bg-cream-dark transition"
            aria-label={t.nav.wishlist}
          >
            <Heart className="h-5 w-5" />
            {wishlistIds.length > 0 && (
              <span className="absolute -top-0.5 -right-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-ochre px-1 text-[10px] font-bold text-white">
                {wishlistIds.length}
              </span>
            )}
          </Link>

          {/* Cart */}
          <Link
            href="/cart"
            className="relative p-2 rounded-full text-earthy hover:bg-cream-dark transition"
            aria-label={t.nav.cart}
          >
            <ShoppingBag className="h-5 w-5" />
            {cartCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-terracotta px-1 text-[10px] font-bold text-white">
                {cartCount}
              </span>
            )}
          </Link>

          {/* Account / Sign In */}
          {userId ? (
            <Link
              href="/account"
              className="inline-flex items-center gap-1.5 rounded-full bg-earthy px-3.5 py-1.5 text-xs font-medium text-cream hover:bg-espresso transition"
            >
              <User className="h-3.5 w-3.5" />
              <span className="hidden sm:inline max-w-24 truncate">
                {userName || t.nav.account}
              </span>
            </Link>
          ) : (
            <Link
              href="/auth"
              className="inline-flex items-center gap-1.5 rounded-full bg-terracotta px-4 py-1.5 text-xs font-medium text-white hover:bg-terracotta-dark transition"
            >
              {t.nav.signIn}
            </Link>
          )}
        </div>
      </div>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="lg:hidden border-t border-border-warm bg-surface px-4 py-4 space-y-4">
          <form onSubmit={handleSearch} className="relative">
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t.catalog.searchPlaceholder}
              className="w-full rounded-full border border-border-warm bg-cream pl-9 pr-4 py-2 text-sm text-espresso"
            />
            <Search className="h-4 w-4 text-clay absolute left-3 top-2.5" />
          </form>

          <nav className="flex flex-col gap-2 text-sm font-medium">
            {navLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setMobileOpen(false)}
                className="rounded-lg px-3 py-2 text-earthy hover:bg-cream-dark"
              >
                {link.label}
              </Link>
            ))}
            <Link
              href="/artisan/onboarding"
              onClick={() => setMobileOpen(false)}
              className="rounded-lg px-3 py-2 text-terracotta hover:bg-terracotta-soft/50"
            >
              {t.nav.becomeArtisan}
            </Link>
            {userId && (
              <>
                <Link
                  href="/orders"
                  onClick={() => setMobileOpen(false)}
                  className="rounded-lg px-3 py-2 text-earthy hover:bg-cream-dark"
                >
                  {t.nav.orders}
                </Link>
                {isApprovedArtisan && (
                  <Link
                    href="/seller"
                    onClick={() => setMobileOpen(false)}
                    className="rounded-lg px-3 py-2 text-earthy hover:bg-cream-dark"
                  >
                    {t.nav.sellerDashboard}
                  </Link>
                )}
                {isAdmin && (
                  <Link
                    href="/admin"
                    onClick={() => setMobileOpen(false)}
                    className="rounded-lg px-3 py-2 text-terracotta-dark hover:bg-terracotta-soft/50"
                  >
                    {t.nav.adminDashboard}
                  </Link>
                )}
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="flex items-center gap-2 rounded-lg px-3 py-2 text-left text-rose-700 hover:bg-rose-50"
                >
                  <LogOut className="h-4 w-4" />
                  {t.nav.signOut}
                </button>
              </>
            )}
          </nav>
        </div>
      )}
    </header>
  );
}
