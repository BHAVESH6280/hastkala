import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { createServiceRoleClient } from "@/lib/supabase/admin";
import {
  isRazorpayConfigured,
  verifyRazorpayPaymentSignature,
} from "@/lib/payments/razorpay";

export async function POST(request: Request) {
  try {
    if (!isRazorpayConfigured()) {
      return NextResponse.json(
        { error: "Razorpay merchant credentials are not configured." },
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

    const body = (await request.json()) as {
      orderId?: string;
      razorpay_order_id?: string;
      razorpay_payment_id?: string;
      razorpay_signature?: string;
    };

    if (
      !body.orderId ||
      !body.razorpay_order_id ||
      !body.razorpay_payment_id ||
      !body.razorpay_signature
    ) {
      return NextResponse.json(
        { error: "Missing Razorpay verification fields." },
        { status: 400 }
      );
    }

    const isValid = verifyRazorpayPaymentSignature({
      razorpayOrderId: body.razorpay_order_id,
      razorpayPaymentId: body.razorpay_payment_id,
      razorpaySignature: body.razorpay_signature,
    });

    if (!isValid) {
      return NextResponse.json(
        { error: "Invalid Razorpay payment signature." },
        { status: 400 }
      );
    }

    const adminClient = createServiceRoleClient();
    if (!adminClient) {
      return NextResponse.json(
        {
          error:
            "Server-side SUPABASE_SERVICE_ROLE_KEY is required to finalize verified payments.",
        },
        { status: 503 }
      );
    }

    const { data: order, error: fetchErr } = await adminClient
      .from("orders")
      .select("id, customer_id, razorpay_order_id, status_history")
      .eq("id", body.orderId)
      .eq("customer_id", user.id)
      .maybeSingle();

    if (fetchErr || !order) {
      return NextResponse.json({ error: "Order not found." }, { status: 404 });
    }

    if (order.razorpay_order_id !== body.razorpay_order_id) {
      return NextResponse.json(
        { error: "Order reference mismatch." },
        { status: 400 }
      );
    }

    const history = Array.isArray(order.status_history)
      ? order.status_history
      : [];

    await adminClient
      .from("orders")
      .update({
        payment_status: "paid",
        order_status: "confirmed",
        razorpay_payment_id: body.razorpay_payment_id,
        razorpay_signature: body.razorpay_signature,
        status_history: [
          ...history,
          {
            status: "confirmed",
            timestamp: new Date().toISOString(),
            note: `Razorpay payment verified (${body.razorpay_payment_id})`,
          },
        ],
      })
      .eq("id", order.id);

    await adminClient.from("cart_items").delete().eq("user_id", user.id);

    return NextResponse.json({ verified: true, orderId: order.id });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Payment verification failed.",
      },
      { status: 500 }
    );
  }
}
