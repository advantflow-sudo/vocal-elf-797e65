import { useState } from "react";
import { Crown, Check, Sparkles } from "lucide-react";
import ScrollReveal from "./ScrollReveal";
import { CheckoutDialog } from "./CheckoutDialog";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "./ui/dialog";

const tiers = [
  {
    name: "Subscription",
    priceId: "sub_basic_monthly",
    trims: 1,
    price: 50,
    perTrim: 50,
    savings: 0,
    icon: Sparkles,
    featured: false,
    features: [
      "1 trim per month (Full Trim or Shape Up)",
      "Priority booking access",
      "Locked-in monthly slot",
      "Loyalty points earned",
    ],
  },
  {
    name: "Standard",
    priceId: "sub_standard_monthly",
    trims: 2,
    price: 95,
    perTrim: 47.5,
    savings: 5,
    icon: Crown,
    featured: true,
    features: [
      "2 trims per month (Full Trim or Shape Up)",
      "Priority booking access",
      "Save £5 vs pay-as-you-go",
      "Consistent monthly grooming",
    ],
  },
];

const SubscriptionPlan = () => {
  const [pendingTier, setPendingTier] = useState<typeof tiers[number] | null>(null);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");

  const startSubscribe = (tier: typeof tiers[number]) => {
    setPendingTier(tier);
    setName("");
    setEmail("");
    setPhone("");
    setDetailsOpen(true);
  };

  const proceedToCheckout = () => {
    if (!name.trim() || !email.trim()) return;
    setDetailsOpen(false);
    setTimeout(() => setCheckoutOpen(true), 200);
  };

  return (
    <section id="subscription" className="py-28 bg-background relative overflow-hidden">
      <div className="absolute inset-0 opacity-[0.03]">
        <div className="absolute top-0 left-1/4 w-[30rem] h-[30rem] bg-primary rounded-full blur-[120px]" />
        <div className="absolute bottom-0 right-1/4 w-[30rem] h-[30rem] bg-primary rounded-full blur-[120px]" />
      </div>

      <div className="container mx-auto px-6 relative z-10">
        <ScrollReveal>
          <div className="text-center mb-20">
            <p className="font-body text-primary tracking-[0.35em] uppercase text-xs font-medium mb-4">
              Save Every Month
            </p>
            <h2 className="font-display text-4xl md:text-5xl lg:text-6xl font-bold text-foreground mb-6">
              Monthly Subscriptions
            </h2>
            <p className="font-body text-muted-foreground max-w-lg mx-auto text-sm leading-relaxed">
              Choose a plan that fits your grooming routine. Covers Full Trim & Shape Up services.
            </p>
            <div className="section-divider mt-6" />
          </div>
        </ScrollReveal>

        <div className="max-w-3xl mx-auto grid md:grid-cols-2 gap-5">
          {tiers.map((tier, index) => (
            <ScrollReveal key={tier.name} delay={index * 0.1}>
              <div className={`relative p-7 flex flex-col h-full rounded-xl ${
                tier.featured
                  ? "bg-card border-2 border-primary shadow-gold"
                  : "card-premium"
              }`}>
                {tier.featured && (
                  <div className="absolute -top-3.5 left-1/2 -translate-x-1/2">
                    <span className="bg-gradient-gold text-primary-foreground px-5 py-1.5 font-body text-[10px] font-bold tracking-[0.2em] uppercase rounded-full shadow-lg">
                      Most Popular
                    </span>
                  </div>
                )}

                <div className="flex items-center gap-3 mb-6 mt-2">
                  <div className="w-12 h-12 rounded-xl bg-gradient-gold-subtle flex items-center justify-center">
                    <tier.icon className="w-6 h-6 text-primary" />
                  </div>
                  <div>
                    <h3 className="font-display text-xl font-bold text-foreground">{tier.name}</h3>
                    <p className="font-body text-[11px] text-primary/70 tracking-[0.15em] uppercase font-medium">
                      {tier.trims} trim{tier.trims > 1 ? "s" : ""} / month
                    </p>
                  </div>
                </div>

                <div className="mb-7">
                  <div className="flex items-baseline gap-1">
                    <span className="font-display text-5xl font-bold text-primary">£{tier.price}</span>
                    <span className="font-body text-muted-foreground text-sm">/mo</span>
                  </div>
                  <p className="font-body text-muted-foreground text-xs mt-1.5">
                    Just <span className="text-primary font-semibold">£{tier.perTrim}</span> per trim
                  </p>
                </div>

                <ul className="space-y-3 mb-8 flex-grow">
                  {tier.features.map((item) => (
                    <li key={item} className="flex items-start gap-3">
                      <div className="w-5 h-5 rounded-full bg-gradient-gold-subtle flex items-center justify-center flex-shrink-0 mt-0.5">
                        <Check className="w-3 h-3 text-primary" />
                      </div>
                      <span className="font-body text-sm text-foreground/75">{item}</span>
                    </li>
                  ))}
                </ul>

                <button
                  onClick={() => startSubscribe(tier)}
                  className={`w-full text-center ${
                    tier.featured ? "btn-primary" : "btn-outline"
                  }`}
                >
                  Subscribe Now
                </button>
              </div>
            </ScrollReveal>
          ))}
        </div>

        <ScrollReveal delay={0.3}>
          <div className="max-w-5xl mx-auto mt-8 card-premium p-6 text-center">
            <p className="font-body text-sm text-muted-foreground">
              <span className="text-foreground font-semibold">Pay As You Go:</span> Full Trim £50 · Shape Up £25 · Kids Cut £25 (under 13) / £30 (13+) · Celebrity Package £200.
            </p>
          </div>
        </ScrollReveal>
      </div>

      {/* Details capture before Stripe checkout */}
      <Dialog open={detailsOpen} onOpenChange={setDetailsOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="font-display">
              Subscribe — {pendingTier?.name} (£{pendingTier?.price}/mo)
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div>
              <label className="font-body text-sm text-foreground block mb-1">Full Name *</label>
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Your name"
                className="w-full bg-input border border-border text-foreground px-4 py-2.5 font-body text-sm focus:outline-none focus:border-primary rounded-md"
              />
            </div>
            <div>
              <label className="font-body text-sm text-foreground block mb-1">Email *</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full bg-input border border-border text-foreground px-4 py-2.5 font-body text-sm focus:outline-none focus:border-primary rounded-md"
              />
            </div>
            <div>
              <label className="font-body text-sm text-foreground block mb-1">Phone</label>
              <input
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+44 7XXX XXXXXX"
                className="w-full bg-input border border-border text-foreground px-4 py-2.5 font-body text-sm focus:outline-none focus:border-primary rounded-md"
              />
              <p className="text-xs text-muted-foreground mt-1">
                We use your phone to recognise you when booking.
              </p>
            </div>
          </div>
          <DialogFooter>
            <button
              onClick={proceedToCheckout}
              disabled={!name.trim() || !email.trim()}
              className="btn-primary w-full disabled:opacity-50"
            >
              Continue to Payment
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <CheckoutDialog
        open={checkoutOpen}
        onOpenChange={setCheckoutOpen}
        priceId={pendingTier?.priceId || ""}
        customerEmail={email}
        title={`Subscribe — ${pendingTier?.name}`}
        metadata={{
          tier_name: pendingTier?.name || "",
          customer_email: email,
          phone,
          client_name: name,
        }}
        returnUrl={`${window.location.origin}/checkout/return?session_id={CHECKOUT_SESSION_ID}&type=subscription`}
      />
    </section>
  );
};

export default SubscriptionPlan;
