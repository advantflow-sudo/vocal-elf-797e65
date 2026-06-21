import { Star, Quote } from "lucide-react";
import ScrollReveal from "./ScrollReveal";

const testimonials = [
  {
    name: "Marcus J.",
    role: "Footballer",
    quote: "Barber Smart is the only barber I trust before match day. Precision every single time — no matter the style.",
    rating: 5,
  },
  {
    name: "Chidi O.",
    role: "Music Artist",
    quote: "Been going to Smart for years. He understands Black hair on a different level. The celebrity package is unmatched.",
    rating: 5,
  },
  {
    name: "David T.",
    role: "Business Executive",
    quote: "I've tried barbers across London and nobody comes close. Clean fades, sharp line-ups, and always on time.",
    rating: 5,
  },
  {
    name: "Kwame A.",
    role: "Content Creator",
    quote: "My barber is part of my brand. Smart keeps me looking fresh for every shoot. Five stars, always.",
    rating: 5,
  },
  {
    name: "James R.",
    role: "Regular Client",
    quote: "Found Barber Smart through a friend's recommendation. Best decision I've made — haven't looked back since.",
    rating: 5,
  },
  {
    name: "Tunde B.",
    role: "Professional Athlete",
    quote: "Smart travels to me before big events. That level of service and quality is rare. The GOAT of barbering.",
    rating: 5,
  },
];

const Testimonials = () => {
  return (
    <section id="testimonials" className="py-28 bg-secondary relative noise-texture">
      <div className="container mx-auto px-6 relative z-10">
        <ScrollReveal>
          <div className="text-center mb-20">
            <p className="font-body text-primary tracking-[0.35em] uppercase text-xs font-medium mb-4">
              Client Reviews
            </p>
            <h2 className="font-display text-4xl md:text-5xl lg:text-6xl font-bold text-foreground mb-6">
              What They Say
            </h2>
            <div className="section-divider mb-6" />
            <p className="font-body text-muted-foreground max-w-lg mx-auto text-sm">
              Trusted by 10,000+ clients. Here's what some of them have to say.
            </p>
          </div>
        </ScrollReveal>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
          {testimonials.map((t, i) => (
            <ScrollReveal key={t.name} delay={i * 0.08}>
              <div className="card-premium p-7 h-full flex flex-col relative overflow-hidden">
                <Quote className="absolute top-5 right-5 w-8 h-8 text-primary/[0.07]" />

                <div className="flex gap-0.5 mb-5">
                  {Array.from({ length: t.rating }).map((_, idx) => (
                    <Star
                      key={idx}
                      className="w-3.5 h-3.5 fill-primary text-primary"
                    />
                  ))}
                </div>

                <p className="font-body text-foreground/75 text-sm leading-[1.75] mb-7 flex-grow">
                  "{t.quote}"
                </p>

                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-gradient-gold-subtle flex items-center justify-center">
                    <span className="font-display text-primary text-sm font-bold">
                      {t.name.charAt(0)}
                    </span>
                  </div>
                  <div>
                    <p className="font-display text-foreground font-semibold text-sm">
                      {t.name}
                    </p>
                    <p className="font-body text-muted-foreground text-[11px] uppercase tracking-[0.1em]">
                      {t.role}
                    </p>
                  </div>
                </div>
              </div>
            </ScrollReveal>
          ))}
        </div>
      </div>
    </section>
  );
};

export default Testimonials;
