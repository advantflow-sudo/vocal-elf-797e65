import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";

Deno.serve((req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }
  const hcaptchaSiteKey = Deno.env.get("HCAPTCHA_SITE_KEY") ?? "";
  return new Response(
    JSON.stringify({ hcaptchaSiteKey }),
    { headers: { ...corsHeaders, "Content-Type": "application/json" } },
  );
});
