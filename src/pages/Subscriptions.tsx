import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Crown, Plus, X, RefreshCw, Loader2 } from "lucide-react";
import { format } from "date-fns";

const Subscriptions = () => {
  const { user } = useAuth();
  const [subscriptions, setSubscriptions] = useState<any[]>([]);
  const [clients, setClients] = useState<any[]>([]);
  const [tiers, setTiers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [selectedClient, setSelectedClient] = useState("");
  const [selectedTier, setSelectedTier] = useState("");
  const [saving, setSaving] = useState(false);

  const fetchAll = async () => {
    if (!user) return;
    const [subsRes, clientsRes, tiersRes] = await Promise.all([
      supabase
        .from("client_subscriptions")
        .select("*, clients(name, phone), subscription_tiers(name, trims_per_month, price_per_month)")
        .order("created_at", { ascending: false }),
      supabase.from("clients").select("id, name, phone").order("name"),
      supabase.from("subscription_tiers").select("*").eq("is_active", true).order("trims_per_month"),
    ]);
    setSubscriptions(subsRes.data || []);
    setClients(clientsRes.data || []);
    setTiers(tiersRes.data || []);
    setLoading(false);
  };

  useEffect(() => { fetchAll(); }, [user]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !selectedClient || !selectedTier) return;
    setSaving(true);

    const now = new Date();
    const periodStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const periodEnd = new Date(now.getFullYear(), now.getMonth() + 1, 0);

    await supabase.from("client_subscriptions").insert({
      client_id: selectedClient,
      tier_id: selectedTier,
      user_id: user.id,
      status: "active",
      current_period_start: format(periodStart, "yyyy-MM-dd"),
      current_period_end: format(periodEnd, "yyyy-MM-dd"),
      trims_used: 0,
    });

    setShowForm(false);
    setSelectedClient("");
    setSelectedTier("");
    setSaving(false);
    fetchAll();
  };

  const resetMonth = async (subId: string) => {
    const now = new Date();
    const periodStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const periodEnd = new Date(now.getFullYear(), now.getMonth() + 1, 0);
    await supabase.from("client_subscriptions").update({
      trims_used: 0,
      current_period_start: format(periodStart, "yyyy-MM-dd"),
      current_period_end: format(periodEnd, "yyyy-MM-dd"),
    }).eq("id", subId);
    fetchAll();
  };

  const toggleStatus = async (subId: string, current: string) => {
    const newStatus = current === "active" ? "paused" : "active";
    await supabase.from("client_subscriptions").update({ status: newStatus }).eq("id", subId);
    fetchAll();
  };

  const cancelSub = async (subId: string) => {
    if (!confirm("Cancel this subscription?")) return;
    await supabase.from("client_subscriptions").update({ status: "cancelled" }).eq("id", subId);
    fetchAll();
  };

  const statusColors: Record<string, string> = {
    active: "bg-green-500/10 text-green-500",
    paused: "bg-yellow-500/10 text-yellow-500",
    cancelled: "bg-destructive/10 text-destructive",
  };

  return (
    <div className="p-6 md:p-8 space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-foreground">Subscriptions</h1>
          <p className="font-body text-sm text-muted-foreground mt-1">Manage client monthly trim plans</p>
        </div>
        <button
          onClick={() => setShowForm(!showForm)}
          className="inline-flex items-center gap-2 bg-gradient-gold text-primary-foreground px-5 py-2.5 font-body text-xs font-bold tracking-widest uppercase hover:shadow-gold transition-all"
        >
          {showForm ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
          {showForm ? "Cancel" : "New Subscription"}
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleCreate} className="bg-card border border-border p-6 grid md:grid-cols-3 gap-4">
          <div>
            <label className="font-body text-sm text-foreground block mb-1">Client *</label>
            <select
              value={selectedClient}
              onChange={(e) => setSelectedClient(e.target.value)}
              required
              className="w-full bg-input border border-border text-foreground px-4 py-2.5 font-body text-sm focus:outline-none focus:border-primary"
            >
              <option value="">Select client...</option>
              {clients.map((c) => (
                <option key={c.id} value={c.id}>{c.name} {c.phone ? `(${c.phone})` : ""}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="font-body text-sm text-foreground block mb-1">Plan *</label>
            <select
              value={selectedTier}
              onChange={(e) => setSelectedTier(e.target.value)}
              required
              className="w-full bg-input border border-border text-foreground px-4 py-2.5 font-body text-sm focus:outline-none focus:border-primary"
            >
              <option value="">Select plan...</option>
              {tiers.map((t) => (
                <option key={t.id} value={t.id}>{t.name} — {t.trims_per_month} trim{t.trims_per_month > 1 ? "s" : ""}/mo (£{t.price_per_month})</option>
              ))}
            </select>
          </div>
          <div className="flex items-end">
            <button
              type="submit"
              disabled={saving}
              className="bg-gradient-gold text-primary-foreground px-8 py-2.5 font-body text-xs font-bold tracking-widest uppercase hover:shadow-gold transition-all disabled:opacity-50 flex items-center gap-2"
            >
              {saving && <Loader2 className="w-4 h-4 animate-spin" />}
              Activate
            </button>
          </div>
        </form>
      )}

      {loading ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="w-6 h-6 animate-spin text-primary" />
        </div>
      ) : subscriptions.length === 0 ? (
        <div className="bg-card border border-border p-8 text-center">
          <Crown className="w-10 h-10 text-primary/30 mx-auto mb-3" />
          <p className="font-body text-muted-foreground">No subscriptions yet. Add a client's subscription plan to get started.</p>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
          {subscriptions.map((sub) => {
            const trimsAllowed = (sub as any).subscription_tiers?.trims_per_month || 0;
            const trimsRemaining = trimsAllowed - sub.trims_used;
            const progressPct = trimsAllowed > 0 ? (sub.trims_used / trimsAllowed) * 100 : 0;

            return (
              <div key={sub.id} className="bg-card border border-border p-5 space-y-4">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="font-display text-lg font-semibold text-foreground">
                      {(sub as any).clients?.name || "Unknown"}
                    </p>
                    <p className="font-body text-xs text-muted-foreground">
                      {(sub as any).clients?.phone || ""}
                    </p>
                  </div>
                  <span className={`px-2 py-0.5 font-body text-xs font-bold uppercase tracking-wider rounded ${statusColors[sub.status] || ""}`}>
                    {sub.status}
                  </span>
                </div>

                <div>
                  <p className="font-body text-sm text-foreground">
                    <span className="font-semibold">{(sub as any).subscription_tiers?.name}</span>
                    {" — "}£{(sub as any).subscription_tiers?.price_per_month}/mo
                  </p>
                  <p className="font-body text-xs text-muted-foreground mt-1">
                    Period: {format(new Date(sub.current_period_start), "d MMM")} — {format(new Date(sub.current_period_end), "d MMM yyyy")}
                  </p>
                </div>

                {/* Trim usage */}
                <div>
                  <div className="flex justify-between font-body text-xs mb-1">
                    <span className="text-muted-foreground">Trims used</span>
                    <span className={`font-semibold ${trimsRemaining <= 0 ? "text-destructive" : "text-primary"}`}>
                      {sub.trims_used} / {trimsAllowed}
                    </span>
                  </div>
                  <div className="w-full h-2 bg-muted rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all ${progressPct >= 100 ? "bg-destructive" : "bg-primary"}`}
                      style={{ width: `${Math.min(progressPct, 100)}%` }}
                    />
                  </div>
                  {trimsRemaining > 0 ? (
                    <p className="font-body text-xs text-primary mt-1">{trimsRemaining} trim{trimsRemaining !== 1 ? "s" : ""} remaining</p>
                  ) : (
                    <p className="font-body text-xs text-destructive mt-1">All trims used — extra bookings charged separately</p>
                  )}
                </div>

                {/* Actions */}
                {sub.status !== "cancelled" && (
                  <div className="flex items-center gap-2 pt-2 border-t border-border">
                    <button
                      onClick={() => resetMonth(sub.id)}
                      className="flex items-center gap-1 font-body text-xs text-primary hover:underline"
                      title="Reset trims for new month"
                    >
                      <RefreshCw className="w-3 h-3" /> Reset Month
                    </button>
                    <button
                      onClick={() => toggleStatus(sub.id, sub.status)}
                      className="font-body text-xs text-muted-foreground hover:text-foreground"
                    >
                      {sub.status === "active" ? "Pause" : "Activate"}
                    </button>
                    <button
                      onClick={() => cancelSub(sub.id)}
                      className="font-body text-xs text-destructive hover:underline ml-auto"
                    >
                      Cancel
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default Subscriptions;
