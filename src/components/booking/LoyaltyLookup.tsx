import { useState } from "react";
import { Award, Search, Star, Loader2, Crown, Scissors, Settings } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { getStripeEnvironment } from "@/lib/stripe";
import { toast } from "sonner";

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;

type SubscriptionInfo = {
  tier_name: string;
  trims_per_month: number;
  trims_used: number;
  trims_remaining: number;
  price_per_month: number;
};

type LoyaltyInfo = {
  found: boolean;
  name?: string;
  points?: number;
  visits?: number;
  tier?: string;
  subscription?: SubscriptionInfo | null;
};

const tierColors: Record<string, string> = {
  Bronze: "from-amber-700 to-amber-500",
  Silver: "from-gray-400 to-gray-300",
  Gold: "from-yellow-500 to-amber-300",
  Platinum: "from-indigo-400 to-purple-300",
};

const tierBg: Record<string, string> = {
  Bronze: "bg-amber-700/10 border-amber-700/30",
  Silver: "bg-gray-400/10 border-gray-400/30",
  Gold: "bg-primary/10 border-primary/30",
  Platinum: "bg-indigo-400/10 border-indigo-400/30",
};

const LoyaltyLookup = () => {
  const [phone, setPhone] = useState("");
  const [loading, setLoading] = useState(false);
  const [portalLoading, setPortalLoading] = useState(false);
  const [result, setResult] = useState<LoyaltyInfo | null>(null);

  const openPortal = async () => {
    setPortalLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke("create-portal-session", {
        body: {
          phone: phone.trim(),
          returnUrl: `${window.location.origin}/booking`,
          environment: getStripeEnvironment(),
        },
      });
      if (error || !data?.url) throw new Error(data?.error || error?.message || "Could not open portal");
      window.open(data.url, "_blank");
    } catch (e: any) {
      toast.error(e.message || "Unable to open subscription portal");
    } finally {
      setPortalLoading(false);
    }
  };

  const handleLookup = async () => {
    if (!phone.trim() || phone.trim().length < 8) return;
    setLoading(true);
    setResult(null);
    try {
      const res = await fetch(`${SUPABASE_URL}/functions/v1/public-booking?lookup_phone=${encodeURIComponent(phone.trim())}`);
      const data = await res.json();
      setResult(data);
    } catch {
      setResult({ found: false });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-card border border-border p-5 space-y-4">
      <div className="flex items-center gap-2">
        <Award className="w-5 h-5 text-primary" />
        <h3 className="font-display text-sm font-bold text-foreground uppercase tracking-wider">
          Check Your Loyalty & Subscription
        </h3>
      </div>
      
      <div className="flex gap-2">
        <input
          value={phone}
          onChange={(e) => { setPhone(e.target.value); setResult(null); }}
          placeholder="Enter your phone number"
          className="flex-1 bg-input border border-border text-foreground px-4 py-2.5 font-body text-sm focus:outline-none focus:border-primary"
          onKeyDown={(e) => e.key === "Enter" && handleLookup()}
        />
        <button
          onClick={handleLookup}
          disabled={loading || phone.trim().length < 8}
          className="bg-gradient-gold text-primary-foreground px-4 py-2.5 font-body text-xs font-bold uppercase tracking-wider hover:shadow-gold transition-all disabled:opacity-50 flex items-center gap-2"
        >
          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
        </button>
      </div>

      {result && (
        result.found ? (
          <div className={`p-4 border ${tierBg[result.tier || "Bronze"]} animate-fade-in space-y-3`}>
            <div className="flex items-center justify-between mb-3">
              <div>
                <p className="font-body text-xs text-muted-foreground">Welcome back,</p>
                <p className="font-display text-lg font-bold text-foreground">{result.name}</p>
              </div>
              <div className={`px-3 py-1 bg-gradient-to-r ${tierColors[result.tier || "Bronze"]} rounded-full`}>
                <span className="font-body text-xs font-bold text-primary-foreground uppercase tracking-wider">{result.tier}</span>
              </div>
            </div>

            {/* Subscription Status */}
            {result.subscription ? (
              <div className="bg-background/50 p-3 border border-primary/20">
                <div className="flex items-center gap-2 mb-2">
                  <Crown className="w-4 h-4 text-primary" />
                  <span className="font-body text-xs font-bold text-primary uppercase tracking-wider">
                    {result.subscription.tier_name} Subscriber
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1">
                    <Scissors className="w-3 h-3 text-muted-foreground" />
                    <span className="font-body text-xs text-muted-foreground">Trims this month:</span>
                  </div>
                  <span className={`font-display text-sm font-bold ${result.subscription.trims_remaining > 0 ? "text-primary" : "text-destructive"}`}>
                    {result.subscription.trims_used} / {result.subscription.trims_per_month} used
                  </span>
                </div>
                {result.subscription.trims_remaining > 0 ? (
                  <p className="font-body text-xs text-primary mt-1">
                    ✅ You have {result.subscription.trims_remaining} free trim{result.subscription.trims_remaining !== 1 ? "s" : ""} remaining!
                  </p>
                ) : (
                  <p className="font-body text-xs text-destructive mt-1">
                    ⚠️ All subscription trims used. Extra trims will be charged at the standard rate.
                  </p>
                )}
                <button
                  onClick={openPortal}
                  disabled={portalLoading}
                  className="mt-3 w-full inline-flex items-center justify-center gap-2 bg-primary/10 border border-primary/30 text-primary px-3 py-2 font-body text-xs font-bold uppercase tracking-wider hover:bg-primary/20 transition-colors disabled:opacity-50"
                >
                  {portalLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Settings className="w-4 h-4" />}
                  Manage Subscription
                </button>
              </div>
            ) : (
              <div className="bg-background/50 p-3 border border-border">
                <p className="font-body text-xs text-muted-foreground">
                  💡 <a href="/#subscription" className="text-primary hover:underline font-semibold">Subscribe to a monthly plan</a> and save on your trims!
                </p>
              </div>
            )}

            <div className="grid grid-cols-2 gap-3">
              <div className="bg-background/50 p-3 text-center">
                <div className="flex items-center justify-center gap-1 mb-1">
                  <Star className="w-4 h-4 text-primary" />
                </div>
                <p className="font-display text-xl font-bold text-primary">{result.points}</p>
                <p className="font-body text-[10px] text-muted-foreground uppercase tracking-wider">Points</p>
              </div>
              <div className="bg-background/50 p-3 text-center">
                <div className="flex items-center justify-center gap-1 mb-1">
                  <Award className="w-4 h-4 text-primary" />
                </div>
                <p className="font-display text-xl font-bold text-foreground">{result.visits}</p>
                <p className="font-body text-[10px] text-muted-foreground uppercase tracking-wider">Visits</p>
              </div>
            </div>
          </div>
        ) : (
          <div className="p-4 bg-muted/30 border border-border text-center animate-fade-in">
            <p className="font-body text-sm text-muted-foreground">
              No account found. Book your first appointment to start earning points! ✨
            </p>
          </div>
        )
      )}
    </div>
  );
};

export default LoyaltyLookup;
