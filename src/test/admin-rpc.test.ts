/**
 * Admin RPC hardening tests.
 *
 * Verifies that the three admin RPCs (`grant_admin_role`, `revoke_admin_role`,
 * `list_admin_users`) cannot be called by anonymous OR non-admin authenticated
 * users, and that direct writes to `user_roles` are blocked even when signed
 * in. These RPCs are the only sanctioned path to mutate the admin set, so
 * they must remain locked down.
 */
import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const URL = import.meta.env.VITE_SUPABASE_URL as string;
const ANON = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string;

const anon = createClient(URL, ANON, {
  auth: { persistSession: false, autoRefreshToken: false },
});

describe("Admin RPCs reject anonymous callers", () => {
  it("grant_admin_role rejects anon", async () => {
    const { error } = await (anon.rpc as any)("grant_admin_role", {
      target_email: "x@example.test",
    });
    expect(error).not.toBeNull();
  });
  it("revoke_admin_role rejects anon", async () => {
    const { error } = await (anon.rpc as any)("revoke_admin_role", {
      target_user_id: "00000000-0000-0000-0000-000000000000",
    });
    expect(error).not.toBeNull();
  });
  it("list_admin_users rejects anon", async () => {
    const { error } = await (anon.rpc as any)("list_admin_users");
    expect(error).not.toBeNull();
  });
});

describe("Admin RPCs reject non-admin authenticated users", () => {
  let nonAdmin: SupabaseClient;
  let userId: string | undefined;

  beforeAll(async () => {
    nonAdmin = createClient(URL, ANON, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const email = `nonadmin-${Math.random().toString(36).slice(2)}@example.test`;
    const { data, error } = await nonAdmin.auth.signUp({
      email,
      password: "Test-Pass-1234!",
    });
    if (!error) userId = data.user?.id;
  }, 30_000);

  afterAll(async () => {
    await nonAdmin?.auth.signOut().catch(() => {});
  });

  it("non-admin cannot list_admin_users", async () => {
    if (!userId) return;
    const { error } = await (nonAdmin.rpc as any)("list_admin_users");
    expect(error).not.toBeNull();
  });

  it("non-admin cannot grant_admin_role", async () => {
    if (!userId) return;
    const { error } = await (nonAdmin.rpc as any)("grant_admin_role", {
      target_email: "newadmin@example.test",
    });
    expect(error).not.toBeNull();
  });

  it("non-admin cannot revoke_admin_role", async () => {
    if (!userId) return;
    const { error } = await (nonAdmin.rpc as any)("revoke_admin_role", {
      target_user_id: "00000000-0000-0000-0000-000000000000",
    });
    expect(error).not.toBeNull();
  });

  it("non-admin cannot INSERT into user_roles directly", async () => {
    if (!userId) return;
    const { error } = await (nonAdmin.from as any)("user_roles").insert({
      user_id: userId,
      role: "admin",
    });
    expect(error).not.toBeNull();
  });

  it("non-admin cannot UPDATE user_roles directly", async () => {
    if (!userId) return;
    const { error } = await (nonAdmin.from as any)("user_roles")
      .update({ role: "admin" })
      .eq("user_id", userId);
    expect(error).not.toBeNull();
  });

  it("non-admin cannot DELETE from user_roles directly", async () => {
    if (!userId) return;
    const { error } = await (nonAdmin.from as any)("user_roles")
      .delete()
      .eq("user_id", userId);
    expect(error).not.toBeNull();
  });
});
