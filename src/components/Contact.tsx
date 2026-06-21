import { MapPin, Clock, Instagram, Facebook, Twitter, CalendarIcon, Mail, MessageSquare } from "lucide-react";
import ScrollReveal from "./ScrollReveal";
import ContactForm from "./ContactForm";

const Contact = () => {
  return (
    <section id="contact" className="py-28 bg-background">
      <div className="container mx-auto px-6">
        <ScrollReveal>
          <div className="text-center mb-20">
            <p className="font-body text-primary tracking-[0.35em] uppercase text-xs font-medium mb-4">
              Get In Touch
            </p>
            <h2 className="font-display text-4xl md:text-5xl lg:text-6xl font-bold text-foreground mb-6">
              Book Your Appointment
            </h2>
            <div className="section-divider" />
          </div>
        </ScrollReveal>

        <div className="grid lg:grid-cols-2 gap-8">
          <ScrollReveal>
            <div className="card-premium p-10 md:p-14 flex flex-col items-center justify-center text-center h-full">
              <div className="w-16 h-16 rounded-2xl bg-gradient-gold-subtle flex items-center justify-center mb-7">
                <CalendarIcon className="w-8 h-8 text-primary" />
              </div>
              <h3 className="font-display text-2xl font-bold text-foreground mb-4">
                Book Online
              </h3>
              <p className="font-body text-muted-foreground leading-relaxed mb-8 max-w-sm text-sm">
                Choose your service, pick a date and time, and confirm your booking instantly.
              </p>
              <a href="/booking" className="btn-primary mb-8">
                <CalendarIcon className="w-5 h-5" />
                Book Now
              </a>
              <div className="w-12 h-px bg-border mb-6" />
              <p className="font-body text-muted-foreground/60 text-xs mb-2">Need to reach us?</p>
              <a
                href="#contact-form"
                className="font-display text-base text-primary font-bold hover:underline underline-offset-4 decoration-primary/30"
              >
                Send a message in-app
              </a>
            </div>
          </ScrollReveal>

          <div className="space-y-4">
            <ScrollReveal delay={0.08}>
              <div className="card-premium p-7">
                <div className="flex items-start gap-4">
                  <div className="w-11 h-11 rounded-xl bg-gradient-gold-subtle flex items-center justify-center flex-shrink-0">
                    <MapPin className="w-5 h-5 text-primary" />
                  </div>
                  <div>
                    <h4 className="font-display text-base font-semibold text-foreground mb-1.5">Location</h4>
                    <p className="font-body text-muted-foreground text-sm leading-relaxed">Barber Smart Official<br />London, United Kingdom</p>
                  </div>
                </div>
              </div>
            </ScrollReveal>

            <ScrollReveal delay={0.16}>
              <div className="card-premium p-7">
                <div className="flex items-start gap-4">
                  <div className="w-11 h-11 rounded-xl bg-gradient-gold-subtle flex items-center justify-center flex-shrink-0">
                    <MessageSquare className="w-5 h-5 text-primary" />
                  </div>
                  <div>
                    <h4 className="font-display text-base font-semibold text-foreground mb-1.5">Contact</h4>
                    <div className="font-body text-muted-foreground text-sm space-y-1.5">
                      <p>All enquiries and bookings are handled through the app.</p>
                      <p><a href="mailto:bsmarter931@gmail.com" className="hover:text-primary transition-colors flex items-center gap-1.5"><Mail className="w-3.5 h-3.5" />bsmarter931@gmail.com</a></p>
                    </div>
                  </div>
                </div>
              </div>
            </ScrollReveal>

            <ScrollReveal delay={0.24}>
              <div className="card-premium p-7">
                <div className="flex items-start gap-4">
                  <div className="w-11 h-11 rounded-xl bg-gradient-gold-subtle flex items-center justify-center flex-shrink-0">
                    <Clock className="w-5 h-5 text-primary" />
                  </div>
                  <div>
                    <h4 className="font-display text-base font-semibold text-foreground mb-1.5">Opening Hours</h4>
                    <div className="font-body text-muted-foreground text-sm leading-[1.8]">
                      <p>Mon – Fri: 9am – 8pm</p>
                      <p>Saturday: 9am – 6pm</p>
                      <p>Sunday: By Appointment</p>
                    </div>
                  </div>
                </div>
              </div>
            </ScrollReveal>

            <ScrollReveal delay={0.32}>
              <div className="flex items-center gap-3 pt-2">
                {[
                  { icon: Instagram, href: "https://instagram.com" },
                  { icon: Facebook, href: "https://facebook.com" },
                  { icon: Twitter, href: "https://twitter.com" },
                ].map(({ icon: Icon, href }) => (
                  <a
                    key={href}
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-11 h-11 rounded-xl bg-card border border-border flex items-center justify-center text-muted-foreground hover:text-primary hover:border-primary/30 hover:bg-gradient-gold-subtle transition-all duration-300"
                  >
                    <Icon className="w-[18px] h-[18px]" />
                  </a>
                ))}
              </div>
            </ScrollReveal>
          </div>
        </div>

        <div className="mt-12 max-w-3xl mx-auto">
          <ContactForm />
        </div>
      </div>
    </section>
  );
};

export default Contact;
