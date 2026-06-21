import { ChevronDown } from "lucide-react";
import { motion } from "framer-motion";
import heroImage from "@/assets/hero-barber.jpg";
import logo from "@/assets/logo.png";

const Hero = () => {
  return (
    <section id="home" className="relative min-h-[100svh] flex items-center justify-center overflow-hidden">
      {/* Background Image */}
      <div className="absolute inset-0">
        <img
          src={heroImage}
          alt="Professional Barber at Work"
          className="w-full h-full object-cover scale-105"
          fetchPriority="high"
          decoding="async"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-background/80 via-background/40 to-background" />
        <div className="absolute inset-0 bg-gradient-to-r from-background/90 via-background/30 to-transparent" />
        {/* Subtle vignette */}
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_50%,hsl(var(--background)/0.6)_100%)]" />
      </div>

      {/* Content */}
      <div className="relative z-10 container mx-auto px-5 sm:px-6 pt-24 sm:pt-28 pb-20 sm:pb-16 text-center">
        <div className="max-w-4xl mx-auto">
          <motion.img
            src={logo}
            alt="Barber Smart Official Logo"
            className="w-24 sm:w-28 md:w-36 mx-auto mb-6 sm:mb-8"
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
          />

          <motion.p
            className="font-body text-primary/90 tracking-[0.3em] sm:tracking-[0.35em] uppercase text-[10px] sm:text-xs md:text-sm mb-4 sm:mb-5 font-medium"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.2, ease: [0.22, 1, 0.36, 1] }}
          >
            Mobile Celebrity Barber · Est. 1993
          </motion.p>

          <motion.h1
            className="font-display font-bold text-foreground mb-6 sm:mb-7 leading-[1.02] sm:leading-[0.95] text-[clamp(2.5rem,8vw,6rem)]"
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.3, ease: [0.22, 1, 0.36, 1] }}
          >
            Precision Cuts for
            <span className="block text-gradient-gold mt-1">Elite Clients Worldwide</span>
          </motion.h1>

          <motion.p
            className="font-body text-foreground/75 max-w-xl mx-auto mb-6 sm:mb-7 leading-relaxed text-[clamp(0.95rem,2.2vw,1.125rem)]"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.45, ease: [0.22, 1, 0.36, 1] }}
          >
            Trusted by UK footballers, recording artists & TV personalities. A celebrity-level cut delivered to your home, hotel or location — specialising in African, Caribbean & European hair.
          </motion.p>

          {/* Inline trust badges */}
          <motion.div
            className="flex flex-wrap items-center justify-center gap-x-2 gap-y-2 mb-6 sm:mb-8 max-w-xl mx-auto"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.5, ease: [0.22, 1, 0.36, 1] }}
          >
            {[
              "1,200+ cuts delivered",
              "Deposit-secured booking",
              "24h cancellation",
            ].map((badge) => (
              <span
                key={badge}
                className="inline-flex items-center px-3 py-1.5 rounded-full bg-card/60 border border-primary/30 backdrop-blur-sm font-body text-[10px] sm:text-[11px] tracking-wider uppercase text-foreground/80"
              >
                {badge}
              </span>
            ))}
          </motion.div>

          <motion.ul
            className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 mb-9 sm:mb-12 text-[11px] sm:text-xs uppercase tracking-[0.2em] text-primary/90"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.55, ease: [0.22, 1, 0.36, 1] }}
          >
            <li>· At your home</li>
            <li>· At your office</li>
            <li>· At your location</li>
          </motion.ul>

          <motion.div
            className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3 sm:gap-4 max-w-md sm:max-w-none mx-auto"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.6, ease: [0.22, 1, 0.36, 1] }}
          >
            <a href="/booking" className="btn-primary w-full sm:w-auto min-h-11 !px-8 sm:!px-12 !py-3.5 sm:!py-4">
              Book Appointment
            </a>
            <a href="#pricing" className="btn-outline w-full sm:w-auto min-h-11 !px-8 sm:!px-12 !py-3.5 sm:!py-4">
              View Pricing
            </a>
          </motion.div>

        </div>
      </div>

      {/* Scroll Indicator — hidden on small screens to avoid overlap with CTAs */}
      <motion.a
        href="#services"
        aria-label="Scroll to services"
        className="hidden sm:block absolute bottom-8 left-1/2 -translate-x-1/2 text-primary/60 hover:text-primary focus-visible:text-primary transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60 rounded-full p-1"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 1.2, duration: 0.6 }}
      >
        <ChevronDown size={28} className="animate-bounce" />
      </motion.a>
    </section>
  );
};

export default Hero;
