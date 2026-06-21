import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Award, Gift, Plus, Trash2, Star, TrendingUp, Users } from "lucide-react";
import { toast } from "sonner";

type Client = {
  id: string;
  name: string;
  phone: string | null;
  visit_count: number;
  loyalty_points: number;
  last_visit_date: string | null;
};

type Reward = {
  id: string;
  name: string;
  description: string | null;
  points_required: number;
  discount_percent: number;
  is_active: boolean;
};

const LOYALTY_TIERS = [
  { name: "Bronze", min: 0, color: "text-amber-700", bg: "bg-amber-700/10" },
  { name: "Silver", min: 5, color: "text-gray-400", bg: "bg-gray-400/10" },
  { name: "Gold", min: 15, color: "text-primary", bg: "bg-primary/10" },
  { name: "Platinum", min: 30, color: "text-blue-400", bg: "bg-blue-400/10" },
];

const getTier = (visits: number) => {
  return [...LOYALTY_TIERS].reverse().find((t) => visits >= t.min) || LOYALTY_TIERS[0];
};

const Loyalty = () => {
  const { user } = useAuth();
  const [clients, setClients] = useState<Client[]>([]);
  const [rewards, setRewards] = useState<Reward[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<"clients" | "rewards">("clients");
  const [search, setSearch] = useState("");

  // New reward form
  const [newRewardName, setNewRewardName] = useState("");
  const [newRewardDesc, setNewRewardDesc] = useState("");
  const [newRewardPoints, setNewRewardPoints] = useState(10);
  const [newRewardDiscount, setNewRewardDiscount] = useState(10);

  useEffect(() => {
    if (!user) return;
    fetchData();
  }, [user]);

  const fetchData = async () => {
    const [clientsRes, rewardsRes] = await Promise.all([
      supabase
        .from("clients")
        .select("id, name, phone, visit_count, loyalty_points, last_visit_date")
        .order("loyalty_points", { ascending: false }),
      supabase
        .from("loyalty_rewards")
        .select("*")
        .order("points_required"),
    ]);
    setClients((clientsRes.data as Client[]) || []);
    setRewards((rewardsRes.data as Reward[]) || []);
    setLoading(false);
  };

  const addPoints = async (clientId: string, points: number) => {
    const client = clients.find((c) => c.id === clientId);
    if (!client) return;
    const newPoints = client.loyalty_points + points;
    const newVisits = client.visit_count + 1;
    await supabase
      .from("clients")
      .update({
        loyalty_points: newPoints,
        visit_count: newVisits,
        last_visit_date: new Date().toISOString().split("T")[0],
      } as any)
      .eq("id", clientId);
    setClients((prev) =>
      prev.map((c) =>
        c.id === clientId
          ? { ...c, loyalty_points: newPoints, visit_count: newVisits, last_visit_date: new Date().toISOString().split("T")[0] }
          : c
      )
    );
    toast.success(`+${points} points for ${client.name}!`);
  };

  const redeemReward = async (clientId: string, reward: Reward) => {
    const client = clients.find((c) => c.id === clientId);
    if (!client || client.loyalty_points < reward.points_required) {
      toast.error("Not enough points");
      return;
    }
    const newPoints = client.loyalty_points - reward.points_required;
    await Promise.all([
      supabase.from("clients").update({ loyalty_points: newPoints } as any).eq("id", clientId),
      supabase.from("loyalty_redemptions").insert({
        user_id: user!.id,
        client_id: clientId,
        reward_id: reward.id,
        points_used: reward.points_required,
      } as any),
    ]);
    setClients((prev) =>
      prev.map((c) => (c.id === clientId ? { ...c, loyalty_points: newPoints } : c))
    );
    toast.success(`${reward.name} redeemed for ${client.name}! (${reward.discount_percent}% off)`);
  };

  const addReward = async () => {
    if (!newRewardName.trim() || !user) return;
    const { data, error } = await supabase
      .from("loyalty_rewards")
      .insert({
        user_id: user.id,
        name: newRewardName.trim(),
        description: newRewardDesc.trim() || null,
        points_required: newRewardPoints,
        discount_percent: newRewardDiscount,
      } as any)
      .select()
      .single();
    if (error) { toast.error("Failed to add reward"); return; }
    setRewards([...rewards, data as Reward]);
    setNewRewardName("");
    setNewRewardDesc("");
    setNewRewardPoints(10);
    setNewRewardDiscount(10);
    toast.success("Reward created!");
  };

  const deleteReward = async (id: string) => {
    if (!confirm("Delete this reward?")) return;
    await supabase.from("loyalty_rewards").delete().eq("id", id);
    setRewards((prev) => prev.filter((r) => r.id !== id));
    toast.success("Reward deleted");
  };

  const filteredClients = clients.filter((c) =>
    c.name.toLowerCase().includes(search.toLowerCase()) ||
    c.phone?.includes(search)
  );

  const totalPoints = clients.reduce((sum, c) => sum + c.loyalty_points, 0);
  const totalVisits = clients.reduce((sum, c) => sum + c.visit_count, 0);
  const loyalClients = clients.filter((c) => c.visit_count >= 5).length;

  if (loading) {
    return <div className="p-8"><p className="font-body text-muted-foreground">Loading...</p></div>;
  }

  return (
    <div className="p-6 md:p-8 space-y-8">
      <div>
        <h1 className="font-display text-3xl font-bold text-foreground">Loyalty Program</h1>
        <p className="font-body text-muted-foreground mt-1">Track visits and reward your best customers</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4">
        <div className="bg-card border border-border p-5">
          <Users className="w-5 h-5 text-primary mb-2" />
          <p className="font-display text-2xl font-bold text-foreground">{loyalClients}</p>
          <p className="font-body text-xs text-muted-foreground uppercase tracking-wider mt-1">Loyal Clients (5+)</p>
        </div>
        <div className="bg-card border border-border p-5">
          <TrendingUp className="w-5 h-5 text-primary mb-2" />
          <p className="font-display text-2xl font-bold text-foreground">{totalVisits}</p>
          <p className="font-body text-xs text-muted-foreground uppercase tracking-wider mt-1">Total Visits</p>
        </div>
        <div className="bg-card border border-border p-5">
          <Star className="w-5 h-5 text-primary mb-2" />
          <p className="font-display text-2xl font-bold text-foreground">{totalPoints}</p>
          <p className="font-body text-xs text-muted-foreground uppercase tracking-wider mt-1">Points in Circulation</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 border-b border-border">
        <button
          onClick={() => setTab("clients")}
          className={`px-4 py-2.5 font-body text-sm transition-colors ${
            tab === "clients" ? "text-primary border-b-2 border-primary font-semibold" : "text-muted-foreground hover:text-foreground"
          }`}
        >
          Clients & Points
        </button>
        <button
          onClick={() => setTab("rewards")}
          className={`px-4 py-2.5 font-body text-sm transition-colors ${
            tab === "rewards" ? "text-primary border-b-2 border-primary font-semibold" : "text-muted-foreground hover:text-foreground"
          }`}
        >
          Rewards
        </button>
      </div>

      {tab === "clients" && (
        <div className="space-y-4">
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search clients..."
            className="w-full bg-input border border-border text-foreground px-4 py-2.5 font-body text-sm focus:outline-none focus:border-primary"
          />

          {filteredClients.length === 0 ? (
            <div className="bg-card border border-border p-8 text-center">
              <Award className="w-8 h-8 text-muted-foreground mx-auto mb-3" />
              <p className="font-body text-muted-foreground">No clients yet. Add clients from the Clients page first.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredClients.map((client) => {
                const tier = getTier(client.visit_count);
                return (
                  <div key={client.id} className="bg-card border border-border p-5">
                    <div className="flex items-center justify-between gap-4 flex-wrap">
                      <div className="flex items-center gap-4">
                        <div className={`w-10 h-10 rounded-full flex items-center justify-center ${tier.bg}`}>
                          <Award className={`w-5 h-5 ${tier.color}`} />
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <p className="font-body font-semibold text-foreground">{client.name}</p>
                            <span className={`font-body text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 ${tier.bg} ${tier.color}`}>
                              {tier.name}
                            </span>
                          </div>
                          <p className="font-body text-sm text-muted-foreground">
                            {client.visit_count} visits • {client.loyalty_points} pts
                            {client.last_visit_date && ` • Last: ${client.last_visit_date}`}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <button
                          onClick={() => addPoints(client.id, 1)}
                          className="font-body text-xs bg-primary/10 text-primary px-3 py-1.5 font-semibold uppercase tracking-wider hover:bg-primary/20 transition-colors"
                        >
                          +1 Visit
                        </button>
                        <button
                          onClick={() => addPoints(client.id, 5)}
                          className="font-body text-xs bg-primary/10 text-primary px-3 py-1.5 font-semibold uppercase tracking-wider hover:bg-primary/20 transition-colors"
                        >
                          +5 Bonus
                        </button>
                        {rewards.filter((r) => r.is_active && client.loyalty_points >= r.points_required).length > 0 && (
                          <div className="relative group">
                            <button className="font-body text-xs bg-green-500/10 text-green-500 px-3 py-1.5 font-semibold uppercase tracking-wider hover:bg-green-500/20 transition-colors flex items-center gap-1">
                              <Gift className="w-3 h-3" /> Redeem
                            </button>
                            <div className="absolute right-0 top-full mt-1 bg-card border border-border shadow-lg z-10 min-w-[200px] hidden group-hover:block">
                              {rewards
                                .filter((r) => r.is_active && client.loyalty_points >= r.points_required)
                                .map((r) => (
                                  <button
                                    key={r.id}
                                    onClick={() => redeemReward(client.id, r)}
                                    className="w-full text-left px-4 py-2.5 font-body text-sm text-foreground hover:bg-muted/50 transition-colors"
                                  >
                                    <p className="font-semibold">{r.name}</p>
                                    <p className="text-xs text-muted-foreground">{r.points_required} pts • {r.discount_percent}% off</p>
                                  </button>
                                ))}
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {tab === "rewards" && (
        <div className="space-y-6">
          {/* Existing rewards */}
          {rewards.length === 0 ? (
            <div className="bg-card border border-border p-8 text-center">
              <Gift className="w-8 h-8 text-muted-foreground mx-auto mb-3" />
              <p className="font-body text-muted-foreground">No rewards created yet. Add one below!</p>
            </div>
          ) : (
            <div className="space-y-3">
              {rewards.map((r) => (
                <div key={r.id} className="bg-card border border-border p-5 flex items-center justify-between gap-4">
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 bg-primary/10 rounded-full flex items-center justify-center">
                      <Gift className="w-5 h-5 text-primary" />
                    </div>
                    <div>
                      <p className="font-body font-semibold text-foreground">{r.name}</p>
                      <p className="font-body text-sm text-muted-foreground">
                        {r.points_required} points → {r.discount_percent}% discount
                        {r.description && ` • ${r.description}`}
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={() => deleteReward(r.id)}
                    className="p-1.5 hover:bg-destructive/10 text-muted-foreground hover:text-destructive transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          )}

          {/* Add new reward */}
          <div className="bg-card border border-border p-5 space-y-3">
            <p className="font-body text-sm font-semibold text-foreground">Create New Reward</p>
            <div className="grid md:grid-cols-2 gap-3">
              <div>
                <label className="font-body text-xs text-muted-foreground block mb-1">Reward Name</label>
                <input
                  value={newRewardName}
                  onChange={(e) => setNewRewardName(e.target.value)}
                  className="w-full bg-input border border-border text-foreground px-3 py-2 font-body text-sm focus:outline-none focus:border-primary"
                  placeholder="e.g. Free Beard Trim"
                />
              </div>
              <div>
                <label className="font-body text-xs text-muted-foreground block mb-1">Description (optional)</label>
                <input
                  value={newRewardDesc}
                  onChange={(e) => setNewRewardDesc(e.target.value)}
                  className="w-full bg-input border border-border text-foreground px-3 py-2 font-body text-sm focus:outline-none focus:border-primary"
                  placeholder="e.g. After 10 visits"
                />
              </div>
              <div>
                <label className="font-body text-xs text-muted-foreground block mb-1">Points Required</label>
                <input
                  type="number"
                  value={newRewardPoints}
                  onChange={(e) => setNewRewardPoints(Number(e.target.value))}
                  min={1}
                  className="w-full bg-input border border-border text-foreground px-3 py-2 font-body text-sm focus:outline-none focus:border-primary"
                />
              </div>
              <div>
                <label className="font-body text-xs text-muted-foreground block mb-1">Discount %</label>
                <input
                  type="number"
                  value={newRewardDiscount}
                  onChange={(e) => setNewRewardDiscount(Number(e.target.value))}
                  min={1}
                  max={100}
                  className="w-full bg-input border border-border text-foreground px-3 py-2 font-body text-sm focus:outline-none focus:border-primary"
                />
              </div>
            </div>
            <button
              onClick={addReward}
              disabled={!newRewardName.trim()}
              className="inline-flex items-center gap-2 bg-gradient-gold text-primary-foreground px-5 py-2.5 font-body text-xs font-bold tracking-widest uppercase hover:shadow-gold transition-all disabled:opacity-50"
            >
              <Plus className="w-4 h-4" /> Create Reward
            </button>
          </div>

          {/* Tiers info */}
          <div className="bg-card border border-border p-5">
            <p className="font-body text-sm font-semibold text-foreground mb-3">Loyalty Tiers</p>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              {LOYALTY_TIERS.map((tier) => (
                <div key={tier.name} className={`p-3 ${tier.bg} text-center`}>
                  <Award className={`w-6 h-6 ${tier.color} mx-auto mb-1`} />
                  <p className={`font-body text-sm font-semibold ${tier.color}`}>{tier.name}</p>
                  <p className="font-body text-xs text-muted-foreground">{tier.min}+ visits</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Loyalty;
