import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

// ─── Base64URL helpers ───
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

// ─── HKDF derive helper ───
async function hkdfDerive(ikm: Uint8Array, salt: Uint8Array, info: Uint8Array, length: number): Promise<Uint8Array> {
  const key = await crypto.subtle.importKey("raw", ikm, { name: "HKDF" }, false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits(
    { name: "HKDF", hash: "SHA-256", salt, info },
    key,
    length * 8
  );
  return new Uint8Array(bits);
}

// ─── Create VAPID JWT ───
async function createVapidJwt(
  endpoint: string,
  subject: string,
  privateKeyJwk: JsonWebKey
): Promise<string> {
  const encoder = new TextEncoder();
  const url = new URL(endpoint);
  const audience = url.origin;
  const expiration = Math.floor(Date.now() / 1000) + 12 * 3600;

  const header = base64UrlEncode(encoder.encode(JSON.stringify({ typ: "JWT", alg: "ES256" })));
  const payload = base64UrlEncode(encoder.encode(JSON.stringify({ aud: audience, exp: expiration, sub: subject })));

  const privateKey = await crypto.subtle.importKey(
    "jwk", privateKeyJwk,
    { name: "ECDSA", namedCurve: "P-256" },
    false, ["sign"]
  );

  const signingInput = encoder.encode(`${header}.${payload}`);
  const signature = new Uint8Array(
    await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, privateKey, signingInput)
  );

  return `${header}.${payload}.${base64UrlEncode(signature)}`;
}

// ─── Encrypt push payload (RFC 8291 aes128gcm) ───
async function encryptPayload(
  payload: string,
  clientPublicKeyBase64Url: string,
  clientAuthBase64Url: string
): Promise<{ body: Uint8Array; ephemeralPublicKey: Uint8Array }> {
  const encoder = new TextEncoder();

  // Import client (subscription) public key
  const clientPublicKeyRaw = base64UrlDecode(clientPublicKeyBase64Url);
  const clientPublicKey = await crypto.subtle.importKey(
    "raw", clientPublicKeyRaw,
    { name: "ECDH", namedCurve: "P-256" },
    false, []
  );

  const authSecret = base64UrlDecode(clientAuthBase64Url);

  // Generate ephemeral ECDH key pair
  const ephemeralKeyPair = await crypto.subtle.generateKey(
    { name: "ECDH", namedCurve: "P-256" },
    true, ["deriveBits"]
  );
  const ephemeralPublicKeyRaw = new Uint8Array(
    await crypto.subtle.exportKey("raw", ephemeralKeyPair.publicKey)
  );

  // ECDH shared secret
  const sharedSecret = new Uint8Array(
    await crypto.subtle.deriveBits(
      { name: "ECDH", public: clientPublicKey },
      ephemeralKeyPair.privateKey,
      256
    )
  );

  // Derive IKM: HKDF(salt=authSecret, ikm=sharedSecret, info="WebPush: info\0"+client_pub+server_pub, 32)
  const keyInfo = concatBuffers(
    encoder.encode("WebPush: info\0"),
    clientPublicKeyRaw,
    ephemeralPublicKeyRaw
  );
  const ikm = await hkdfDerive(sharedSecret, authSecret, keyInfo, 32);

  // Generate 16-byte salt
  const salt = crypto.getRandomValues(new Uint8Array(16));

  // Derive content encryption key (16 bytes) and nonce (12 bytes)
  const cekBytes = await hkdfDerive(ikm, salt, encoder.encode("Content-Encoding: aes128gcm\0"), 16);
  const nonce = await hkdfDerive(ikm, salt, encoder.encode("Content-Encoding: nonce\0"), 12);

  const cek = await crypto.subtle.importKey("raw", cekBytes, { name: "AES-GCM" }, false, ["encrypt"]);

  // Pad payload (aes128gcm: append delimiter byte 0x02)
  const payloadBytes = encoder.encode(payload);
  const paddedPayload = concatBuffers(payloadBytes, new Uint8Array([2]));

  // Encrypt
  const encrypted = new Uint8Array(
    await crypto.subtle.encrypt({ name: "AES-GCM", iv: nonce }, cek, paddedPayload)
  );

  // Build aes128gcm header: salt(16) + rs(4, uint32=4096) + idlen(1) + keyid(ephemeral_pub)
  const rs = new Uint8Array(4);
  new DataView(rs.buffer).setUint32(0, 4096);
  const idlen = new Uint8Array([ephemeralPublicKeyRaw.length]);

  const body = concatBuffers(salt, rs, idlen, ephemeralPublicKeyRaw, encrypted);

  return { body, ephemeralPublicKey: ephemeralPublicKeyRaw };
}

