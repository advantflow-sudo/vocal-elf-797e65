import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

function base64UrlEncode(arr: Uint8Array): string {
  let binary = "";
  for (const byte of arr) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function base64UrlDecode(str: string): Uint8Array {
  const padding = "=".repeat((4 - (str.length % 4)) % 4);
  const base64 = str.replace(/-/g, "+").replace(/_/g, "/") + padding;
  const rawData = atob(base64);
  const arr = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; i++) arr[i] = rawData.charCodeAt(i);
  return arr;
}

function concatBuffers(...arrays: Uint8Array[]): Uint8Array {
  const totalLength = arrays.reduce((acc, a) => acc + a.length, 0);
  const result = new Uint8Array(totalLength);
  let offset = 0;
  for (const a of arrays) { result.set(a, offset); offset += a.length; }
  return result;
}

async function hkdfDerive(ikm: Uint8Array, salt: Uint8Array, info: Uint8Array, length: number): Promise<Uint8Array> {
  const key = await crypto.subtle.importKey("raw", ikm, { name: "HKDF" }, false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "HKDF", hash: "SHA-256", salt, info }, key, length * 8);
  return new Uint8Array(bits);
}

async function createVapidJwt(endpoint: string, subject: string, privateKeyJwk: JsonWebKey): Promise<string> {
  const encoder = new TextEncoder();
  const url = new URL(endpoint);
  const audience = url.origin;
  const expiration = Math.floor(Date.now() / 1000) + 12 * 3600;
  const header = base64UrlEncode(encoder.encode(JSON.stringify({ typ: "JWT", alg: "ES256" })));
  const payload = base64UrlEncode(encoder.encode(JSON.stringify({ aud: audience, exp: expiration, sub: subject })));
  const privateKey = await crypto.subtle.importKey("jwk", privateKeyJwk, { name: "ECDSA", namedCurve: "P-256" }, false, ["sign"]);
  const signingInput = encoder.encode(`${header}.${payload}`);
  const signature = new Uint8Array(await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, privateKey, signingInput));
  return `${header}.${payload}.${base64UrlEncode(signature)}`;
}

async function encryptPayload(payload: string, clientPublicKeyBase64Url: string, clientAuthBase64Url: string) {
  const encoder = new TextEncoder();
  const clientPublicKeyRaw = base64UrlDecode(clientPublicKeyBase64Url);
  const clientPublicKey = await crypto.subtle.importKey("raw", clientPublicKeyRaw, { name: "ECDH", namedCurve: "P-256" }, false, []);
  const authSecret = base64UrlDecode(clientAuthBase64Url);
  const ephemeralKeyPair = await crypto.subtle.generateKey({ name: "ECDH", namedCurve: "P-256" }, true, ["deriveBits"]);
  const ephemeralPublicKeyRaw = new Uint8Array(await crypto.subtle.exportKey("raw", ephemeralKeyPair.publicKey));
  const sharedSecret = new Uint8Array(await crypto.subtle.deriveBits({ name: "ECDH", public: clientPublicKey }, ephemeralKeyPair.privateKey, 256));
  const keyInfo = concatBuffers(encoder.encode("WebPush: info\0"), clientPublicKeyRaw, ephemeralPublicKeyRaw);
  const ikm = await hkdfDerive(sharedSecret, authSecret, keyInfo, 32);
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const cekBytes = await hkdfDerive(ikm, salt, encoder.encode("Content-Encoding: aes128gcm\0"), 16);
  const nonce = await hkdfDerive(ikm, salt, encoder.encode("Content-Encoding: nonce\0"), 12);
  const cek = await crypto.subtle.importKey("raw", cekBytes, { name: "AES-GCM" }, false, ["encrypt"]);
  const payloadBytes = encoder.encode(payload);
  const paddedPayload = concatBuffers(payloadBytes, new Uint8Array([2]));
  const encrypted = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv: nonce }, cek, paddedPayload));
  const rs = new Uint8Array(4);
  new DataView(rs.buffer).setUint32(0, 4096);
  const idlen = new Uint8Array([ephemeralPublicKeyRaw.length]);
  const body = concatBuffers(salt, rs, idlen, ephemeralPublicKeyRaw, encrypted);
  return { body };
}

