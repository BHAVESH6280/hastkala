"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Users,
  Sparkles,
  Package,
  FolderTree,
  ShoppingBag,
  BarChart3,
  MessageSquare,
  Bell,
  UserRound,
} from "lucide-react";

const ADMIN_LINKS = [
  { href: "/admin", label: "Overview", icon: LayoutDashboard },
  { href: "/admin/users", label: "Users & Roles", icon: Users },
  { href: "/admin/artisans", label: "Artisans", icon: Sparkles },
  { href: "/admin/products", label: "Products", icon: Package },
  { href: "/admin/categories", label: "Categories", icon: FolderTree },
  { href: "/admin/orders", label: "Orders", icon: ShoppingBag },
  { href: "/admin/reviews", label: "Reviews", icon: MessageSquare },
  { href: "/admin/analytics", label: "Analytics", icon: BarChart3 },
  { href: "/admin/notifications", label: "Notifications", icon: Bell },
  { href: "/admin/founder", label: "Founder", icon: UserRound },
];

export function AdminNav() {
  const pathname = usePathname();

  return (
    <div className="border-b border-border-warm bg-surface">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 space-y-3">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-terracotta">
            Marketplace Governance
          </p>
          <p className="font-serif text-2xl font-bold text-earthy">
            HASTKALA Admin Console
          </p>
        </div>

        <nav className="flex flex-wrap items-center gap-2">
          {ADMIN_LINKS.map((item) => {
            const Icon = item.icon;
            const active =
              item.href === "/admin"
                ? pathname === "/admin"
                : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                  active
                    ? "bg-terracotta text-white"
                    : "border border-border-warm bg-cream/60 text-earthy hover:border-terracotta"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {item.label}
              </Link>
            );
          })}
        </nav>
      </div>
    </div>
  );
}
