import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, GraduationCap, Check, Crown } from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { CheckoutDialog } from "@/components/CheckoutDialog";
import { PaymentTestModeBanner } from "@/components/PaymentTestModeBanner";

type Tier = {
  id: string;
  priceId: string;
  name: string;
  price: number;
  duration: string;
  description: string;
  perks: string[];
  highlight?: boolean;
  depositNote?: string;
};

const tiers: Tier[] = [
  {
    id: "vmc",
    priceId: "masterclass_1to1_one",
    name: "1-to-1 Virtual",
    price: 150,
    duration: "90 minutes",
    description: "Private video masterclass tailored to your level and questions.",
    perks: [
      "Personal video session",
      "Live Q&A throughout",
      "Recording sent after",
      "Tool & product checklist",
    ],
  },
  {
    id: "half_day",
    priceId: "masterclass_in_person_one",
    name: "In-Person — Half Day",
    price: 350,
    duration: "4 hours in London",
    description: "Hands-on session covering signature fades, line-ups and finishing.",
    perks: [
      "4 hours hands-on training",
      "Work on a live model",
      "Take-home technique guide",
      "Certificate of attendance",
    ],
    highlight: true,
    depositNote: "Price is your deposit. Balance settled on the day.",
  },
  {
    id: "full_day",
    priceId: "masterclass_full_day_one",
    name: "Full-Day + Toolkit",
    price: 750,
    duration: "Full day in London",
    description: "Full-day mentorship including business coaching and starter toolkit.",
    perks: [
      "Full day 1:1 mentorship",
      "Branded starter toolkit",
      "Business & client-care module",
      "Certificate & follow-up call",
    ],
    depositNote: "Price is your deposit. Balance settled on the day.",
  },
];

const Masterclasses = () => {
  const [checkoutPriceId, setCheckoutPriceId] = useState<string | null>(null);
  const [activeTitle, setActiveTitle] = useState("Masterclass — Checkout");

  return (
    <div className="min-h-screen bg-background text-foreground">
      <PaymentTestModeBanner />
      <Navbar />

      <header className="border-b border-border bg-card/50 pt-nav">
        <div className="max-w-6xl mx-auto px-4 py-12 md:py-20">
          <Link
            to="/"
            className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-primary transition-colors mb-6"
          >
            <ArrowLeft className="w-4 h-4" /> Back home
          </Link>
          <p className="font-display text-xs uppercase tracking-[0.3em] text-primary mb-3">
            Masterclasses
          </p>
          <h1 className="font-display text-4xl md:text-5xl font-bold mb-4">
            Learn from the barber the pros use
          </h1>
          <p className="font-body text-base md:text-lg text-muted-foreground max-w-2xl">
            Three formats to sharpen your craft — from a private video session to a full
            day of hands-on mentorship in London.
          </p>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 py-12 md:py-20">
        <div className="grid md:grid-cols-3 gap-6">
          {tiers.map((t) => (
            <article
              key={t.id}
              className={`relative bg-card border p-6 flex flex-col ${
                t.highlight ? "border-primary shadow-lg" : "border-border"
              }`}
            >
              {t.highlight && (
                <span className="absolute -top-3 left-6 bg-primary text-primary-foreground text-[10px] uppercase tracking-widest font-bold px-3 py-1">
                  Most popular
                </span>
              )}
              <div className="flex items-center gap-2 mb-3">
                {t.highlight ? (
                  <Crown className="w-5 h-5 text-primary" />
                ) : (
                  <GraduationCap className="w-5 h-5 text-primary" />
                )}
                <h2 className="font-display text-xl font-bold">{t.name}</h2>
              </div>
              <p className="font-body text-xs uppercase tracking-wider text-muted-foreground mb-4">
                {t.duration}
              </p>
              <p className="font-body text-sm text-muted-foreground mb-5">
                {t.description}
              </p>

              <ul className="space-y-2 mb-6 flex-1">
                {t.perks.map((perk) => (
                  <li
                    key={perk}
                    className="flex items-start gap-2 font-body text-sm"
                  >
                    <Check className="w-4 h-4 text-primary mt-0.5 flex-shrink-0" />
                    <span>{perk}</span>
                  </li>
                ))}
              </ul>

              <div className="pt-4 border-t border-border">
                <div className="flex items-baseline gap-2 mb-3">
                  <span className="font-display text-3xl font-bold text-primary">
                    £{t.price}
                  </span>
                  {t.depositNote && (
                    <span className="font-body text-[10px] uppercase tracking-wider text-muted-foreground">
                      deposit
                    </span>
                  )}
                </div>
                {t.depositNote && (
                  <p className="font-body text-xs text-muted-foreground mb-3">
                    {t.depositNote}
                  </p>
                )}
                <button
                  onClick={() => {
                    setActiveTitle(`${t.name} — Checkout`);
                    setCheckoutPriceId(t.priceId);
                  }}
                  className={`w-full py-3 font-body text-xs font-bold uppercase tracking-widest transition-colors ${
                    t.highlight
                      ? "bg-primary text-primary-foreground hover:bg-primary/90"
                      : "border border-primary text-primary hover:bg-primary hover:text-primary-foreground"
                  }`}
                >
                  Reserve a Spot
                </button>
              </div>
            </article>
          ))}
        </div>

        <div className="mt-12 pt-12 border-t border-border max-w-2xl">
          <h3 className="font-display text-2xl font-bold mb-3">Who is this for?</h3>
          <p className="font-body text-sm text-muted-foreground">
            Working barbers wanting to upgrade fades and line-ups, apprentices ready to
            specialise, and brand owners who want their team trained to the same standard
            we deliver to professional athletes and recording artists.
          </p>
        </div>
      </main>

      <Footer />

      <CheckoutDialog
        open={!!checkoutPriceId}
        onOpenChange={(o) => !o && setCheckoutPriceId(null)}
        priceId={checkoutPriceId || ""}
        title={activeTitle}
        returnUrl={`${window.location.origin}/checkout/return?session_id={CHECKOUT_SESSION_ID}`}
      />
    </div>
  );
};

export default Masterclasses;
