import { Award, Users, Star, Clock } from "lucide-react";
import ScrollReveal from "./ScrollReveal";

const stats = [
  { icon: Clock, value: "30+", label: "Years Experience" },
  { icon: Users, value: "10K+", label: "Happy Clients" },
  { icon: Star, value: "5.0", label: "Google Rating" },
  { icon: Award, value: "50+", label: "Celebrity Clients" },
];

const About = () => {
  return (
    <section id="about" className="py-28 bg-secondary relative overflow-hidden noise-texture">
      <div className="absolute top-0 left-0 w-80 h-80 bg-primary/[0.03] rounded-full -translate-x-1/2 -translate-y-1/2 blur-3xl" />
      <div className="absolute bottom-0 right-0 w-[28rem] h-[28rem] bg-primary/[0.03] rounded-full translate-x-1/2 translate-y-1/2 blur-3xl" />

      <div className="container mx-auto px-6 relative z-10">
        <div className="grid lg:grid-cols-2 gap-20 items-center">
          <ScrollReveal>
            <div>
              <p className="font-body text-primary tracking-[0.35em] uppercase text-xs font-medium mb-4">
                About Us
              </p>
              <h2 className="font-display text-4xl md:text-5xl lg:text-6xl font-bold text-foreground mb-8 leading-[0.95]">
                The Art of
                <span className="block text-gradient-gold mt-1">Precision Barbering</span>
              </h2>

              <p className="font-body text-muted-foreground leading-[1.8] mb-5 text-[15px]">
                Since 1993, Barber Smart Official has been the go-to destination for gentlemen who demand excellence. Specialising in African, Caribbean, and European hair, we've built our reputation on precision, attention to detail, and an unwavering commitment to the craft.
              </p>

              <p className="font-body text-muted-foreground leading-[1.8] mb-10 text-[15px]">
                Our clientele includes footballers, music artists, and celebrities across the UK. But whether you're a VIP or visiting for the first time, you'll receive the same world-class service.
              </p>

              <div className="flex flex-wrap gap-3">
                {["Afro-Caribbean Hair", "European Hair", "Celebrity Clients", "UK Footballers"].map((tag) => (
                  <span
                    key={tag}
                    className="px-4 py-2 bg-gradient-gold-subtle text-primary text-xs font-body font-medium border border-primary/15 rounded-full"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </div>
          </ScrollReveal>

          <div className="grid grid-cols-2 gap-4">
            {stats.map((stat, index) => (
              <ScrollReveal key={stat.label} delay={index * 0.1}>
                <div className="card-premium p-7 text-center">
                  <div className="w-12 h-12 rounded-xl bg-gradient-gold-subtle mx-auto mb-4 flex items-center justify-center">
                    <stat.icon className="w-6 h-6 text-primary" />
                  </div>
                  <p className="font-display text-4xl font-bold text-gradient-gold mb-2">
                    {stat.value}
                  </p>
                  <p className="font-body text-muted-foreground text-xs uppercase tracking-[0.12em]">
                    {stat.label}
                  </p>
                </div>
              </ScrollReveal>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};

export default About;
