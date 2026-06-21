import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { createClient } from "npm:@supabase/supabase-js@2";
import { z } from "npm:zod@3.23.8";

const BodySchema = z.object({
  name: z.string().trim().min(1).max(100),
  phone: z.string().trim().min(5).max(30),
  email: z.string().trim().email().max(255),
  service: z.string().max(100).optional().nullable(),
  message: z.string().trim().min(1).max(2000),
  captchaToken: z.string().min(1, "Captcha required"),
});

async function verifyHCaptcha(token: string, secret: string): Promise<boolean> {
  try {
    const params = new URLSearchParams();
    params.append("secret", secret);
    params.append("response", token);
    const res = await fetch("https://api.hcaptcha.com/siteverify", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: params.toString(),
    });
    const data = await res.json();
    return !!data.success;
  } catch (_e) {
    return false;
  }
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }
  if (req.method !== "POST") {
    return new Response(JSON.stringify({ error: "Method not allowed" }), {
      status: 405,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  try {
    const json = await req.json();
    const parsed = BodySchema.safeParse(json);
    if (!parsed.success) {
      return new Response(
        JSON.stringify({ error: parsed.error.flatten().fieldErrors }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    const hcaptchaSecret = Deno.env.get("HCAPTCHA_SECRET_KEY");
    if (!hcaptchaSecret) {
      return new Response(JSON.stringify({ error: "Captcha not configured" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const ok = await verifyHCaptcha(parsed.data.captchaToken, hcaptchaSecret);
    if (!ok) {
      return new Response(JSON.stringify({ error: "Captcha verification failed" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, serviceKey);

    const { data: inserted, error } = await supabase
      .from("contact_messages")
      .insert({
        name: parsed.data.name,
        phone: parsed.data.phone,
        email: parsed.data.email,
        service: parsed.data.service || null,
        message: parsed.data.message,
      })
      .select()
      .single();

    if (error) {
      console.error("Insert error:", error);
      return new Response(JSON.stringify({ error: "Failed to save message" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Try to send admin notification email (non-blocking)
    try {
      await supabase.functions.invoke("send-transactional-email", {
        body: {
          templateName: "contact-admin-notify",
          recipientEmail: "bsmarter931@gmail.com",
          idempotencyKey: `contact-notify-${inserted.id}`,
          templateData: {
            name: parsed.data.name,
            phone: parsed.data.phone,
            email: parsed.data.email,
            service: parsed.data.service || "—",
            message: parsed.data.message,
          },
        },
      });
    } catch (e) {
      console.warn("Admin email notification failed (non-blocking):", e);
    }

    return new Response(JSON.stringify({ success: true }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error(e);
    return new Response(JSON.stringify({ error: "Invalid request" }), {
      status: 400,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
