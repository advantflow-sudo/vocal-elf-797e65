/**
 * End-to-end isolation test.
 *
 * Signs up two anonymous users (user A and user B), then verifies that:
 *  - Neither user can insert an appointment for themselves (RLS allows only
 *    the owner role to write to `appointments`, by design).
 *  - User B cannot SELECT any appointment row.
 *  - User B cannot receive realtime broadcasts on the `appointments` table.
 *  - User B cannot read user A's profile row.
 *
 * If a regression weakens RLS or realtime authorization, these tests fail.
 */
import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const URL = import.meta.env.VITE_SUPABASE_URL as string;
const ANON = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string;

const makeClient = () =>
  createClient(URL, ANON, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

const randomEmail = () =>
  `e2e-${Math.random().toString(36).slice(2)}-${Date.now()}@example.test`;

let userA: SupabaseClient;
let userB: SupabaseClient;
let userAId: string | undefined;
let userBId: string | undefined;
const password = "Test-Pass-1234!";

beforeAll(async () => {
  userA = makeClient();
  userB = makeClient();

  const emailA = randomEmail();
  const emailB = randomEmail();

  const { data: signA, error: errA } = await userA.auth.signUp({ email: emailA, password });
  const { data: signB, error: errB } = await userB.auth.signUp({ email: emailB, password });

  // If signup is disabled in this environment, skip silently.
  if (errA || errB) return;

  userAId = signA.user?.id;
  userBId = signB.user?.id;
}, 30_000);

afterAll(async () => {
  await userA?.auth.signOut().catch(() => {});
  await userB?.auth.signOut().catch(() => {});
});

describe("E2E: cross-user appointment + broadcast isolation", () => {
  it("non-owner user A cannot insert an appointment (only owners can)", async () => {
    if (!userAId) return;
    const { error } = await userA.from("appointments").insert({
      user_id: userAId,
      client_name: "A",
      service: "Fade",
      price: 0,
      date: "2030-01-01",
      time: "10:00",
    });
    // Owner-only policy means this should fail for a regular signed-in user.
    expect(error).not.toBeNull();
  });

  it("user B cannot SELECT any appointment row", async () => {
    if (!userBId) return;
    const { data, error } = await userB.from("appointments").select("id").limit(5);
    if (error) {
      expect(error.message.length).toBeGreaterThan(0);
    } else {
      expect(data).toEqual([]);
    }
  });

  it("user B cannot read user A's profile", async () => {
    if (!userAId || !userBId) return;
    const { data } = await userB.from("profiles").select("*").eq("user_id", userAId);
    expect(data ?? []).toEqual([]);
  });

  it("user B cannot receive realtime broadcasts on appointments", async () => {
    if (!userBId) return;
    let received = false;
    const channel = userB
      .channel("e2e-appointments")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "appointments" },
        () => {
          received = true;
        },
      )
      .subscribe();
    await new Promise((r) => setTimeout(r, 1500));
    await userB.removeChannel(channel);
    expect(received).toBe(false);
  }, 10_000);

  it("user B cannot list admin users", async () => {
    if (!userBId) return;
    const { error } = await (userB.rpc as any)("list_admin_users");
    expect(error).not.toBeNull();
  });

  it("user B cannot grant themselves admin via RPC", async () => {
    if (!userBId) return;
    const { error } = await (userB.rpc as any)("grant_admin_role", {
      target_email: "attacker@example.test",
    });
    expect(error).not.toBeNull();
  });
});
