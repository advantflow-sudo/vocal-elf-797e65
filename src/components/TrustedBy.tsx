import { Star, Trophy, Music, Tv, Award } from "lucide-react";
import ScrollReveal from "./ScrollReveal";

const credentials = [
  { icon: Trophy, label: "Footballers" },
  { icon: Music, label: "Recording artists" },
  { icon: Tv, label: "TV personalities" },
  { icon: Award, label: "Pro athletes" },
];

const TrustedBy = () => {
  return (
    <section className="py-14 sm:py-16 bg-background border-y border-border/40 relative overflow-hidden">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,hsl(var(--primary)/0.05),transparent_60%)]" />
      <div className="container mx-auto px-6 relative z-10">
        <ScrollReveal>
          <div className="text-center max-w-3xl mx-auto mb-10">
            <p className="font-body text-primary tracking-[0.35em] uppercase text-[10px] sm:text-xs font-medium mb-3">
              The Barber the Pros Use
            </p>
            <h2 className="font-display text-2xl sm:text-3xl md:text-4xl font-bold text-foreground leading-tight">
              Trusted by footballers, recording artists & TV personalities.
            </h2>
            <div className="flex items-center justify-center gap-1.5 mt-5">
              {[...Array(5)].map((_, i) => (
                <Star key={i} className="w-4 h-4 fill-primary text-primary" />
              ))}
              <span className="font-body text-sm text-foreground/70 ml-2">
                1,200+ private cuts delivered
              </span>
            </div>
          </div>
        </ScrollReveal>

        <ScrollReveal delay={0.15}>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4 max-w-4xl mx-auto">
            {credentials.map(({ icon: Icon, label }) => (
              <div
                key={label}
                className="flex flex-col items-center gap-2 py-5 px-3 rounded-xl border border-border/60 bg-card/40 backdrop-blur-sm hover:border-primary/40 transition-colors"
              >
                <Icon className="w-6 h-6 text-primary" />
                <p className="font-body text-[11px] sm:text-xs tracking-wider uppercase text-foreground/70 text-center">
                  {label}
                </p>
              </div>
            ))}
          </div>
        </ScrollReveal>

        <ScrollReveal delay={0.25}>
          <p className="text-center font-body text-xs text-muted-foreground/70 mt-8 max-w-md mx-auto">
            Discretion is the standard. Named endorsements added only with explicit client permission.
          </p>
        </ScrollReveal>
      </div>
    </section>
  );
};

export default TrustedBy;
