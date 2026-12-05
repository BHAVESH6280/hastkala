import { NextResponse } from "next/server";
import { createServiceRoleClient } from "@/lib/supabase/admin";
import { verifyRazorpayWebhookSignature } from "@/lib/payments/razorpay";

export async function POST(request: Request) {
  try {
    const rawBody = await request.text();
    const signature = request.headers.get("x-razorpay-signature") ?? "";

    if (!verifyRazorpayWebhookSignature(rawBody, signature)) {
      return NextResponse.json(
        { error: "Invalid webhook signature." },
        { status: 401 }
      );
    }

    const adminClient = createServiceRoleClient();
    if (!adminClient) {
      return NextResponse.json(
        { error: "Service role client not configured." },
        { status: 503 }
      );
    }

    const event = JSON.parse(rawBody) as {
      event?: string;
      payload?: {
        payment?: {
          entity?: {
            id?: string;
            order_id?: string;
            status?: string;
          };
        };
      };
    };

    const paymentEntity = event.payload?.payment?.entity;
    const rzpOrderId = paymentEntity?.order_id;
    const rzpPaymentId = paymentEntity?.id;

    if (!rzpOrderId) {
      return NextResponse.json({ received: true });
    }

    const { data: order } = await adminClient
      .from("orders")
      .select("id, customer_id, payment_status, status_history")
      .eq("razorpay_order_id", rzpOrderId)
      .maybeSingle();

    if (!order) {
      return NextResponse.json({ received: true });
    }

    const history = Array.isArray(order.status_history)
      ? order.status_history
      : [];

    if (event.event === "payment.captured" && order.payment_status !== "paid") {
      await adminClient
        .from("orders")
        .update({
          payment_status: "paid",
          order_status: "confirmed",
          razorpay_payment_id: rzpPaymentId ?? null,
          status_history: [
            ...history,
            {
              status: "confirmed",
              timestamp: new Date().toISOString(),
              note: `Razorpay webhook captured payment (${rzpPaymentId ?? ""})`,
            },
          ],
        })
        .eq("id", order.id);

      await adminClient
        .from("cart_items")
        .delete()
        .eq("user_id", order.customer_id);
    } else if (
      event.event === "payment.failed" &&
      order.payment_status === "pending"
    ) {
      await adminClient
        .from("orders")
        .update({
          payment_status: "failed",
        })
        .eq("id", order.id);
    }

    return NextResponse.json({ received: true });
  } catch (err) {
    return NextResponse.json(
      {
        error: err instanceof Error ? err.message : "Webhook error.",
      },
      { status: 500 }
    );
  }
}
