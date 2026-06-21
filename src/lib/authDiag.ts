import { supabase } from "@/integrations/supabase/client";

export type AuthDiagEntry = {
  ts: string;
  event: string;
  details: Record<string, unknown>;
};

const KEY = "auth_diag_log";
const MAX = 25;

export function readAuthDiag(): AuthDiagEntry[] {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as AuthDiagEntry[]) : [];
  } catch {
    return [];
  }
}

export function clearAuthDiag() {
  try { localStorage.removeItem(KEY); } catch { /* ignore */ }
}

/**
 * Logs an auth diagnostic event both to localStorage (visible in UI panel)
 * and to Supabase security_audit_log via the log_auth_diagnostic RPC.
 */
export async function logAuthDiag(event: string, details: Record<string, unknown> = {}) {
  const entry: AuthDiagEntry = { ts: new Date().toISOString(), event, details };
  try {
    const cur = readAuthDiag();
    cur.unshift(entry);
    localStorage.setItem(KEY, JSON.stringify(cur.slice(0, MAX)));
  } catch { /* ignore */ }

  // Console for quick mobile/desktop inspection
  // eslint-disable-next-line no-console
  console.info("[auth-diag]", event, details);

  // Best-effort server-side log; ignore failures
  try {
    await supabase.rpc("log_auth_diagnostic", {
      _event_type: event,
      _details: details as any,
    });
  } catch { /* ignore */ }
}
