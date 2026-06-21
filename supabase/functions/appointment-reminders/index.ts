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

  const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
  const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const WHATSAPP_ACCESS_TOKEN = Deno.env.get("WHATSAPP_ACCESS_TOKEN");
  const WHATSAPP_PHONE_NUMBER_ID = Deno.env.get("WHATSAPP_PHONE_NUMBER_ID");

  if (!WHATSAPP_ACCESS_TOKEN || !WHATSAPP_PHONE_NUMBER_ID) {
    return new Response(JSON.stringify({ error: "WhatsApp not configured" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

  // Find appointments scheduled for tomorrow that haven't had a reminder sent
  const now = new Date();
  const tomorrow = new Date(now);
  tomorrow.setDate(tomorrow.getDate() + 1);
  const tomorrowStr = tomorrow.toISOString().split("T")[0];

  const { data: appointments, error } = await supabase
    .from("appointments")
    .select("id, client_name, service, date, time, price, notes")
    .eq("date", tomorrowStr)
    .eq("status", "scheduled")
    .eq("reminder_sent", false);

  if (error) {
    console.error("Query error:", error);
    return new Response(JSON.stringify({ error: "DB error" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  let sent = 0;
  let skipped = 0;

  for (const appt of appointments || []) {
    // Extract phone from notes (format: "Tel: XXXXXXXXXXX")
    const phoneMatch = appt.notes?.match(/Tel:\s*(\+?\d[\d\s\-()]+)/);
    if (!phoneMatch) {
      console.log(`No phone for appointment ${appt.id} (${appt.client_name}), skipping`);
      skipped++;
      continue;
    }

    let phone = phoneMatch[1].replace(/\D/g, "");
    if (phone.length <= 11 && !phone.startsWith("55")) {
      phone = "55" + phone;
    }

    const [year, month, day] = appt.date.split("-");
    const dateDisplay = `${day}/${month}/${year}`;

    const reminderMsg = `⏰ *Lembrete de agendamento!*\n\nOlá ${appt.client_name}! Passando para lembrar do seu horário amanhã na BarberSmart:\n\n✂️ *Serviço:* ${appt.service}\n📅 *Data:* ${dateDisplay}\n🕐 *Horário:* ${appt.time?.slice(0, 5)}\n💰 *Valor:* R$${Number(appt.price).toFixed(0)}\n\nCaso precise cancelar ou reagendar, responda esta mensagem. Até amanhã! 💈`;

    try {
      const waRes = await fetch(
        `https://graph.facebook.com/v21.0/${WHATSAPP_PHONE_NUMBER_ID}/messages`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${WHATSAPP_ACCESS_TOKEN}`,
          },
          body: JSON.stringify({
            messaging_product: "whatsapp",
            to: phone,
            type: "text",
            text: { body: reminderMsg },
          }),
        }
      );

      if (!waRes.ok) {
        const err = await waRes.json();
        console.error(`WhatsApp error for ${appt.client_name}:`, JSON.stringify(err));
      } else {
        // Mark reminder as sent
        await supabase
          .from("appointments")
          .update({ reminder_sent: true } as any)
          .eq("id", appt.id);

        // Save to message history
        await supabase.from("whatsapp_messages").insert({
          phone_number: phone,
          direction: "outgoing",
          message: reminderMsg,
        });

        sent++;
        console.log(`Reminder sent to ${appt.client_name} (${phone})`);
      }
    } catch (e) {
      console.error(`Failed to send reminder to ${appt.client_name}:`, e);
    }
  }

  return new Response(
    JSON.stringify({
      status: "ok",
      total: (appointments || []).length,
      sent,
      skipped,
    }),
    { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
  );
});
