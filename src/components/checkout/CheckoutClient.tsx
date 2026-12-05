"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  MapPin,
  Plus,
  Truck,
  CreditCard,
  ShieldCheck,
  AlertCircle,
} from "lucide-react";
import type { Address, ShippingAddressSnapshot } from "@/types/database";
import { useStorefront } from "@/components/providers/StorefrontProvider";
import { useLocale } from "@/lib/i18n/context";
import { formatINR } from "@/lib/i18n/dictionaries";
import { createClient } from "@/lib/supabase/client";
import { useToast } from "@/components/ui/ToastProvider";
import { EmptyState } from "@/components/ui/EmptyState";

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => {
      open: () => void;
    };
  }
}

export function CheckoutClient({
  initialAddresses,
  codEnabled,
  razorpayConfigured,
}: {
  initialAddresses: Address[];
  codEnabled: boolean;
  razorpayConfigured: boolean;
}) {
  const router = useRouter();
  const { t } = useLocale();
  const { showToast } = useToast();
  const { userId, cart, cartSubtotal, refreshSessionData } = useStorefront();

  const [addresses, setAddresses] = useState<Address[]>(initialAddresses);
  const defaultAddr =
    initialAddresses.find((a) => a.is_default) ?? initialAddresses[0] ?? null;

  const [selectedAddressId, setSelectedAddressId] = useState<string>(
    defaultAddr?.id ?? "new"
  );
  const [newAddress, setNewAddress] = useState<ShippingAddressSnapshot>({
    label: "Home",
    full_name: "",
    phone: "",
    address_line1: "",
    address_line2: "",
    landmark: "",
    city: "",
    state: "",
    postal_code: "",
    country: "India",
  });
  const [saveNewAddress, setSaveNewAddress] = useState(true);
  const [paymentMethod, setPaymentMethod] = useState<"cod" | "razorpay">(
    codEnabled ? "cod" : "razorpay"
  );
  const [customerNotes, setCustomerNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const shippingFee = cartSubtotal >= 1499 || cartSubtotal === 0 ? 0 : 99;
  const total = cartSubtotal + shippingFee;

  if (cart.length === 0) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-16">
        <EmptyState
          title="Your basket is empty"
          description="Add handcrafted items to your basket before proceeding to checkout."
          actionLabel="Explore Catalogue"
          actionHref="/products"
        />
      </div>
    );
  }

  const resolveShippingAddress = async (): Promise<ShippingAddressSnapshot> => {
    if (selectedAddressId !== "new") {
      const found = addresses.find((a) => a.id === selectedAddressId);
      if (found) {
        return {
          label: found.label,
          full_name: found.full_name,
          phone: found.phone,
          address_line1: found.address_line1,
          address_line2: found.address_line2,
          landmark: found.landmark,
          city: found.city,
          state: found.state,
          postal_code: found.postal_code,
          country: found.country,
        };
      }
    }

    if (
      !newAddress.full_name.trim() ||
      !newAddress.phone.trim() ||
      !newAddress.address_line1.trim() ||
      !newAddress.city.trim() ||
      !newAddress.state.trim() ||
      !newAddress.postal_code.trim()
    ) {
      throw new Error("Please complete all required delivery address fields.");
    }

    if (saveNewAddress && userId) {
      const supabase = createClient();
      const { data } = await supabase
        .from("addresses")
        .insert({
          user_id: userId,
          label: newAddress.label || "Home",
          full_name: newAddress.full_name.trim(),
          phone: newAddress.phone.trim(),
          address_line1: newAddress.address_line1.trim(),
          address_line2: newAddress.address_line2?.trim() || null,
          landmark: newAddress.landmark?.trim() || null,
          city: newAddress.city.trim(),
          state: newAddress.state.trim(),
          postal_code: newAddress.postal_code.trim(),
          country: "India",
          is_default: addresses.length === 0,
        })
        .select("*")
        .single();
      if (data) {
        setAddresses((prev) => [...prev, data as Address]);
      }
    }

    return newAddress;
  };

  const loadRazorpayScript = (): Promise<boolean> =>
    new Promise((resolve) => {
      if (typeof window !== "undefined" && window.Razorpay) {
        resolve(true);
        return;
      }
      const script = document.createElement("script");
      script.src = "https://checkout.razorpay.com/v1/checkout.js";
      script.onload = () => resolve(true);
      script.onerror = () => resolve(false);
      document.body.appendChild(script);
    });

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userId) {
      router.push("/auth?redirectTo=/checkout");
      return;
    }

    if (paymentMethod === "cod" && !codEnabled) {
      showToast("Cash on Delivery is currently disabled.", "error");
      return;
    }

    if (paymentMethod === "razorpay" && !razorpayConfigured) {
      showToast(
        "Razorpay merchant credentials are not configured yet.",
        "error"
      );
      return;
    }

    setSubmitting(true);
    try {
      const shippingAddress = await resolveShippingAddress();

      const orderRes = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          shippingAddress,
          paymentMethod,
          customerNotes,
          items: cart.map((item) => ({
            product_id: item.productId,
            quantity: item.quantity,
          })),
        }),
      });

      const orderJson = (await orderRes.json()) as {
        order?: { order_id: string; order_number: string; total_inr: number };
        error?: string;
      };

      if (!orderRes.ok || !orderJson.order) {
        throw new Error(orderJson.error || "Order placement failed.");
      }

      const createdOrder = orderJson.order;

      if (paymentMethod === "cod") {
        await refreshSessionData();
        showToast(
          `Order ${createdOrder.order_number} placed successfully!`,
          "success"
        );
        router.push(`/orders/${createdOrder.order_id}`);
        return;
      }

      // Razorpay flow (only runs when merchant credentials are configured)
      const rzpInitRes = await fetch("/api/payments/razorpay/create-order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderId: createdOrder.order_id }),
      });

      const rzpInit = (await rzpInitRes.json()) as {
        razorpayOrderId?: string;
        amount?: number;
        currency?: string;
        keyId?: string;
        error?: string;
      };

      if (!rzpInitRes.ok || !rzpInit.razorpayOrderId || !rzpInit.keyId) {
        throw new Error(
          rzpInit.error || "Failed to initialize Razorpay checkout."
        );
      }

      const loaded = await loadRazorpayScript();
      if (!loaded || !window.Razorpay) {
        throw new Error("Could not load Razorpay checkout SDK.");
      }

      const rzp = new window.Razorpay({
        key: rzpInit.keyId,
        amount: rzpInit.amount,
        currency: rzpInit.currency,
        name: "HASTKALA",
        description: `Order ${createdOrder.order_number}`,
        order_id: rzpInit.razorpayOrderId,
        prefill: {
          name: shippingAddress.full_name,
          contact: shippingAddress.phone,
        },
        handler: async (response: {
          razorpay_order_id: string;
          razorpay_payment_id: string;
          razorpay_signature: string;
        }) => {
          const verifyRes = await fetch("/api/payments/razorpay/verify", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              orderId: createdOrder.order_id,
              ...response,
            }),
          });
          if (!verifyRes.ok) {
            showToast(
              "Payment verification failed. Please check your order status.",
              "error"
            );
            router.push(`/orders/${createdOrder.order_id}`);
            return;
          }
          await refreshSessionData();
          showToast(
            `Payment verified! Order ${createdOrder.order_number} confirmed.`,
            "success"
          );
          router.push(`/orders/${createdOrder.order_id}`);
        },
      });
      rzp.open();
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Could not complete checkout.",
        "error"
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form
      onSubmit={handlePlaceOrder}
      className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 grid grid-cols-1 lg:grid-cols-12 gap-10"
    >
      <div className="lg:col-span-7 space-y-8">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-terracotta">
            Secure Order Placement
          </p>
          <h1 className="mt-2 font-serif text-4xl font-bold text-earthy">
            {t.checkout.title}
          </h1>
        </div>

        {/* Shipping Address */}
        <section className="rounded-3xl border border-border-warm bg-surface p-6 space-y-5">
          <h2 className="flex items-center gap-2 font-serif text-2xl font-bold text-earthy">
            <MapPin className="h-5 w-5 text-terracotta" />
            {t.checkout.shippingAddress}
          </h2>

          {addresses.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {addresses.map((addr) => (
                <label
                  key={addr.id}
                  className={`cursor-pointer rounded-2xl border p-4 text-xs transition ${
                    selectedAddressId === addr.id
                      ? "border-terracotta bg-terracotta-soft/40"
                      : "border-border-warm bg-cream/40 hover:border-terracotta/50"
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <input
                      type="radio"
                      name="savedAddress"
                      checked={selectedAddressId === addr.id}
                      onChange={() => setSelectedAddressId(addr.id)}
                      className="accent-terracotta"
                    />
                    <span className="font-semibold text-earthy">
                      {addr.label} — {addr.full_name}
                    </span>
                  </div>
                  <p className="mt-2 text-clay leading-relaxed">
                    {addr.address_line1}
                    {addr.address_line2 ? `, ${addr.address_line2}` : ""},{" "}
                    {addr.city}, {addr.state} - {addr.postal_code}
                  </p>
                  <p className="mt-1 text-earthy font-medium">
                    Phone: {addr.phone}
                  </p>
                </label>
              ))}

              <button
                type="button"
                onClick={() => setSelectedAddressId("new")}
                className={`flex items-center justify-center gap-2 rounded-2xl border border-dashed p-4 text-xs font-semibold transition ${
                  selectedAddressId === "new"
                    ? "border-terracotta bg-terracotta-soft/30 text-terracotta-dark"
                    : "border-border-warm text-clay hover:border-terracotta"
                }`}
              >
                <Plus className="h-4 w-4" />
                Add a New Delivery Address
              </button>
            </div>
          )}

          {selectedAddressId === "new" && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
              <div>
                <label className="block text-xs font-medium text-earthy mb-1">
                  Recipient Full Name *
                </label>
                <input
                  type="text"
                  required
                  value={newAddress.full_name}
                  onChange={(e) =>
                    setNewAddress({ ...newAddress, full_name: e.target.value })
                  }
                  className="w-full rounded-xl border border-border-warm bg-cream/50 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-earthy mb-1">
                  Mobile Number *
                </label>
                <input
                  type="tel"
                  required
                  value={newAddress.phone}
                  onChange={(e) =>
                    setNewAddress({ ...newAddress, phone: e.target.value })
                  }
                  placeholder="+91 98XXXXXXXX"
                  className="w-full rounded-xl border border-border-warm bg-cream/50 px-3 py-2 text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-earthy mb-1">
                  Address Line 1 *
                </label>
                <input
                  type="text"
                  required
                  value={newAddress.address_line1}
                  onChange={(e) =>
                    setNewAddress({
                      ...newAddress,
                      address_line1: e.target.value,
                    })
                  }
                  className="w-full rounded-xl border border-border-warm bg-cream/50 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-earthy mb-1">
                  Address Line 2 / Landmark
                </label>
                <input
                  type="text"
                  value={newAddress.address_line2 ?? ""}
                  onChange={(e) =>
                    setNewAddress({
                      ...newAddress,
                      address_line2: e.target.value,
                    })
                  }
                  className="w-full rounded-xl border border-border-warm bg-cream/50 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-earthy mb-1">
                  PIN Code *
                </label>
                <input
                  type="text"
                  required
                  value={newAddress.postal_code}
                  onChange={(e) =>
                    setNewAddress({
                      ...newAddress,
                      postal_code: e.target.value,
                    })
                  }
                  className="w-full rounded-xl border border-border-warm bg-cream/50 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-earthy mb-1">
                  City *
                </label>
                <input
                  type="text"
                  required
                  value={newAddress.city}
                  onChange={(e) =>
                    setNewAddress({ ...newAddress, city: e.target.value })
                  }
                  className="w-full rounded-xl border border-border-warm bg-cream/50 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-earthy mb-1">
                  State *
                </label>
                <input
                  type="text"
                  required
                  value={newAddress.state}
                  onChange={(e) =>
                    setNewAddress({ ...newAddress, state: e.target.value })
                  }
                  className="w-full rounded-xl border border-border-warm bg-cream/50 px-3 py-2 text-sm"
                />
              </div>
              <label className="sm:col-span-2 inline-flex items-center gap-2 text-xs text-clay">
                <input
                  type="checkbox"
                  checked={saveNewAddress}
                  onChange={(e) => setSaveNewAddress(e.target.checked)}
                  className="accent-terracotta"
                />
                Save this address to my account for future orders
              </label>
            </div>
          )}
        </section>

        {/* Payment Method */}
        <section className="rounded-3xl border border-border-warm bg-surface p-6 space-y-4">
          <h2 className="flex items-center gap-2 font-serif text-2xl font-bold text-earthy">
            <CreditCard className="h-5 w-5 text-terracotta" />
            {t.checkout.paymentMethod}
          </h2>

          <div className="space-y-3">
            <label
              className={`flex items-start gap-3 rounded-2xl border p-4 transition ${
                codEnabled ? "cursor-pointer" : "opacity-60 cursor-not-allowed"
              } ${
                paymentMethod === "cod"
                  ? "border-terracotta bg-terracotta-soft/40"
                  : "border-border-warm bg-cream/40"
              }`}
            >
              <input
                type="radio"
                name="paymentMethod"
                disabled={!codEnabled}
                checked={paymentMethod === "cod"}
                onChange={() => setPaymentMethod("cod")}
                className="mt-1 accent-terracotta"
              />
              <div className="flex-1">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-sm text-earthy flex items-center gap-2">
                    <Truck className="h-4 w-4 text-terracotta" />
                    {t.checkout.codTitle}
                  </span>
                  <span
                    className={`text-[11px] font-medium px-2 py-0.5 rounded-full ${
                      codEnabled
                        ? "bg-emerald-50 text-emerald-800"
                        : "bg-stone-100 text-stone-600"
                    }`}
                  >
                    {codEnabled ? "Available" : "Disabled"}
                  </span>
                </div>
                <p className="mt-1 text-xs text-clay">{t.checkout.codDesc}</p>
              </div>
            </label>

            <label
              className={`flex items-start gap-3 rounded-2xl border p-4 transition ${
                razorpayConfigured
                  ? "cursor-pointer"
                  : "opacity-75 cursor-not-allowed"
              } ${
                paymentMethod === "razorpay"
                  ? "border-terracotta bg-terracotta-soft/40"
                  : "border-border-warm bg-cream/40"
              }`}
            >
              <input
                type="radio"
                name="paymentMethod"
                disabled={!razorpayConfigured}
                checked={paymentMethod === "razorpay"}
                onChange={() => setPaymentMethod("razorpay")}
                className="mt-1 accent-terracotta"
              />
              <div className="flex-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-sm text-earthy">
                    {t.checkout.razorpayTitle}
                  </span>
                  <span
                    className={`text-[11px] font-medium px-2 py-0.5 rounded-full ${
                      razorpayConfigured
                        ? "bg-emerald-50 text-emerald-800"
                        : "bg-amber-50 text-amber-800"
                    }`}
                  >
                    {razorpayConfigured ? "Active" : "Awaiting Credentials"}
                  </span>
                </div>
                <p className="mt-1 text-xs text-clay">
                  {razorpayConfigured
                    ? t.checkout.razorpayReadyDesc
                    : t.checkout.razorpayUnconfiguredDesc}
                </p>
                {!razorpayConfigured && (
                  <p className="mt-2 inline-flex items-center gap-1.5 text-[11px] text-amber-900">
                    <AlertCircle className="h-3.5 w-3.5" />
                    Online payments remain disabled until Razorpay merchant keys
                    are supplied in environment config.
                  </p>
                )}
              </div>
            </label>
          </div>

          <div className="pt-2">
            <label
              htmlFor="order-notes"
              className="block text-xs font-medium text-earthy mb-1"
            >
              Order Notes
            </label>
            <textarea
              id="order-notes"
              rows={2}
              value={customerNotes}
              onChange={(e) => setCustomerNotes(e.target.value)}
              placeholder={t.checkout.notesPlaceholder}
              className="w-full rounded-xl border border-border-warm bg-cream/50 px-3 py-2 text-sm"
            />
          </div>
        </section>
      </div>

      {/* Summary */}
      <aside className="lg:col-span-5">
        <div className="rounded-3xl border border-border-warm bg-surface p-6 space-y-4 sticky top-24">
          <h2 className="font-serif text-2xl font-bold text-earthy">
            {t.checkout.orderSummary}
          </h2>

          <div className="divide-y divide-border-warm max-h-72 overflow-y-auto pr-1">
            {cart.map((item) => (
              <div
                key={item.productId}
                className="py-3 flex items-center justify-between gap-3 text-sm"
              >
                <div className="min-w-0">
                  <p className="font-medium text-earthy truncate">
                    {item.title}
                  </p>
                  <p className="text-xs text-clay">
                    Qty {item.quantity} × {formatINR(item.priceInr)}
                  </p>
                </div>
                <span className="font-semibold text-espresso shrink-0">
                  {formatINR(item.priceInr * item.quantity)}
                </span>
              </div>
            ))}
          </div>

          <div className="pt-3 border-t border-border-warm space-y-2 text-sm">
            <div className="flex justify-between text-clay">
              <span>{t.cart.subtotal}</span>
              <span>{formatINR(cartSubtotal)}</span>
            </div>
            <div className="flex justify-between text-clay">
              <span>{t.cart.shipping}</span>
              <span>
                {shippingFee === 0 ? t.cart.freeShipping : formatINR(shippingFee)}
              </span>
            </div>
            <div className="flex justify-between text-lg font-bold text-espresso pt-2 border-t border-border-warm">
              <span>{t.cart.total}</span>
              <span>{formatINR(total)}</span>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting || (!codEnabled && !razorpayConfigured)}
            className="w-full rounded-full bg-terracotta px-6 py-3.5 text-sm font-semibold text-white hover:bg-terracotta-dark transition disabled:opacity-50"
          >
            {submitting ? t.checkout.placingOrder : t.checkout.placeOrder}
          </button>

          <p className="flex items-center justify-center gap-1.5 text-[11px] text-clay">
            <ShieldCheck className="h-3.5 w-3.5 text-sage" />
            Server-verified inventory &amp; pricing at checkout
          </p>

          <div className="text-center">
            <Link
              href="/cart"
              className="text-xs text-terracotta hover:underline"
            >
              ← Return to Basket
            </Link>
          </div>
        </div>
      </aside>
    </form>
  );
}
