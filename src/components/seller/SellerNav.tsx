"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutDashboard, Package, ShoppingBag, UserPen, Plus } from "lucide-react";

const LINKS = [
  { href: "/seller", label: "Overview", icon: LayoutDashboard },
  { href: "/seller/products", label: "Products", icon: Package },
  { href: "/seller/orders", label: "Orders", icon: ShoppingBag },
  { href: "/seller/profile", label: "Studio Profile", icon: UserPen },
];

export function SellerNav({ studioName }: { studioName: string }) {
  const pathname = usePathname();

  return (
    <div className="border-b border-border-warm bg-surface">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-terracotta">
            Seller Studio
          </p>
          <p className="font-serif text-2xl font-bold text-earthy">
            {studioName}
          </p>
        </div>

        <nav className="flex flex-wrap items-center gap-2">
          {LINKS.map((item) => {
            const Icon = item.icon;
            const active =
              item.href === "/seller"
                ? pathname === "/seller"
                : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold transition ${
                  active
                    ? "bg-earthy text-cream"
                    : "border border-border-warm bg-cream/60 text-earthy hover:border-terracotta"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {item.label}
              </Link>
            );
          })}
          <Link
            href="/seller/products/new"
            className="inline-flex items-center gap-1.5 rounded-full bg-terracotta px-4 py-2 text-xs font-semibold text-white hover:bg-terracotta-dark transition"
          >
            <Plus className="h-3.5 w-3.5" />
            Add Product
          </Link>
        </nav>
      </div>
    </div>
  );
}