async function sendPush(
  subscription: { endpoint: string; p256dh: string; auth: string },
  payloadJson: string,
  vapidPublicKeyBase64Url: string,
  vapidPrivateKeyJwk: JsonWebKey,
  subject: string
): Promise<boolean> {
  try {
    const jwt = await createVapidJwt(subscription.endpoint, subject, vapidPrivateKeyJwk);
    const { body } = await encryptPayload(payloadJson, subscription.p256dh, subscription.auth);
    const response = await fetch(subscription.endpoint, {
      method: "POST",
      headers: {
        "Authorization": `vapid t=${jwt}, k=${vapidPublicKeyBase64Url}`,
        "Content-Encoding": "aes128gcm",
        "Content-Type": "application/octet-stream",
        "TTL": "86400",
      },
      body,
    });
    if (!response.ok) {
      console.error(`Push failed (${response.status}):`, await response.text());
      return false;
    }
    return true;
  } catch (e) {
    console.error("Push send error:", e);
    return false;
  }
}

// Send push notification to a specific client by phone number
async function isAuthorizedCaller(req: Request, supabase: any): Promise<boolean> {
  const authHeader = req.headers.get("Authorization") || "";
  const token = authHeader.replace(/^Bearer\s+/i, "");
  if (!token) return false;
  if (token === Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")) return true;
  try {
    const { data: { user } } = await supabase.auth.getUser(token);
    if (!user) return false;
    const { data: isAdmin } = await supabase.rpc("has_role", { _user_id: user.id, _role: "admin" });
    return !!isAdmin;
  } catch { return false; }
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  const supabase = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);

  if (!(await isAuthorizedCaller(req, supabase))) {
    return new Response(JSON.stringify({ error: "Unauthorized" }), {
      status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  const { phone, title, body: bodyText, url } = await req.json();

  if (!phone) {
    return new Response(JSON.stringify({ error: "Phone required" }), {
      status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  const { data: vapidConfig } = await supabase
    .from("push_config")
    .select("public_key, private_key, subject")
    .limit(1)
    .single();

  if (!vapidConfig) {
    return new Response(JSON.stringify({ error: "VAPID not configured" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  const vapidPrivateKeyJwk = JSON.parse(vapidConfig.private_key) as JsonWebKey;

  // Find subscriptions matching this phone number
  const cleanPhone = phone.replace(/\D/g, "").slice(-10);
  const { data: subs } = await supabase
    .from("push_subscriptions")
    .select("endpoint, p256dh, auth, phone")
    .not("phone", "is", null);

  const matchingSubs = (subs || []).filter((s: any) => {
    if (!s.phone) return false;
    const subPhone = s.phone.replace(/\D/g, "").slice(-10);
    return subPhone === cleanPhone;
  });

  if (matchingSubs.length === 0) {
    return new Response(JSON.stringify({ sent: 0, message: "No push subscription found for this phone" }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  const payload = JSON.stringify({
    title: title || "BarberSmart",
    body: bodyText || "You have a notification",
    icon: "/pwa-192x192.png",
    badge: "/pwa-192x192.png",
    url: url || "/booking",
  });

  let sent = 0;
  for (const sub of matchingSubs) {
    const ok = await sendPush(sub, payload, vapidConfig.public_key, vapidPrivateKeyJwk, vapidConfig.subject);
    if (ok) sent++;
    else {
      await supabase.from("push_subscriptions").delete().eq("endpoint", sub.endpoint);
    }
  }

  return new Response(JSON.stringify({ sent, total: matchingSubs.length }), {
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
});
