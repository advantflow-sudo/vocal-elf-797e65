import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  const supabase = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
  );

  // GET - Return the VAPID public key
  if (req.method === "GET") {
    const { data } = await supabase
      .from("push_config")
      .select("public_key")
      .limit(1)
      .single();

    if (!data) {
      return new Response(
        JSON.stringify({ error: "Push not configured. Call push-vapid-setup first." }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    return new Response(
      JSON.stringify({ public_key: data.public_key }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }

  // POST - Save push subscription
  const body = await req.json();
  const { subscription, phone, client_name } = body;

  if (!subscription?.endpoint || !subscription?.keys?.p256dh || !subscription?.keys?.auth) {
    return new Response(
      JSON.stringify({ error: "Invalid subscription data" }),
      { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }

  // Upsert by endpoint (update phone/name if already subscribed)
  const { error } = await supabase.from("push_subscriptions").upsert(
    {
      endpoint: subscription.endpoint,
      p256dh: subscription.keys.p256dh,
      auth: subscription.keys.auth,
      phone: phone || null,
      client_name: client_name || null,
    },
    { onConflict: "endpoint" }
  );

  if (error) {
    console.error("Save subscription error:", error);
    return new Response(
      JSON.stringify({ error: "Failed to save subscription" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }

  return new Response(
    JSON.stringify({ ok: true }),
    { headers: { ...corsHeaders, "Content-Type": "application/json" } }
  );
});
