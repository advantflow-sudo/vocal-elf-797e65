import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { type StripeEnv, createStripeClient } from "../_shared/stripe.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  try {
    const {
      priceId,
      quantity,
      customerEmail,
      returnUrl,
      environment,
      metadata,
    } = await req.json();

    if (!priceId || typeof priceId !== "string" || !/^[a-zA-Z0-9_-]+$/.test(priceId)) {
      return new Response(JSON.stringify({ error: "Invalid priceId" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const env = (environment || "sandbox") as StripeEnv;
    const stripe = createStripeClient(env);

    const prices = await stripe.prices.list({ lookup_keys: [priceId] });
    if (!prices.data.length) {
      return new Response(JSON.stringify({ error: "Price not found" }), {
        status: 404,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const stripePrice = prices.data[0];
    const isRecurring = stripePrice.type === "recurring";

    const sessionMetadata = metadata || {};
    const session = await stripe.checkout.sessions.create({
      line_items: [{ price: stripePrice.id, quantity: quantity || 1 }],
      mode: isRecurring ? "subscription" : "payment",
      ui_mode: "embedded",
      return_url:
        returnUrl ||
        `${req.headers.get("origin")}/checkout/return?session_id={CHECKOUT_SESSION_ID}`,
      ...(customerEmail && { customer_email: customerEmail }),
      metadata: sessionMetadata,
      ...(isRecurring && {
        subscription_data: { metadata: sessionMetadata },
      }),
    });

    // For deposits, persist a pending payment row so webhook can reconcile
    if (!isRecurring && sessionMetadata.appointment_id) {
      const supabase = createClient(
        Deno.env.get("SUPABASE_URL")!,
        Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
      );
      await supabase.from("payments").insert({
        appointment_id: sessionMetadata.appointment_id,
        client_email: customerEmail || null,
        client_phone: sessionMetadata.phone || null,
        client_name: sessionMetadata.client_name || null,
        amount_cents: stripePrice.unit_amount || 0,
        currency: stripePrice.currency || "gbp",
        payment_type: sessionMetadata.payment_type || "deposit",
        stripe_session_id: session.id,
        status: "pending",
        environment: env,
        metadata: sessionMetadata,
      });
      // Also stamp session id on appointment
      await supabase
        .from("appointments")
        .update({ stripe_session_id: session.id, deposit_amount_cents: stripePrice.unit_amount || 0 })
        .eq("id", sessionMetadata.appointment_id);
    }

    return new Response(JSON.stringify({ clientSecret: session.client_secret }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error: any) {
    console.error("create-checkout error", error);
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
