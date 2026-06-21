import { Check, Crown, Scissors, Sparkles, Shield, Lock } from "lucide-react";
import ScrollReveal from "./ScrollReveal";

const tiers = [
  {
    id: "standard",
    name: "Standard",
    tag: "Most Popular",
    tagline: "Walk-ready in 45 minutes.",
    priceLabel: "From £25",
    priceNote: "Per service",
    icon: Scissors,
    features: [
      "Full Trim, Shape Up or Kids Cut",
      "Skin / low / mid fades",
      "All hair types — African, Caribbean, European",
      "10-min grace · 24-hr cancellation",
    ],
    cta: { label: "Book Standard", href: "/booking" },
    variant: "default" as const,
  },
  {
    id: "premium",
    name: "Premium",
    tag: "Appointment Only",
    tagline: "Unhurried, signature finish.",
    priceLabel: "£90",
    priceNote: "75 minutes",
    icon: Sparkles,
    features: [
      "Extended cut & consultation",
      "Beard sculpt and line-up",
      "Hot-towel finish & styling",
      "Priority scheduling window",
    ],
    cta: { label: "Book Premium", href: "/booking" },
    variant: "default" as const,
  },
  {
    id: "vip",
    name: "VIP Concierge",
    tag: "By Application",
    tagline: "Home · Hotel · Hospitality suite.",
    priceLabel: "£200–£500+",
    priceNote: "Per session · NDA optional",
    icon: Crown,
    features: [
      "Full mobile setup, anywhere in the UK",
      "Discretion-first arrival & exit",
      "Match-day, event & green-room ready",
      "Dedicated WhatsApp line for repeat clients",
    ],
    cta: { label: "Enquire", href: "/#contact" },
    variant: "vip" as const,
  },
];

const PricingTiers = () => {
  return (
    <section id="pricing" className="py-24 sm:py-28 bg-background relative">
      <div className="container mx-auto px-6">
        <ScrollReveal>
          <div className="text-center max-w-2xl mx-auto mb-14">
            <p className="font-body text-primary tracking-[0.35em] uppercase text-xs font-medium mb-4">
              Three Ways to Book
            </p>
            <h2 className="font-display text-4xl md:text-5xl font-bold text-foreground mb-5 leading-tight">
              Transparent pricing. <span className="text-gradient-gold">Premium-only standards.</span>
            </h2>
            <p className="font-body text-muted-foreground text-base leading-relaxed">
              From a quick shape-up to a full concierge visit at your home, hotel or training ground.
            </p>
          </div>
        </ScrollReveal>

        <div className="grid md:grid-cols-3 gap-5 max-w-6xl mx-auto items-stretch">
          {tiers.map((tier, idx) => {
            const isVIP = tier.variant === "vip";
            return (
              <ScrollReveal key={tier.id} delay={idx * 0.1}>
                <div
                  className={`relative h-full p-7 rounded-2xl flex flex-col transition-all duration-500 ${
                    isVIP
                      ? "bg-gradient-to-br from-primary/15 via-card to-card border-2 border-primary/50 shadow-[0_0_40px_-10px_hsl(var(--primary)/0.4)]"
                      : "bg-card border border-border hover:border-primary/40"
                  }`}
                >
                  {isVIP && (
                    <div className="absolute -top-3 left-1/2 -translate-x-1/2 px-3 py-1 rounded-full bg-gradient-gold text-primary-foreground font-body text-[10px] tracking-[0.2em] uppercase font-bold shadow-lg">
                      Reserved Tier
                    </div>
                  )}

                  <div className="flex items-center justify-between mb-6">
                    <div
                      className={`w-12 h-12 rounded-xl flex items-center justify-center ${
                        isVIP ? "bg-gradient-gold" : "bg-gradient-gold-subtle"
                      }`}
                    >
                      <tier.icon
                        className={`w-6 h-6 ${isVIP ? "text-primary-foreground" : "text-primary"}`}
                      />
                    </div>
                    <span className="font-body text-[10px] tracking-[0.2em] uppercase text-primary/80 font-medium">
                      {tier.tag}
                    </span>
                  </div>

                  <h3 className="font-display text-2xl font-bold text-foreground mb-1.5">
                    {tier.name}
                  </h3>
                  <p className="font-body text-sm text-muted-foreground mb-6">{tier.tagline}</p>

                  <div className="mb-6 pb-6 border-b border-border/60">
                    <p className="font-display text-4xl font-bold text-primary">
                      {tier.priceLabel}
                    </p>
                    <p className="font-body text-xs text-muted-foreground mt-1">
                      {tier.priceNote}
                    </p>
                  </div>

                  <ul className="space-y-3 mb-8 flex-grow">
                    {tier.features.map((feat) => (
                      <li key={feat} className="flex items-start gap-3">
                        <Check
                          className={`w-4 h-4 mt-0.5 shrink-0 ${
                            isVIP ? "text-primary" : "text-primary/80"
                          }`}
                        />
                        <span className="font-body text-sm text-foreground/85 leading-relaxed">
                          {feat}
                        </span>
                      </li>
                    ))}
                  </ul>

                  <a
                    href={tier.cta.href}
                    className={isVIP ? "btn-primary w-full text-center" : "btn-outline w-full text-center"}
                  >
                    {tier.cta.label}
                  </a>

                  {isVIP && (
                    <div className="flex items-center justify-center gap-1.5 mt-4 text-[10px] tracking-wider uppercase text-muted-foreground">
                      <Lock className="w-3 h-3" />
                      Discretion guaranteed
                    </div>
                  )}
                </div>
              </ScrollReveal>
            );
          })}
        </div>

        <ScrollReveal delay={0.35}>
          <div className="flex items-center justify-center gap-2 mt-10 text-xs text-muted-foreground">
            <Shield className="w-3.5 h-3.5 text-primary/70" />
            Deposit-secured bookings · No-show policy applies · 24-hour cancellation window.
          </div>
        </ScrollReveal>
      </div>
    </section>
  );
};

export default PricingTiers;
