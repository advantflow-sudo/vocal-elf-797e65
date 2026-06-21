import { useState } from "react";
import { Sparkles, ArrowRight, Check } from "lucide-react";
import { CheckoutDialog } from "./CheckoutDialog";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "./ui/dialog";

interface Props {
  /** When true, renders a tighter panel suitable for embedding inside other sections */
  compact?: boolean;
}

const BarberMembershipPanel = ({ compact = false }: Props) => {
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");

  const startSubscribe = () => {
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
    <>
      <div
        className={`mx-auto ${compact ? "max-w-2xl" : "max-w-3xl"} p-6 sm:p-8 rounded-2xl bg-gradient-to-br from-primary/15 via-card to-card border border-primary/30 shadow-gold text-center`}
      >
        <div className="text-[10px] uppercase tracking-[0.3em] text-primary mb-2">
          Barber Subscription Fee
        </div>
        <div className="flex items-baseline justify-center gap-2 mb-2">
          <span className="font-display text-5xl sm:text-6xl text-primary">£50</span>
          <span className="text-muted-foreground">/ week</span>
        </div>
        <p className="text-sm text-muted-foreground mb-5 max-w-md mx-auto">
          One simple weekly membership. No chair rent, no overheads, no hidden cuts. Cancel anytime.
        </p>

        <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-left max-w-xl mx-auto mb-6">
          {[
            "Keep 90% of every cut",
            "Premier elite clientele",
            "No shop rental or overheads",
            "Marketing handled for you",
          ].map((b) => (
            <li key={b} className="flex items-start gap-2 text-sm text-foreground/90">
              <Check className="w-4 h-4 text-primary shrink-0 mt-0.5" /> {b}
            </li>
          ))}
        </ul>

        <button
          type="button"
          onClick={startSubscribe}
          className="btn-primary inline-flex items-center gap-2 min-h-11"
        >
          <Sparkles className="w-4 h-4" />
          Subscribe — £50/week
          <ArrowRight className="w-4 h-4" />
        </button>
        <p className="text-xs text-muted-foreground/80 mt-3">
          Secure checkout · Cancel anytime · GBP
        </p>
      </div>

      {/* Details capture before Stripe checkout */}
      <Dialog open={detailsOpen} onOpenChange={setDetailsOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="font-display">
              Barber Membership — £50/week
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
        priceId="barber_membership_weekly"
        customerEmail={email}
        title="Barber Membership — £50/week"
        metadata={{
          tier_name: "Barber Membership",
          customer_email: email,
          phone,
          client_name: name,
          subscription_type: "barber_membership",
        }}
        returnUrl={`${window.location.origin}/checkout/return?session_id={CHECKOUT_SESSION_ID}&type=barber-membership`}
      />
    </>
  );
};

export default BarberMembershipPanel;
