import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

const SERVICES = [
  { name: "Full Trim", price: 50, duration: 30 },
  { name: "Shape Up", price: 25, duration: 20 },
  { name: "Kids Cut (Under 13)", price: 25, duration: 25 },
  { name: "Kids Cut (13+)", price: 30, duration: 25 },
  { name: "Kids Cut", price: 25, duration: 25 },
  { name: "Celebrity Package", price: 200, duration: 45 },
];

const SUBSCRIPTION_SERVICES = ["Full Trim", "Shape Up"];

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
  const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

  const url = new URL(req.url);

  // GET requests
  if (req.method === "GET") {
    // Status lookup by phone
    const statusPhone = url.searchParams.get("status_phone");
    if (statusPhone) {
      const cleanPhone = statusPhone.replace(/\D/g, "").slice(-10);
      const { data: appointments } = await supabase
        .from("appointments")
        .select("id, client_name, service, date, time, price, status, deposit_paid, deposit_amount_cents")
        .or(`notes.ilike.%${cleanPhone}%`)
        .order("date", { ascending: false })
        .order("time", { ascending: false })
        .limit(10);

      return new Response(JSON.stringify({ bookings: appointments || [] }), {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Loyalty lookup by phone
    const lookupPhone = url.searchParams.get("lookup_phone");
    if (lookupPhone) {
      const phone = lookupPhone.trim();
      const { data: client } = await supabase
        .from("clients")
        .select("id, name, loyalty_points, visit_count")
        .or(`phone.eq.${phone},phone.ilike.%${phone.replace(/\D/g, "").slice(-10)}%`)
        .limit(1)
        .maybeSingle();

      if (client) {
        let tier = "Bronze";
        if (client.visit_count >= 50) tier = "Platinum";
        else if (client.visit_count >= 25) tier = "Gold";
        else if (client.visit_count >= 10) tier = "Silver";

        // Check subscription status
        const now = new Date();
        const currentMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-01`;
        const { data: sub } = await supabase
          .from("client_subscriptions")
          .select("*, subscription_tiers(*)")
          .eq("client_id", client.id)
          .eq("status", "active")
          .limit(1)
          .maybeSingle();

        let subscription = null;
        if (sub) {
          subscription = {
            tier_name: (sub as any).subscription_tiers?.name,
            trims_per_month: (sub as any).subscription_tiers?.trims_per_month,
            trims_used: sub.trims_used,
            trims_remaining: (sub as any).subscription_tiers?.trims_per_month - sub.trims_used,
            price_per_month: (sub as any).subscription_tiers?.price_per_month,
          };
        }

        return new Response(JSON.stringify({
          found: true,
          name: client.name,
          points: client.loyalty_points,
          visits: client.visit_count,
          tier,
          subscription,
        }), {
          status: 200,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      return new Response(JSON.stringify({ found: false }), {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Subscription tiers
    const getTiers = url.searchParams.get("tiers");
    if (getTiers === "true") {
      const { data: tiers } = await supabase
        .from("subscription_tiers")
        .select("*")
        .eq("is_active", true)
        .order("trims_per_month");
      return new Response(JSON.stringify({ tiers: tiers || [] }), {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Normal slot lookup
    const date = url.searchParams.get("date");
    if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      return new Response(JSON.stringify({ error: "Invalid date format" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const dayOfWeek = new Date(date + "T12:00:00").getDay();
    if (dayOfWeek === 0) {
      return new Response(JSON.stringify({ slots: [], closed: true, services: SERVICES }), {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { data: existing } = await supabase
      .from("appointments")
      .select("time")
      .eq("date", date)
      .in("status", ["scheduled", "pending"]);

    const bookedTimes = new Set((existing || []).map((a: any) => a.time?.slice(0, 5)));

    const slots: string[] = [];
    for (let h = 9; h < 17; h++) {
      for (const m of [0, 30]) {
        if (h === 16 && m > 30) continue;
        const timeStr = `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
        if (!bookedTimes.has(timeStr)) {
          slots.push(timeStr);
        }
      }
    }

    return new Response(JSON.stringify({ slots, services: SERVICES }), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  // POST: create a booking
  if (req.method === "POST") {
    try {
      const { client_name, phone, service, date, time } = await req.json();

      if (!client_name || typeof client_name !== "string" || client_name.trim().length < 2 || client_name.length > 100) {
        return new Response(JSON.stringify({ error: "Invalid name" }), { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } });
      }
      if (!phone || typeof phone !== "string" || phone.trim().length < 8 || phone.length > 20) {
        return new Response(JSON.stringify({ error: "Invalid phone" }), { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } });
      }
      if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
        return new Response(JSON.stringify({ error: "Invalid date" }), { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } });
      }
      if (!time || !/^\d{2}:\d{2}$/.test(time)) {
        return new Response(JSON.stringify({ error: "Invalid time" }), { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } });
      }

      const svc = SERVICES.find((s) => s.name === service);
      if (!svc) {
        return new Response(JSON.stringify({ error: "Invalid service" }), { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } });
      }

      // Check if client is blocked
      const cleanPhoneForCheck = phone.trim().replace(/\D/g, "").slice(-10);
      const { data: blockedClient } = await supabase
        .from("clients")
        .select("id, is_blocked")
        .or(`phone.eq.${phone.trim()},phone.ilike.%${cleanPhoneForCheck}%`)
        .eq("is_blocked", true)
        .limit(1)
        .maybeSingle();

      if (blockedClient) {
        return new Response(JSON.stringify({ error: "Sorry, you are unable to book at this time. Please contact us directly." }), {
          status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      // Check if this client already has an active booking (prevent double-booking)
      const { data: existingClientBookings } = await supabase
        .from("appointments")
        .select("id, date, time, service")
        .or(`notes.ilike.%${cleanPhoneForCheck}%`)
        .in("status", ["scheduled", "pending"])
        .limit(1);

      if (existingClientBookings && existingClientBookings.length > 0) {
        const eb = existingClientBookings[0];
        return new Response(JSON.stringify({ error: `You already have a ${eb.service} booking (${eb.date} at ${eb.time?.slice(0,5)}). Please cancel or wait for it to be completed before booking again.` }), { status: 409, headers: { ...corsHeaders, "Content-Type": "application/json" } });
      }

      const { data: conflict } = await supabase
        .from("appointments")
        .select("id")
        .eq("date", date)
        .eq("time", time)
        .in("status", ["scheduled", "pending"])
        .limit(1);

      if (conflict && conflict.length > 0) {
        return new Response(JSON.stringify({ error: "Time slot unavailable" }), { status: 409, headers: { ...corsHeaders, "Content-Type": "application/json" } });
      }

      // Find the primary owner by email
      const OWNER_EMAIL = "martynbarbers0@gmail.com";
      const { data: { users } } = await supabase.auth.admin.listUsers();
      const owner = users?.find((u: any) => u.email === OWNER_EMAIL);

      if (!owner) {
        return new Response(JSON.stringify({ error: "Internal error" }), { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } });
      }

      const ownerUserId = owner.id;

      // Check subscription for this client
      let subscriptionId: string | null = null;
      let isSubscriptionTrim = false;
      let actualPrice = svc.price;

      if (SUBSCRIPTION_SERVICES.includes(svc.name)) {
        const cleanPhone = phone.trim().replace(/\D/g, "").slice(-10);
        const { data: client } = await supabase
          .from("clients")
          .select("id")
          .or(`phone.eq.${phone.trim()},phone.ilike.%${cleanPhone}%`)
          .limit(1)
          .maybeSingle();

        if (client) {
          const { data: sub } = await supabase
            .from("client_subscriptions")
            .select("*, subscription_tiers(*)")
            .eq("client_id", client.id)
            .eq("status", "active")
            .limit(1)
            .maybeSingle();

          if (sub) {
            const trimsAllowed = (sub as any).subscription_tiers?.trims_per_month || 0;
            if (sub.trims_used < trimsAllowed) {
              // Covered by subscription
              subscriptionId = sub.id;
              isSubscriptionTrim = true;
              actualPrice = 0;

              // Increment trims_used
              await supabase
                .from("client_subscriptions")
                .update({ trims_used: sub.trims_used + 1 })
                .eq("id", sub.id);
            }
            // else: exceeded — pay full price
          }
        }
      }

      const { data: inserted, error: insertError } = await supabase.from("appointments").insert({
        user_id: ownerUserId,
        client_name: client_name.trim(),
        service: svc.name,
        price: actualPrice,
        date,
        time,
        status: "pending",
        notes: `Phone: ${phone.trim()}`,
        subscription_id: subscriptionId,
        is_subscription_trim: isSubscriptionTrim,
        source: "app",
      }).select("id").single();

      if (insertError) {
        console.error("Insert error:", insertError);
        return new Response(JSON.stringify({ error: "Booking failed" }), { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } });
      }


      // Send push notification to all subscribers (admin alert)
      try {
        const [year2, month2, day2] = date.split("-");
        const pushDateDisplay = `${day2}/${month2}/${year2}`;
        const subLabel = isSubscriptionTrim ? " (Subscription)" : ` — £${actualPrice}`;
        await fetch(`${SUPABASE_URL}/functions/v1/push-notify-admin`, {
          method: "POST",
          headers: { "Content-Type": "application/json", "Authorization": `Bearer ${SUPABASE_SERVICE_ROLE_KEY}` },
          body: JSON.stringify({
            title: "📅 New Booking Request!",
            body: `${client_name.trim()} requested ${svc.name} on ${pushDateDisplay} at ${time}${subLabel} — Tap to confirm`,
            url: "/dashboard",
          }),
        });
      } catch (pushErr) {
        console.error("Admin push notify error:", pushErr);
      }

      return new Response(JSON.stringify({
        status: "pending",
        appointment_id: inserted?.id,
        service: svc.name,
        date,
        time,
        price: actualPrice,
        is_subscription_trim: isSubscriptionTrim,
      }), {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    } catch (error) {
      console.error("Booking error:", error);
      return new Response(JSON.stringify({ error: "Internal error" }), { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }
  }

  // PATCH: cancel a booking by client
  if (req.method === "PATCH") {
    try {
      const { appointment_id, phone: cancelPhone } = await req.json();

      if (!appointment_id || !cancelPhone) {
        return new Response(JSON.stringify({ error: "appointment_id and phone required" }), {
          status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      // Fetch the appointment
      const { data: appt } = await supabase
        .from("appointments")
        .select("id, status, notes, date, time")
        .eq("id", appointment_id)
        .single();

      if (!appt) {
        return new Response(JSON.stringify({ error: "Booking not found" }), {
          status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      // Verify phone matches
      const cleanCancel = cancelPhone.replace(/\D/g, "").slice(-10);
      const notesPhone = (appt.notes || "").replace(/\D/g, "").slice(-10);
      if (cleanCancel !== notesPhone) {
        return new Response(JSON.stringify({ error: "Phone does not match this booking" }), {
          status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      // Only allow cancelling pending or scheduled
      if (!["pending", "scheduled"].includes(appt.status)) {
        return new Response(JSON.stringify({ error: "This booking cannot be cancelled" }), {
          status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      // Enforce 24-hour cancellation policy for scheduled bookings
      if (appt.status === "scheduled") {
        const appointmentDateTime = new Date(`${appt.date}T${appt.time}`);
        const now = new Date();
        const hoursUntil = (appointmentDateTime.getTime() - now.getTime()) / (1000 * 60 * 60);
        if (hoursUntil < 24) {
          return new Response(JSON.stringify({ error: "Cannot cancel within 24 hours of your appointment. Please contact us directly." }), {
            status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
          });
        }
      }

      // Cancel the appointment
      const { error: updateError } = await supabase
        .from("appointments")
        .update({ status: "cancelled" })
        .eq("id", appointment_id);

      if (updateError) {
        return new Response(JSON.stringify({ error: "Failed to cancel" }), {
          status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      return new Response(JSON.stringify({ success: true, status: "cancelled" }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    } catch (error) {
      console.error("Cancel error:", error);
      return new Response(JSON.stringify({ error: "Internal error" }), {
        status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
  }

  return new Response("Method not allowed", { status: 405, headers: corsHeaders });
});
