import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { type StripeEnv, createStripeClient } from "../_shared/stripe.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const supabase = createClient(
  Deno.env.get("SUPABASE_URL")!,
  Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
);

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  // Require an authenticated admin caller
  const authHeader = req.headers.get("Authorization") || "";
  const token = authHeader.replace(/^Bearer\s+/i, "");
  if (!token) {
    return new Response(JSON.stringify({ error: "Unauthorized" }), {
      status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
  try {
    const { data: { user } } = await supabase.auth.getUser(token);
    if (!user) throw new Error("no user");
    const { data: isAdmin } = await supabase.rpc("has_role", { _user_id: user.id, _role: "admin" });
    if (!isAdmin) throw new Error("not admin");
  } catch {
    return new Response(JSON.stringify({ error: "Forbidden" }), {
      status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }


  try {
    const { appointment_id, environment, reason } = await req.json();
    if (!appointment_id) {
      return new Response(JSON.stringify({ error: "appointment_id required" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const env = (environment || "sandbox") as StripeEnv;

    // Find the deposit payment for this appointment
    const { data: payment } = await supabase
      .from("payments")
      .select("id, stripe_payment_intent_id, stripe_session_id, amount_cents, status, client_name")
      .eq("appointment_id", appointment_id)
      .eq("payment_type", "deposit")
      .eq("status", "paid")
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (!payment) {
      return new Response(JSON.stringify({ error: "No paid deposit found", refunded: false }), {
        status: 404,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const stripe = createStripeClient(env);

    let paymentIntentId = payment.stripe_payment_intent_id;
    if (!paymentIntentId && payment.stripe_session_id) {
      const session = await stripe.checkout.sessions.retrieve(payment.stripe_session_id);
      paymentIntentId = (session.payment_intent as string) || null;
    }
    if (!paymentIntentId) {
      return new Response(JSON.stringify({ error: "No payment intent on record" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const refund = await stripe.refunds.create({
      payment_intent: paymentIntentId,
      reason: "requested_by_customer",
      metadata: { appointment_id, reason: reason || "Booking cancelled" },
    });

    await supabase
      .from("payments")
      .update({ status: "refunded", updated_at: new Date().toISOString() })
      .eq("id", payment.id);

    await supabase
      .from("appointments")
      .update({ deposit_paid: false })
      .eq("id", appointment_id);

    // Audit log
    const { data: appt } = await supabase
      .from("appointments")
      .select("user_id, client_name, service, date, time")
      .eq("id", appointment_id)
      .maybeSingle();

    if (appt?.user_id) {
      await supabase.from("booking_audit_log").insert({
        user_id: appt.user_id,
        appointment_id,
        action: "deposit_refunded",
        client_name: appt.client_name,
        service: appt.service,
        appointment_date: appt.date,
        appointment_time: appt.time,
        notes: `Refunded £${(payment.amount_cents / 100).toFixed(2)} via Stripe (${refund.id}). Reason: ${reason || "Booking cancelled"}`,
      });
    }

    return new Response(
      JSON.stringify({ refunded: true, refund_id: refund.id, amount_cents: payment.amount_cents }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (e: any) {
    console.error("Refund error:", e?.message || e);
    return new Response(JSON.stringify({ error: e.message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
