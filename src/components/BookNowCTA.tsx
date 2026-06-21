import { Calendar, Clock, Scissors, ArrowRight } from "lucide-react";
import { motion } from "framer-motion";

const quickServices = [
  { name: "Full Trim", price: 50, duration: 30 },
  { name: "Shape Up", price: 25, duration: 20 },
  { name: "Kids Cut", price: 25, duration: 25 },
];

const BookNowCTA = () => {
  return (
    <section id="book" className="relative py-20 sm:py-24 bg-card border-y border-border overflow-hidden">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,hsl(var(--primary)/0.08),transparent_60%)] pointer-events-none" />
      <div className="container mx-auto px-6 relative">
        <div className="max-w-4xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-100px" }}
            transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
            className="text-center mb-10"
          >
            <p className="font-body text-primary tracking-[0.35em] uppercase text-xs font-medium mb-4">
              Book In Seconds
            </p>
            <h2 className="font-display text-3xl sm:text-4xl md:text-5xl font-bold text-foreground mb-4">
              Pick a service. We come to you.
            </h2>
            <p className="font-body text-muted-foreground max-w-xl mx-auto text-sm sm:text-base leading-relaxed">
              Skip the queue. Choose your cut, pick a slot, and we'll be at your door — home, office or location.
            </p>
          </motion.div>

          {/* Quick service buttons */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4 mb-8">
            {quickServices.map((svc, i) => (
              <motion.a
                key={svc.name}
                href="/booking"
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, delay: 0.1 + i * 0.08 }}
                className="group bg-background border border-border hover:border-primary rounded-xl p-5 text-left transition-all hover:shadow-gold"
              >
                <div className="flex items-start justify-between mb-3">
                  <Scissors className="w-5 h-5 text-primary" />
                  <span className="font-display text-xl font-bold text-primary">£{svc.price}</span>
                </div>
                <p className="font-body font-semibold text-foreground mb-1">{svc.name}</p>
                <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <Clock className="w-3 h-3" />
                  {svc.duration} mins
                </div>
              </motion.a>
            ))}
          </div>

          {/* Main CTA */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6, delay: 0.3 }}
            className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3 sm:gap-4"
          >
            <a
              href="/booking"
              className="btn-primary inline-flex items-center justify-center gap-2 px-10 py-4 text-base"
            >
              <Calendar className="w-5 h-5" />
              Book Now
              <ArrowRight className="w-4 h-4" />
            </a>
            <a
              href="#contact"
              className="btn-outline inline-flex items-center justify-center gap-2 px-10 py-4 text-base"
            >
              Request a Custom Time
            </a>
          </motion.div>

          <p className="text-center font-body text-xs text-muted-foreground/70 mt-6">
            Free cancellation up to 24 hours before · Mon–Sat · 09:00–17:00
          </p>
        </div>
      </div>
    </section>
  );
};

export default BookNowCTA;
