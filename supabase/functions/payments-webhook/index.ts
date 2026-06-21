import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { type StripeEnv, verifyWebhook, createStripeClient } from "../_shared/stripe.ts";

const supabase = createClient(
  Deno.env.get("SUPABASE_URL")!,
  Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
);

const TIER_BY_PRICE: Record<string, string> = {
  sub_basic_monthly: "Basic",
  sub_standard_monthly: "Standard",
  sub_premium_monthly: "Premium",
};

serve(async (req) => {
  if (req.method !== "POST") return new Response("Method not allowed", { status: 405 });
  const url = new URL(req.url);
  const env = (url.searchParams.get("env") || "sandbox") as StripeEnv;

  try {
    const event = await verifyWebhook(req, env);
    console.log("Stripe event:", event.type, "env:", env);

    switch (event.type) {
      case "checkout.session.completed":
        await handleCheckoutCompleted(event.data.object, env);
        break;
      case "customer.subscription.created":
      case "customer.subscription.updated":
        await upsertSubscription(event.data.object, env);
        break;
      case "customer.subscription.deleted":
        await handleSubscriptionDeleted(event.data.object, env);
        break;
      case "invoice.payment_failed":
        console.log("Payment failed:", event.data.object.id);
        break;
      default:
        console.log("Unhandled:", event.type);
    }
    return new Response(JSON.stringify({ received: true }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  } catch (e: any) {
    console.error("Webhook error:", e?.message || e);
    return new Response("Webhook error", { status: 400 });
  }
});

async function handleCheckoutCompleted(session: any, env: StripeEnv) {
  // Deposit one-off payment
  if (session.mode === "payment") {
    await supabase
      .from("payments")
      .update({
        status: "paid",
        stripe_payment_intent_id: session.payment_intent || null,
      })
      .eq("stripe_session_id", session.id);

    const appointmentId = session.metadata?.appointment_id;
    if (appointmentId) {
      await supabase
        .from("appointments")
        .update({ deposit_paid: true })
        .eq("id", appointmentId);

      // Notify owner
      try {
        await fetch(`${Deno.env.get("SUPABASE_URL")}/functions/v1/push-notify-admin`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")}`,
          },
          body: JSON.stringify({
            title: "💷 Deposit Paid",
            body: `${session.metadata?.client_name || "A client"} paid the booking deposit.`,
            url: "/dashboard/appointments",
          }),
        });
      } catch (_) {}
    }
  }
}

async function upsertSubscription(subscription: any, env: StripeEnv) {
  const item = subscription.items?.data?.[0];
  const priceLookupKey = item?.price?.lookup_key || item?.price?.id;
  const productId = item?.price?.product;
  const periodStart = subscription.current_period_start;
  const periodEnd = subscription.current_period_end;
  const customerEmail = subscription.metadata?.customer_email || null;
  const tierName = TIER_BY_PRICE[priceLookupKey] || subscription.metadata?.tier_name || null;

  // Find or create matching client by email/phone
  let clientId: string | null = null;
  const phone = subscription.metadata?.phone || null;
  if (customerEmail || phone) {
    const { data: existing } = await supabase
      .from("clients")
      .select("id")
      .or(
        [
          customerEmail ? `email.eq.${customerEmail}` : null,
          phone ? `phone.eq.${phone}` : null,
        ]
          .filter(Boolean)
          .join(",")
      )
      .limit(1)
      .maybeSingle();

    if (existing) {
      clientId = existing.id;
    } else if (customerEmail || phone) {
      // Find owner user_id (required column)
      const { data: ownerData } = await supabase.auth.admin.listUsers();
      const owner = ownerData.users?.find(
        (u: any) => u.email === "martynbarbers0@gmail.com"
      );
      if (owner) {
        const { data: created } = await supabase
          .from("clients")
          .insert({
            user_id: owner.id,
            name: subscription.metadata?.client_name || customerEmail || "Subscriber",
            email: customerEmail,
            phone: phone,
            notes: `Auto-created from ${tierName || "subscription"} signup`,
          })
          .select("id")
          .single();
        clientId = created?.id || null;
      }
    }
  }

  await supabase.from("subscriptions").upsert(
    {
      stripe_subscription_id: subscription.id,
      stripe_customer_id: subscription.customer,
      customer_email: customerEmail,
      client_id: clientId,
      product_id: productId,
      price_id: priceLookupKey,
      tier_name: tierName,
      status: subscription.status,
      current_period_start: periodStart ? new Date(periodStart * 1000).toISOString() : null,
      current_period_end: periodEnd ? new Date(periodEnd * 1000).toISOString() : null,
      cancel_at_period_end: subscription.cancel_at_period_end || false,
      environment: env,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "stripe_subscription_id" }
  );

  // Mirror into existing client_subscriptions table so booking flow works
  if (clientId && tierName) {
    const { data: tier } = await supabase
      .from("subscription_tiers")
      .select("id")
      .eq("name", tierName)
      .maybeSingle();

    if (tier) {
      const { data: ownerData } = await supabase.auth.admin.listUsers();
      const owner = ownerData.users?.find(
        (u: any) => u.email === "martynbarbers0@gmail.com"
      );
      if (owner) {
        // Deactivate old active subs for this client (handles upgrades/downgrades)
        await supabase
          .from("client_subscriptions")
          .update({ status: "canceled" })
          .eq("client_id", clientId)
          .eq("status", "active")
          .neq("tier_id", tier.id);

        await supabase.from("client_subscriptions").upsert(
          {
            client_id: clientId,
            user_id: owner.id,
            tier_id: tier.id,
            status: subscription.status === "active" || subscription.status === "trialing" ? "active" : subscription.status,
            current_period_start: periodStart ? new Date(periodStart * 1000).toISOString().slice(0, 10) : new Date().toISOString().slice(0, 10),
            current_period_end: periodEnd ? new Date(periodEnd * 1000).toISOString().slice(0, 10) : null,
            updated_at: new Date().toISOString(),
          },
          { onConflict: "client_id,tier_id" as any, ignoreDuplicates: false }
        );
      }
    }
  }

  // Notify admin
  try {
    await fetch(`${Deno.env.get("SUPABASE_URL")}/functions/v1/push-notify-admin`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")}`,
      },
      body: JSON.stringify({
        title: "🎉 New Subscriber",
        body: `${customerEmail || "Client"} is now on ${tierName || "a plan"}.`,
        url: "/dashboard/subscriptions",
      }),
    });
  } catch (_) {}
}

async function handleSubscriptionDeleted(subscription: any, env: StripeEnv) {
  await supabase
    .from("subscriptions")
    .update({ status: "canceled", updated_at: new Date().toISOString() })
    .eq("stripe_subscription_id", subscription.id)
    .eq("environment", env);
}
