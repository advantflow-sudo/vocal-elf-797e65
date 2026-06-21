import logo from "@/assets/logo.png";

const Footer = () => {
  const links = [
    { name: "Home", href: "/" },
    { name: "Services", href: "/#services" },
    { name: "Gallery", href: "/gallery" },
    { name: "Recruiting", href: "/recruiting" },
    { name: "About", href: "/#about" },
    { name: "Contact", href: "/#contact" },
    { name: "Book Now", href: "/booking" },
    { name: "Driver", href: "/driver" },
    { name: "Install App", href: "/install" },
  ];

  return (
    <footer className="py-14 bg-secondary border-t border-border">
      <div className="container mx-auto px-6">
        <div className="flex flex-col items-center gap-8 text-center">
          <a href="/">
            <img src={logo} alt="Barber Smart Official" className="h-12 w-auto opacity-80 hover:opacity-100 transition-opacity" />
          </a>

          <p className="font-body text-xs sm:text-sm text-muted-foreground max-w-xl">
            Trusted by <span className="text-primary font-semibold">worldwide footballers</span>, artists & VIPs —
            recruiting elite barbers and chauffeurs globally.
          </p>

          <nav className="flex flex-wrap items-center justify-center gap-1.5 sm:gap-2 max-w-2xl">
            {links.map((link) => (
              <a
                key={link.name}
                href={link.href}
                className="px-3 sm:px-4 py-2 font-body text-[11px] sm:text-xs text-muted-foreground hover:text-primary transition-colors uppercase tracking-[0.12em] rounded-lg hover:bg-primary/5"
              >
                {link.name}
              </a>
            ))}
          </nav>

          <div className="w-16 h-px bg-border" />

          <div className="flex flex-col sm:flex-row items-center justify-center gap-2 sm:gap-3 text-center">
            <p className="font-body text-xs text-muted-foreground/60">
              © {new Date().getFullYear()} Barber Smart Official. All rights reserved.
            </p>
            <span className="hidden sm:block text-muted-foreground/30">·</span>
            <a
              href="/terms"
              className="font-body text-[11px] text-muted-foreground/60 hover:text-foreground transition-colors"
            >
              Terms & Conditions
            </a>
            <span className="hidden sm:block text-muted-foreground/30">·</span>
            <a
              href="/login"
              className="font-body text-[11px] text-muted-foreground/40 hover:text-muted-foreground transition-colors"
            >
              Admin
            </a>
          </div>

          <p className="font-body text-[11px] text-muted-foreground/50 tracking-wider">
            Created by{" "}
            <a
              href="https://advantflowai.com"
              target="_blank"
              rel="noopener noreferrer"
              className="text-primary/80 hover:text-primary transition-colors font-semibold"
            >
              advantflowai.com
            </a>
          </p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
