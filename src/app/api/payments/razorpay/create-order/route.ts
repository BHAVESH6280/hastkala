import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import {
  createRazorpayOrder,
  getRazorpayKeyId,
  isRazorpayConfigured,
} from "@/lib/payments/razorpay";

export async function POST(request: Request) {
  try {
    if (!isRazorpayConfigured()) {
      return NextResponse.json(
        {
          error:
            "Razorpay merchant credentials are not configured. Live online payments cannot be initiated.",
        },
        { status: 503 }
      );
    }

    const supabase = await createServerSupabaseClient();
    if (!supabase) {
      return NextResponse.json(
        { error: "Supabase not configured." },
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

    const { orderId } = (await request.json()) as { orderId?: string };
    if (!orderId) {
      return NextResponse.json(
        { error: "orderId is required." },
        { status: 400 }
      );
    }

    const { data: order, error } = await supabase
      .from("orders")
      .select("id, order_number, customer_id, total_inr, payment_method, payment_status")
      .eq("id", orderId)
      .eq("customer_id", user.id)
      .maybeSingle();

    if (error || !order) {
      return NextResponse.json({ error: "Order not found." }, { status: 404 });
    }

    if (order.payment_method !== "razorpay") {
      return NextResponse.json(
        { error: "Order payment method is not Razorpay." },
        { status: 400 }
      );
    }

    if (order.payment_status === "paid") {
      return NextResponse.json(
        { error: "Order is already paid." },
        { status: 400 }
      );
    }

    const rzpOrder = await createRazorpayOrder({
      amountInr: Number(order.total_inr),
      receipt: order.order_number,
      notes: {
        hastkala_order_id: order.id,
        customer_id: user.id,
      },
    });

    await supabase
      .from("orders")
      .update({ razorpay_order_id: rzpOrder.id })
      .eq("id", order.id)
      .eq("customer_id", user.id);

    return NextResponse.json({
      razorpayOrderId: rzpOrder.id,
      amount: rzpOrder.amount,
      currency: rzpOrder.currency,
      keyId: getRazorpayKeyId(),
    });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Failed to initiate Razorpay order.",
      },
      { status: 500 }
    );
  }
}
