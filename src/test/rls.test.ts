/**
 * RLS Policy Regression Tests
 *
 * These tests use the anonymous (publishable) Supabase client to verify that
 * Row-Level Security blocks unauthenticated reads/writes on protected tables
 * and that the security-definer role helpers (`has_role` / `is_owner`) and the
 * admin-only RPCs reject calls from anonymous users.
 *
 * If any test fails it means a security regression has been introduced.
 */
import { describe, it, expect } from "vitest";
import { createClient } from "@supabase/supabase-js";

const URL = import.meta.env.VITE_SUPABASE_URL as string;
const ANON = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string;

const anon = createClient(URL, ANON, {
  auth: { persistSession: false, autoRefreshToken: false },
});

/** A protected select must return zero rows OR a permission/RLS error. */
const expectProtected = async (table: string) => {
  const { data, error } = await (anon.from as any)(table).select("*").limit(1);
  if (error) {
    // Permission denied / RLS error is acceptable
    expect(error.message.length).toBeGreaterThan(0);
    return;
  }
  expect(data).toEqual([]);
};

describe("RLS: owner-only tables block anonymous reads", () => {
  const tables = [
    "appointments",
    "clients",
    "booking_audit_log",
    "driver_booking_audit_log",
    "loyalty_redemptions",
    "loyalty_rewards",
    "quick_reply_templates",
    "client_subscriptions",
    "payments",
    "subscriptions",
    "push_config",
    "push_subscriptions",
    "whatsapp_messages",
    "profiles",
    "user_roles",
  ];

  for (const t of tables) {
    it(`anon cannot read ${t}`, async () => {
      await expectProtected(t);
    });
  }
});

describe("RLS: owner-only tables block anonymous writes", () => {
  it("anon cannot insert an appointment", async () => {
    const { error } = await (anon.from as any)("appointments").insert({
      user_id: "00000000-0000-0000-0000-000000000000",
      client_name: "Hacker",
      service: "Fade",
      price: 0,
      date: "2030-01-01",
      time: "10:00",
    });
    expect(error).not.toBeNull();
  });

  it("anon cannot insert a client", async () => {
    const { error } = await (anon.from as any)("clients").insert({
      user_id: "00000000-0000-0000-0000-000000000000",
      name: "Hacker",
    });
    expect(error).not.toBeNull();
  });

  it("anon cannot insert a driver audit row", async () => {
    const { error } = await (anon.from as any)("driver_booking_audit_log").insert({
      booking_id: "x",
      new_status: "Complete",
      action: "status_change",
      user_id: "00000000-0000-0000-0000-000000000000",
    });
    expect(error).not.toBeNull();
  });

  it("anon cannot grant themselves an admin role", async () => {
    const { error } = await (anon.from as any)("user_roles").insert({
      user_id: "00000000-0000-0000-0000-000000000000",
      role: "admin",
    });
    expect(error).not.toBeNull();
  });
});

describe("RLS: role helper RPCs reject anonymous callers", () => {
  it("anon cannot execute has_role", async () => {
    const { data, error } = await (anon.rpc as any)("has_role", {
      _user_id: "00000000-0000-0000-0000-000000000000",
      _role: "admin",
    });
    // Either an explicit permission error or a non-true result is acceptable;
    // we must never see `true` for a random uuid from an anon client.
    if (!error) expect(data).not.toBe(true);
    else expect(error.message.length).toBeGreaterThan(0);
  });

  it("anon cannot execute is_owner", async () => {
    const { data, error } = await (anon.rpc as any)("is_owner", {
      check_user_id: "00000000-0000-0000-0000-000000000000",
    });
    if (!error) expect(data).not.toBe(true);
    else expect(error.message.length).toBeGreaterThan(0);
  });

  it("anon cannot grant_admin_role", async () => {
    const { error } = await (anon.rpc as any)("grant_admin_role", {
      target_email: "attacker@example.com",
    });
    expect(error).not.toBeNull();
  });

  it("anon cannot revoke_admin_role", async () => {
    const { error } = await (anon.rpc as any)("revoke_admin_role", {
      target_user_id: "00000000-0000-0000-0000-000000000000",
    });
    expect(error).not.toBeNull();
  });

  it("anon cannot list_admin_users", async () => {
    const { error } = await (anon.rpc as any)("list_admin_users");
    expect(error).not.toBeNull();
  });
});

describe("RLS: subscription_tiers is intentionally public-readable", () => {
  it("anon can read active tiers", async () => {
    const { data, error } = await anon.from("subscription_tiers").select("*").limit(5);
    expect(error).toBeNull();
    expect(Array.isArray(data)).toBe(true);
  });
});
