import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Check, Ban, BellOff, Bell, BellRing, History, RefreshCw } from "lucide-react";

interface AuditEntry {
  id: string;
  action: string;
  client_name: string | null;
  service: string | null;
  appointment_date: string | null;
  appointment_time: string | null;
  notes: string | null;
  created_at: string;
}

const ACTION_META: Record<string, { label: string; icon: any; className: string }> = {
  confirm: { label: "Confirmed", icon: Check, className: "bg-green-600/15 text-green-600 border-green-600/30" },
  reject: { label: "Rejected", icon: Ban, className: "bg-destructive/15 text-destructive border-destructive/30" },
  snooze: { label: "Snoozed", icon: BellOff, className: "bg-muted text-muted-foreground border-border" },
  unsnooze: { label: "Resumed", icon: Bell, className: "bg-primary/15 text-primary border-primary/30" },
  snooze_auto_cleared: { label: "Auto-cleared", icon: BellRing, className: "bg-amber-500/15 text-amber-600 border-amber-500/30" },
};

const formatDate = (iso: string) => {
  const d = new Date(iso);
  return d.toLocaleString("en-GB", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" });
};

const AuditLog = () => {
  const [entries, setEntries] = useState<AuditEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<"today" | "all">("today");

  const load = async () => {
    setLoading(true);
    let q = (supabase.from as any)("booking_audit_log")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(200);
    if (filter === "today") {
      const start = new Date();
      start.setHours(0, 0, 0, 0);
      q = q.gte("created_at", start.toISOString());
    }
    const { data } = await q;
    setEntries(data || []);
    setLoading(false);
  };

  useEffect(() => { load(); }, [filter]);

  const counts = entries.reduce(
    (acc, e) => { acc[e.action] = (acc[e.action] || 0) + 1; return acc; },
    {} as Record<string, number>
  );

  return (
    <div className="p-6 max-w-5xl mx-auto">
      <div className="flex items-center justify-between mb-6 gap-3 flex-wrap">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
            <History className="w-5 h-5 text-primary" />
          </div>
          <div>
            <h1 className="font-display text-2xl font-bold text-foreground">Audit Log</h1>
            <p className="font-body text-sm text-muted-foreground">Every confirm, reject and snooze action</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <div className="inline-flex rounded-md border border-border overflow-hidden">
            <button
              onClick={() => setFilter("today")}
              className={`px-3 py-1.5 font-body text-xs font-semibold transition-colors ${filter === "today" ? "bg-primary text-primary-foreground" : "bg-card text-muted-foreground hover:text-foreground"}`}
            >Today</button>
            <button
              onClick={() => setFilter("all")}
              className={`px-3 py-1.5 font-body text-xs font-semibold transition-colors ${filter === "all" ? "bg-primary text-primary-foreground" : "bg-card text-muted-foreground hover:text-foreground"}`}
            >All</button>
          </div>
          <button
            onClick={load}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-border bg-card font-body text-xs font-semibold text-muted-foreground hover:text-foreground transition-colors"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Refresh
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-5 gap-3 mb-6">
        {Object.entries(ACTION_META).map(([key, meta]) => (
          <div key={key} className={`rounded-lg border p-3 ${meta.className}`}>
            <p className="font-body text-[11px] font-semibold uppercase tracking-wider opacity-80">{meta.label}</p>
            <p className="font-display text-2xl font-bold mt-1">{counts[key] || 0}</p>
          </div>
        ))}
      </div>

      <div className="bg-card border border-border rounded-lg overflow-hidden">
        {loading ? (
          <p className="p-8 text-center font-body text-sm text-muted-foreground">Loading…</p>
        ) : entries.length === 0 ? (
          <p className="p-8 text-center font-body text-sm text-muted-foreground">No activity recorded {filter === "today" ? "today" : "yet"}.</p>
        ) : (
          <ul className="divide-y divide-border">
            {entries.map((e) => {
              const meta = ACTION_META[e.action] || { label: e.action, icon: History, className: "bg-muted text-muted-foreground border-border" };
              const Icon = meta.icon;
              const [y, m, d] = (e.appointment_date || "").split("-");
              const dateDisplay = d && m && y ? `${d}/${m}/${y}` : e.appointment_date;
              return (
                <li key={e.id} className="p-4 flex items-start gap-3">
                  <div className={`w-8 h-8 rounded-md border flex items-center justify-center flex-shrink-0 ${meta.className}`}>
                    <Icon className="w-4 h-4" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-body text-sm font-semibold text-foreground">{meta.label}</span>
                      {e.client_name && <span className="font-body text-sm text-foreground">— {e.client_name}</span>}
                      {e.service && <span className="font-body text-xs text-muted-foreground">• {e.service}</span>}
                      {e.appointment_date && (
                        <span className="font-body text-xs text-muted-foreground">• {dateDisplay}{e.appointment_time ? ` ${e.appointment_time.slice(0,5)}` : ""}</span>
                      )}
                    </div>
                    {e.notes && <p className="font-body text-xs text-muted-foreground mt-0.5">{e.notes}</p>}
                  </div>
                  <span className="font-body text-xs text-muted-foreground whitespace-nowrap ml-2">{formatDate(e.created_at)}</span>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
};

export default AuditLog;