// ─── Send push notification ───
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
      const text = await response.text();
      console.error(`Push failed (${response.status}):`, text);
      return false;
    }
    return true;
  } catch (e) {
    console.error("Push send error:", e);
    return false;
  }
}

// ─── Main handler ───
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  const supabase = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
  );

  // Load VAPID config
  const { data: vapidConfig } = await supabase
    .from("push_config")
    .select("public_key, private_key, subject")
    .limit(1)
    .single();

  if (!vapidConfig) {
    return new Response(
      JSON.stringify({ error: "VAPID keys not configured" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }

  const vapidPrivateKeyJwk = JSON.parse(vapidConfig.private_key) as JsonWebKey;

  // Find tomorrow's scheduled appointments
  const now = new Date();
  const tomorrow = new Date(now);
  tomorrow.setDate(tomorrow.getDate() + 1);
  const tomorrowStr = tomorrow.toISOString().split("T")[0];

  const { data: appointments, error: apptError } = await supabase
    .from("appointments")
    .select("id, client_name, service, date, time, price, notes")
    .eq("date", tomorrowStr)
    .eq("status", "scheduled");

  if (apptError) {
    console.error("Appointments query error:", apptError);
    return new Response(
      JSON.stringify({ error: "DB error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }

  // Get all push subscriptions
  const { data: subscriptions } = await supabase
    .from("push_subscriptions")
    .select("endpoint, p256dh, auth, phone, client_name");

  if (!subscriptions || subscriptions.length === 0) {
    return new Response(
      JSON.stringify({ status: "ok", message: "No push subscriptions", sent: 0 }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }

  let sent = 0;
  let failed = 0;

  for (const appt of appointments || []) {
    // Extract phone from appointment notes
    const phoneMatch = appt.notes?.match(/Tel:\s*(\+?\d[\d\s\-()]+)/);
    let apptPhone = phoneMatch ? phoneMatch[1].replace(/\D/g, "") : null;
    if (apptPhone && apptPhone.length <= 11 && !apptPhone.startsWith("55")) {
      apptPhone = "55" + apptPhone;
    }

    // Find matching push subscriptions by phone
    const matchingSubs = subscriptions.filter((sub) => {
      if (!sub.phone || !apptPhone) return false;
      const subPhone = sub.phone.replace(/\D/g, "");
      return subPhone === apptPhone || subPhone.endsWith(apptPhone) || apptPhone.endsWith(subPhone);
    });

    if (matchingSubs.length === 0) continue;

    const [year, month, day] = appt.date.split("-");
    const dateDisplay = `${day}/${month}/${year}`;

    const notificationPayload = JSON.stringify({
      title: "⏰ Appointment Reminder",
      body: `Hi ${appt.client_name}! Your ${appt.service} is tomorrow at ${appt.time?.slice(0, 5)} (${dateDisplay}). See you at BarberSmart! ✂️`,
      icon: "/pwa-192x192.png",
      badge: "/pwa-192x192.png",
      url: "/booking",
    });

    for (const sub of matchingSubs) {
      const success = await sendPush(
        { endpoint: sub.endpoint, p256dh: sub.p256dh, auth: sub.auth },
        notificationPayload,
        vapidConfig.public_key,
        vapidPrivateKeyJwk,
        vapidConfig.subject
      );

      if (success) {
        sent++;
        console.log(`Push sent to ${appt.client_name} (${sub.phone})`);
      } else {
        failed++;
        // Remove expired subscriptions (410 Gone)
        await supabase.from("push_subscriptions").delete().eq("endpoint", sub.endpoint);
      }
    }
  }

  return new Response(
    JSON.stringify({
      status: "ok",
      appointments: (appointments || []).length,
      push_sent: sent,
      push_failed: failed,
    }),
    { headers: { ...corsHeaders, "Content-Type": "application/json" } }
  );
});
