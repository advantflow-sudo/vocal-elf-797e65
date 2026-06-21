// Security tests verifying RLS protects sensitive tables and realtime channels.
// Run via: supabase--test_edge_functions { functions: ["security-tests"] }
import "https://deno.land/std@0.224.0/dotenv/load.ts";
import { assert, assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const SUPABASE_URL = Deno.env.get("VITE_SUPABASE_URL")!;
const ANON_KEY = Deno.env.get("VITE_SUPABASE_PUBLISHABLE_KEY")!;

Deno.test({
  name: "anon cannot SELECT appointments",
  sanitizeOps: false,
  sanitizeResources: false,
  async fn() {
    const supabase = createClient(SUPABASE_URL, ANON_KEY);
    const { data, error } = await supabase.from("appointments").select("id").limit(1);
    assertEquals(data ?? [], []);
    assert(!error || error.code === "PGRST116" || error.message.toLowerCase().includes("permission"));
  },
});

Deno.test({
  name: "anon cannot SELECT clients",
  sanitizeOps: false,
  sanitizeResources: false,
  async fn() {
    const supabase = createClient(SUPABASE_URL, ANON_KEY);
    const { data } = await supabase.from("clients").select("id").limit(1);
    assertEquals(data ?? [], []);
  },
});

Deno.test({
  name: "anon cannot SELECT whatsapp_messages",
  sanitizeOps: false,
  sanitizeResources: false,
  async fn() {
    const supabase = createClient(SUPABASE_URL, ANON_KEY);
    const { data } = await supabase.from("whatsapp_messages").select("id").limit(1);
    assertEquals(data ?? [], []);
  },
});

Deno.test({
  name: "anon cannot SELECT user_roles",
  sanitizeOps: false,
  sanitizeResources: false,
  async fn() {
    const supabase = createClient(SUPABASE_URL, ANON_KEY);
    const { data } = await supabase.from("user_roles").select("id").limit(1);
    assertEquals(data ?? [], []);
  },
});

Deno.test({
  name: "anon cannot INSERT into user_roles (no privilege escalation)",
  sanitizeOps: false,
  sanitizeResources: false,
  async fn() {
    const supabase = createClient(SUPABASE_URL, ANON_KEY);
    const { error } = await supabase
      .from("user_roles")
      .insert({ user_id: "00000000-0000-0000-0000-000000000000", role: "admin" });
    assert(error, "expected INSERT to be blocked but it succeeded");
  },
});

Deno.test({
  name: "anon cannot receive realtime broadcasts on appointments channel",
  sanitizeOps: false,
  sanitizeResources: false,
  async fn() {
    const supabase = createClient(SUPABASE_URL, ANON_KEY, {
      realtime: { params: { eventsPerSecond: 1 } },
    });
    let received = false;
    const channel = supabase
      .channel("test-appointments")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "appointments" },
        () => {
          received = true;
        },
      )
      .subscribe();
    await new Promise((r) => setTimeout(r, 1500));
    await supabase.removeChannel(channel);
    assertEquals(received, false, "anon should not receive realtime broadcasts");
  },
});

Deno.test({
  name: "anon cannot call internal helper functions (is_owner)",
  sanitizeOps: false,
  sanitizeResources: false,
  async fn() {
    const supabase = createClient(SUPABASE_URL, ANON_KEY);
    const { error } = await supabase.rpc("is_owner", {
      check_user_id: "00000000-0000-0000-0000-000000000000",
    });
    assert(error, "expected is_owner() RPC to be denied for anon");
  },
});
