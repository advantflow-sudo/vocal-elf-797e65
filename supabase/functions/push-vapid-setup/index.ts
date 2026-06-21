import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

function uint8ArrayToBase64Url(arr: Uint8Array): string {
  let binary = "";
  for (const byte of arr) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  const supabase = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
  );

  // Check if VAPID keys already exist
  const { data: existing } = await supabase
    .from("push_config")
    .select("public_key")
    .limit(1)
    .single();

  if (existing) {
    return new Response(
      JSON.stringify({ public_key: existing.public_key, message: "Already configured" }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }

  // Generate ECDSA P-256 key pair for VAPID
  const keyPair = await crypto.subtle.generateKey(
    { name: "ECDSA", namedCurve: "P-256" },
    true,
    ["sign", "verify"]
  );

  // Export public key as raw (65 bytes uncompressed point)
  const publicKeyRaw = new Uint8Array(
    await crypto.subtle.exportKey("raw", keyPair.publicKey)
  );
  const publicKeyBase64Url = uint8ArrayToBase64Url(publicKeyRaw);

  // Export private key as JWK (for crypto.subtle.importKey later)
  const privateKeyJwk = await crypto.subtle.exportKey("jwk", keyPair.privateKey);

  // Store in DB
  const { error } = await supabase.from("push_config").insert({
    public_key: publicKeyBase64Url,
    private_key: JSON.stringify(privateKeyJwk),
  });

  if (error) {
    console.error("Failed to store VAPID keys:", error);
    return new Response(
      JSON.stringify({ error: "Failed to store keys" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }

  return new Response(
    JSON.stringify({ public_key: publicKeyBase64Url, message: "VAPID keys generated and stored" }),
    { headers: { ...corsHeaders, "Content-Type": "application/json" } }
  );
});
