"use client";

import React from "react";
import Link from "next/link";
import Image from "next/image";
import { Minus, Plus, ShoppingBag, Trash2, ArrowRight } from "lucide-react";
import { useStorefront } from "@/components/providers/StorefrontProvider";
import { useLocale } from "@/lib/i18n/context";
import { formatINR } from "@/lib/i18n/dictionaries";
import { EmptyState } from "@/components/ui/EmptyState";

export default function CartPage() {
  const { cart, cartSubtotal, updateCartQty, removeFromCart, userId } =
    useStorefront();
  const { t } = useLocale();

  const shippingFee = cartSubtotal >= 1499 || cartSubtotal === 0 ? 0 : 99;
  const total = cartSubtotal + shippingFee;

  return (
    <div className="bg-cream min-h-[75vh] py-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <h1 className="font-serif text-4xl font-bold text-earthy mb-8">
          {t.cart.title}
        </h1>

        {cart.length === 0 ? (
          <EmptyState
            icon={<ShoppingBag className="h-6 w-6" />}
            title={t.cart.emptyTitle}
            description={t.cart.emptyDesc}
            actionLabel={t.cart.browseCrafts}
            actionHref="/products"
          />
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            <div className="lg:col-span-8 space-y-4">
              {cart.map((item) => (
                <div
                  key={item.productId}
                  className="flex flex-col sm:flex-row items-start sm:items-center gap-4 rounded-2xl border border-border-warm bg-surface p-4"
                >
                  <Link
                    href={`/products/${item.slug}`}
                    className="relative h-24 w-24 rounded-xl overflow-hidden bg-cream-dark shrink-0"
                  >
                    <Image
                      src={item.image || "/images/hero-crafts.jpg"}
                      alt={item.title}
                      fill
                      sizes="96px"
                      className="object-cover"
                    />
                  </Link>

                  <div className="flex-1 min-w-0">
                    <Link
                      href={`/products/${item.slug}`}
                      className="font-serif text-xl font-semibold text-earthy hover:text-terracotta transition"
                    >
                      {item.title}
                    </Link>
                    <p className="text-xs text-clay mt-0.5">
                      by {item.artisanName}
                    </p>
                    <p className="text-sm font-bold text-espresso mt-2">
                      {formatINR(item.priceInr)}
                    </p>
                  </div>

                  <div className="flex items-center gap-3 self-end sm:self-center">
                    <div className="inline-flex items-center rounded-full border border-border-warm bg-cream/60 px-1.5 py-0.5">
                      <button
                        type="button"
                        onClick={() =>
                          updateCartQty(item.productId, item.quantity - 1)
                        }
                        aria-label="Decrease quantity"
                        className="p-1.5 text-earthy hover:text-terracotta"
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <span className="w-7 text-center text-xs font-semibold">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        disabled={item.quantity >= item.stockQuantity}
                        onClick={() =>
                          updateCartQty(item.productId, item.quantity + 1)
                        }
                        aria-label="Increase quantity"
                        className="p-1.5 text-earthy hover:text-terracotta disabled:opacity-40"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => removeFromCart(item.productId)}
                      aria-label={t.cart.remove}
                      className="p-2 text-clay hover:text-rose-700 transition"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <aside className="lg:col-span-4">
              <div className="rounded-3xl border border-border-warm bg-surface p-6 space-y-4 sticky top-24">
                <h2 className="font-serif text-2xl font-bold text-earthy">
                  {t.checkout.orderSummary}
                </h2>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between text-clay">
                    <span>{t.cart.subtotal}</span>
                    <span className="font-medium text-espresso">
                      {formatINR(cartSubtotal)}
                    </span>
                  </div>
                  <div className="flex justify-between text-clay">
                    <span>{t.cart.shipping}</span>
                    <span className="font-medium text-espresso">
                      {shippingFee === 0
                        ? t.cart.freeShipping
                        : formatINR(shippingFee)}
                    </span>
                  </div>
                </div>

                <p className="text-xs text-sage bg-emerald-50/70 border border-emerald-200 rounded-xl px-3 py-2">
                  {t.cart.freeShippingNote}
                </p>

                <div className="pt-3 border-t border-border-warm flex justify-between items-baseline">
                  <span className="font-semibold text-earthy">
                    {t.cart.total}
                  </span>
                  <span className="text-2xl font-bold text-espresso">
                    {formatINR(total)}
                  </span>
                </div>

                <Link
                  href={userId ? "/checkout" : "/auth?redirectTo=/checkout"}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-terracotta px-6 py-3.5 text-sm font-semibold text-white hover:bg-terracotta-dark transition"
                >
                  {t.cart.proceedCheckout}
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </aside>
          </div>
        )}
      </div>
    </div>
  );
}
