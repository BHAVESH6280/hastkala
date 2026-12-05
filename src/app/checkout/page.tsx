import React from "react";
import type { Metadata } from "next";
import { requireAuthenticatedUser } from "@/lib/auth/session";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { isCodEnabled, isRazorpayConfigured } from "@/lib/payments/razorpay";
import type { Address } from "@/types/database";
import { CheckoutClient } from "@/components/checkout/CheckoutClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Checkout",
  description: "Complete your HASTKALA handicraft order securely.",
};

export default async function CheckoutPage() {
  const ctx = await requireAuthenticatedUser("/checkout");
  const supabase = await createServerSupabaseClient();

  let addresses: Address[] = [];
  if (supabase && ctx.user) {
    const { data } = await supabase
      .from("addresses")
      .select("*")
      .eq("user_id", ctx.user.id)
      .order("is_default", { ascending: false })
      .order("created_at", { ascending: false });
    addresses = (data as Address[]) ?? [];
  }

  return (
    <div className="bg-cream min-h-[75vh]">
      <CheckoutClient
        initialAddresses={addresses}
        codEnabled={isCodEnabled()}
        razorpayConfigured={isRazorpayConfigured()}
      />
    </div>
  );
}
