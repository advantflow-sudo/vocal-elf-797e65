import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

// Sends WhatsApp + push notification to client when booking status changes
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
  const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

  // Owner-only: this endpoint sends WhatsApp + push messages to clients and
  // exposes appointment data, so it must be invoked by an authenticated owner.
  try {
    const authHeader = req.headers.get("Authorization") || "";
    const token = authHeader.replace(/^Bearer\s+/i, "");
    if (!token) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const { data: userData, error: userErr } = await supabase.auth.getUser(token);
    if (userErr || !userData?.user) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    // Inline owner check (is_owner EXECUTE is revoked from authenticated)
    const { data: roleRow } = await supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", userData.user.id)
      .eq("role", "admin")
      .maybeSingle();
    if (!roleRow) {
      // Log denied access
      await supabase.from("security_audit_log").insert({
        event_type: "denied_notify_client_status",
        severity: "warning",
        actor_id: userData.user.id,
        actor_email: userData.user.email,
        target_table: "appointments",
        details: { reason: "non-owner attempted to send client notification" },
        ip_address: req.headers.get("x-forwarded-for"),
      });
      return new Response(JSON.stringify({ error: "Forbidden" }), {
        status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { appointment_id, new_status, old_date, old_time } = await req.json();

    if (!appointment_id || !new_status) {
      return new Response(JSON.stringify({ error: "appointment_id and new_status required" }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Fetch appointment details
    const { data: appt } = await supabase
      .from("appointments")
      .select("*")
      .eq("id", appointment_id)
      .single();

    if (!appt) {
      return new Response(JSON.stringify({ error: "Appointment not found" }), {
        status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Extract phone from notes (format: "Phone: 07XXXXXXXXX")
    const phoneMatch = appt.notes?.match(/Phone:\s*([^\s|]+)/);
    const phone = phoneMatch?.[1];

    if (!phone) {
      return new Response(JSON.stringify({ sent: false, reason: "No phone in notes" }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const [y, m, d] = (appt.date || "").split("-");
    const dateDisplay = d && m && y ? `${d}/${m}/${y}` : appt.date;
    const timeDisplay = appt.time?.slice(0, 5);

    let messageBody = "";
    if (new_status === "scheduled") {
      messageBody = `✅ Hi ${appt.client_name}! Your ${appt.service} booking on ${dateDisplay} at ${timeDisplay} has been *confirmed*. See you then! — BarberSmart`;
    } else if (new_status === "cancelled") {
      messageBody = `❌ Hi ${appt.client_name}, unfortunately your ${appt.service} booking on ${dateDisplay} at ${timeDisplay} has been *cancelled*. Please rebook at a different time. — BarberSmart`;
    } else if (new_status === "rescheduled") {
      let oldDisplay = "";
      if (old_date) {
        const [oy, om, od] = old_date.split("-");
        const oldDate = od && om && oy ? `${od}/${om}/${oy}` : old_date;
        const oldTime = (old_time || "").slice(0, 5);
        oldDisplay = ` (was ${oldDate}${oldTime ? ` at ${oldTime}` : ""})`;
      }
      messageBody = `🔄 Hi ${appt.client_name}, your ${appt.service} booking has been *rescheduled* to ${dateDisplay} at ${timeDisplay}${oldDisplay}. See you then! — BarberSmart`;
    } else {
      return new Response(JSON.stringify({ sent: false, reason: "No notification for this status" }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const results: { whatsapp: boolean; push: boolean } = { whatsapp: false, push: false };

    // 1. Send WhatsApp message
    const WHATSAPP_ACCESS_TOKEN = Deno.env.get("WHATSAPP_ACCESS_TOKEN");
    const WHATSAPP_PHONE_NUMBER_ID = Deno.env.get("WHATSAPP_PHONE_NUMBER_ID");

    if (WHATSAPP_ACCESS_TOKEN && WHATSAPP_PHONE_NUMBER_ID) {
      try {
        // Format phone for WhatsApp (needs country code, assume UK +44)
        let waPhone = phone.replace(/\D/g, "");
        if (waPhone.startsWith("0")) {
          waPhone = "44" + waPhone.slice(1);
        } else if (!waPhone.startsWith("44")) {
          waPhone = "44" + waPhone;
        }

        const waRes = await fetch(
          `https://graph.facebook.com/v21.0/${WHATSAPP_PHONE_NUMBER_ID}/messages`,
          {
            method: "POST",
            headers: {
              "Authorization": `Bearer ${WHATSAPP_ACCESS_TOKEN}`,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              messaging_product: "whatsapp",
              to: waPhone,
              type: "text",
              text: { body: messageBody },
            }),
          }
        );

        if (waRes.ok) {
          results.whatsapp = true;
          console.log("WhatsApp sent to", waPhone);
        } else {
          const errText = await waRes.text();
          console.error("WhatsApp error:", waRes.status, errText);
        }
      } catch (e) {
        console.error("WhatsApp send error:", e);
      }
    }

    // 2. Send push notification as fallback/additional
    try {
      const pushTitle =
        new_status === "scheduled" ? "✅ Booking Confirmed!" :
        new_status === "rescheduled" ? "🔄 Booking Rescheduled" :
        "❌ Booking Cancelled";
      const pushBody =
        new_status === "scheduled" ? `Your ${appt.service} on ${dateDisplay} at ${timeDisplay} is confirmed!` :
        new_status === "rescheduled" ? `Your ${appt.service} has been moved to ${dateDisplay} at ${timeDisplay}.` :
        `Your ${appt.service} booking on ${dateDisplay} at ${timeDisplay} has been cancelled.`;

      const pushRes = await fetch(`${SUPABASE_URL}/functions/v1/push-notify-client`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${SUPABASE_SERVICE_ROLE_KEY}`,
        },
        body: JSON.stringify({
          phone,
          title: pushTitle,
          body: pushBody,
          url: `/booking/status?phone=${encodeURIComponent(phone)}`,
        }),
      });

      const pushData = await pushRes.json();
      if (pushData.sent > 0) results.push = true;
    } catch (e) {
      console.error("Push notify error:", e);
    }

    return new Response(JSON.stringify({ sent: true, results }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("Notify error:", error);
    return new Response(JSON.stringify({ error: "Internal error" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
