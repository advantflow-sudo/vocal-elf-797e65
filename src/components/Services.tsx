import { Scissors, Sparkles, Crown, Timer, CalendarIcon, Waves } from "lucide-react";
import ScrollReveal from "./ScrollReveal";

const services = [
  {
    icon: Scissors,
    title: "Full Trim",
    description: "Precision skin fades, low fades, and mid fades tailored to your style. Perfect for African, Caribbean & European hair.",
    price: "£50",
    duration: "45 mins",
  },
  {
    icon: Crown,
    title: "Celebrity Package",
    description: "The full VIP experience. Cut, beard sculpting, hot towel treatment, and styling.",
    price: "£200",
    duration: "90 mins",
  },
  {
    icon: Timer,
    title: "Shape Up",
    description: "Quick line-up and edges for the busy professional. Clean and sharp in minutes.",
    price: "£25",
    duration: "15 mins",
  },
  {
    icon: Waves,
    title: "Dreadlocks · Bees Wax & Go",
    description: "Specialist dreadlock maintenance, retwists and styling with our signature bees wax & go finish.",
    price: "From £40",
    duration: "60 mins",
  },
  {
    icon: Sparkles,
    title: "Kids Cut",
    description: "Expert cuts for the little ones. All styles, all hair types. £25 for under 13, £30 for 13 and over.",
    price: "£25 / £30",
    duration: "30 mins",
  },
];

const Services = () => {
  return (
    <section id="services" className="py-28 bg-secondary relative noise-texture">
      <div className="container mx-auto px-6 relative z-10">
        <ScrollReveal>
          <div className="text-center mb-20">
            <p className="font-body text-primary tracking-[0.35em] uppercase text-xs font-medium mb-4">
              What We Offer
            </p>
            <h2 className="font-display text-4xl md:text-5xl lg:text-6xl font-bold text-foreground mb-6">
              Premium Services
            </h2>
            <div className="section-divider" />
          </div>
        </ScrollReveal>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-5">
          {services.map((service, index) => (
            <ScrollReveal key={service.title} delay={index * 0.08}>
              <div className="card-premium p-7 flex flex-col h-full group">
                <div className="w-14 h-14 rounded-xl bg-gradient-gold-subtle flex items-center justify-center mb-6 group-hover:shadow-gold transition-shadow duration-500">
                  <service.icon className="w-7 h-7 text-primary" />
                </div>

                <h3 className="font-display text-xl font-semibold text-foreground mb-1.5">
                  {service.title}
                </h3>

                <p className="font-body text-primary/60 text-[11px] tracking-[0.15em] uppercase mb-4 font-medium">
                  {service.duration}
                </p>

                <p className="font-body text-muted-foreground text-sm leading-relaxed mb-6 flex-grow">
                  {service.description}
                </p>

                <p className="font-display text-3xl text-primary font-bold mb-6">
                  {service.price}
                </p>

                <a href="/booking" className="btn-primary w-full !text-xs !py-3">
                  <CalendarIcon className="w-4 h-4" />
                  Book Now
                </a>
              </div>
            </ScrollReveal>
          ))}
        </div>

        <ScrollReveal delay={0.3}>
          <div className="text-center mt-16 space-y-5">
            <a href="/booking" className="btn-primary !px-12 !py-4">
              <CalendarIcon className="w-5 h-5" />
              Book Your Service
            </a>
            <p className="font-body text-muted-foreground/70 text-xs max-w-md mx-auto leading-relaxed">
              10-minute grace period on all appointments. 24-hour cancellation policy applies.
            </p>
          </div>
        </ScrollReveal>
      </div>
    </section>
  );
};

export default Services;
