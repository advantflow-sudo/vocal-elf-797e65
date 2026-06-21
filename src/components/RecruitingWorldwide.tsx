import { Globe, ArrowRight, Check } from "lucide-react";
import BarberMembershipPanel from "./BarberMembershipPanel";

const barberBenefits = [
  "Save on renting a chair — £50/week membership vs the usual £500/week",
  "No shop rental, no electricity, no business rates",
  "No paint, decorating or furnishing costs to fit out a shop",
  "No credit card charges to absorb",
  "Advertising & marketing handled for you",
  "Premier elite clientele — footballers, artists & VIPs",
  "Keep 80% of every cut — we take just 20%",
];

const RecruitingWorldwide = () => {
  return (
    <section id="recruiting" className="py-24 px-6 bg-background relative overflow-hidden">
      {/* Background accents */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-0 left-1/4 w-96 h-96 rounded-full bg-primary/10 blur-3xl" />
        <div className="absolute bottom-0 right-1/4 w-96 h-96 rounded-full bg-primary/5 blur-3xl" />
      </div>

      <div className="container mx-auto max-w-5xl relative">
        <div className="text-center">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-primary/10 border border-primary/20 text-primary text-xs uppercase tracking-[0.25em] mb-6">
            <Globe className="w-3.5 h-3.5" /> Now hiring barbers worldwide
          </div>

          <h2 className="font-display text-4xl md:text-6xl mb-6">
            Barbers — keep more of your <span className="text-primary italic">cut</span>
          </h2>

          <p className="text-muted-foreground max-w-2xl mx-auto text-lg mb-10">
            Join the CutRun network. Pay a simple weekly membership to visit our premier clients — no shop overheads, no risk, just the work you love.
          </p>

          {/* Stats */}
          <div className="grid grid-cols-3 gap-4 max-w-2xl mx-auto mb-10">
            {[
              { value: "£50/wk", label: "Membership" },
              { value: "20%", label: "We take" },
              { value: "£500/wk", label: "You save" },
            ].map((stat) => (
              <div key={stat.label} className="px-2 py-3 sm:p-5 rounded-2xl bg-card border border-border flex flex-col items-center justify-center text-center min-w-0">
                <div className="font-display text-sm sm:text-2xl md:text-3xl text-primary leading-tight break-words max-w-full">{stat.value}</div>
                <div className="text-[10px] sm:text-xs uppercase tracking-wider text-muted-foreground mt-1">{stat.label}</div>
              </div>
            ))}
          </div>

          {/* Benefits list */}
          <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-left max-w-3xl mx-auto mb-12">
            {barberBenefits.map((b) => (
              <li key={b} className="flex items-start gap-3 p-4 rounded-xl bg-card border border-border">
                <Check className="w-5 h-5 text-primary shrink-0 mt-0.5" />
                <span className="text-sm sm:text-base leading-snug text-foreground/90">{b}</span>
              </li>
            ))}
          </ul>

          {/* Subscription fee panel — live checkout */}
          <div className="mb-10">
            <BarberMembershipPanel compact />
          </div>

          <a
            href="/recruiting"
            className="btn-outline inline-flex items-center gap-2 min-h-11"
          >
            View full details
            <ArrowRight className="w-4 h-4" />
          </a>
        </div>
      </div>
    </section>
  );
};

export default RecruitingWorldwide;
