import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { isCodEnabled, isRazorpayConfigured } from "@/lib/payments/razorpay";
import type { ShippingAddressSnapshot } from "@/types/database";

interface CreateOrderPayload {
  shippingAddress: ShippingAddressSnapshot;
  paymentMethod: "cod" | "razorpay";
  items: { product_id: string; quantity: number }[];
  customerNotes?: string;
}

export async function POST(request: Request) {
  try {
    const supabase = await createServerSupabaseClient();
    if (!supabase) {
      return NextResponse.json(
        { error: "Supabase is not configured on the server." },
        { status: 503 }
      );
    }

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json(
        { error: "Authentication required." },
        { status: 401 }
      );
    }

    const body = (await request.json()) as Partial<CreateOrderPayload>;

    if (
      !body.paymentMethod ||
      (body.paymentMethod !== "cod" && body.paymentMethod !== "razorpay")
    ) {
      return NextResponse.json(
        { error: "Invalid payment method." },
        { status: 400 }
      );
    }

    const codEnabled = isCodEnabled();
    if (body.paymentMethod === "cod" && !codEnabled) {
      return NextResponse.json(
        { error: "Cash on Delivery is currently disabled." },
        { status: 400 }
      );
    }

    if (body.paymentMethod === "razorpay" && !isRazorpayConfigured()) {
      return NextResponse.json(
        {
          error:
            "Razorpay online payments are not active yet. Merchant credentials (RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET) must be configured first.",
        },
        { status: 503 }
      );
    }

    const addr = body.shippingAddress;
    if (
      !addr ||
      !addr.full_name?.trim() ||
      !addr.phone?.trim() ||
      !addr.address_line1?.trim() ||
      !addr.city?.trim() ||
      !addr.state?.trim() ||
      !addr.postal_code?.trim()
    ) {
      return NextResponse.json(
        { error: "Please provide a complete delivery address." },
        { status: 400 }
      );
    }

    if (!Array.isArray(body.items) || body.items.length === 0) {
      return NextResponse.json(
        { error: "Your cart is empty." },
        { status: 400 }
      );
    }

    const sanitizedItems = body.items.map((item) => ({
      product_id: String(item.product_id),
      quantity: Math.floor(Number(item.quantity)),
    }));

    const { data, error } = await supabase.rpc("create_order_atomic", {
      p_shipping_address: {
        label: addr.label ?? "Delivery",
        full_name: addr.full_name.trim(),
        phone: addr.phone.trim(),
        address_line1: addr.address_line1.trim(),
        address_line2: addr.address_line2?.trim() || null,
        landmark: addr.landmark?.trim() || null,
        city: addr.city.trim(),
        state: addr.state.trim(),
        postal_code: addr.postal_code.trim(),
        country: addr.country?.trim() || "India",
      },
      p_payment_method: body.paymentMethod,
      p_items: sanitizedItems,
      p_customer_notes: body.customerNotes?.trim() || null,
      p_cod_enabled: codEnabled,
    });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    const row = Array.isArray(data) ? data[0] : data;
    return NextResponse.json({ order: row }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : "Failed to create order.",
      },
      { status: 500 }
    );
  }
}
