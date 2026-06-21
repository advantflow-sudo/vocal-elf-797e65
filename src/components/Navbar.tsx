import { useState, useEffect } from "react";
import { Menu, X, Sun, Moon, Download } from "lucide-react";
import logo from "@/assets/logo.png";
import { useAuth } from "@/hooks/useAuth";

const OWNER_EMAILS = ["martynbarbers0@gmail.com", "advantflow@gmail.com"];

const Navbar = () => {
  const { user } = useAuth();
  const isAdmin = user && OWNER_EMAILS.includes(user.email || "");
  const [isScrolled, setIsScrolled] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isDark, setIsDark] = useState(true);
  const [activeSection, setActiveSection] = useState<string>("home");
  const pathname = typeof window !== "undefined" ? window.location.pathname : "/";

  useEffect(() => {
    const stored = localStorage.getItem("theme");
    const prefersDark = stored ? stored === "dark" : true;
    setIsDark(prefersDark);
    document.documentElement.classList.toggle("dark", prefersDark);
    document.documentElement.classList.toggle("light", !prefersDark);
  }, []);

  const toggleTheme = () => {
    const next = !isDark;
    setIsDark(next);
    localStorage.setItem("theme", next ? "dark" : "light");
    document.documentElement.classList.toggle("dark", next);
    document.documentElement.classList.toggle("light", !next);
  };

  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 50);
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  // Lock body scroll when mobile menu is open
  useEffect(() => {
    document.body.style.overflow = isMobileMenuOpen ? "hidden" : "";
    return () => { document.body.style.overflow = ""; };
  }, [isMobileMenuOpen]);

  // Track active section on the homepage via IntersectionObserver
  useEffect(() => {
    if (window.location.pathname !== "/") return;
    const ids = ["home", "services", "about", "contact"];
    const elements = ids
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => !!el);
    if (!elements.length) return;
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
        if (visible) setActiveSection(visible.target.id);
      },
      { rootMargin: "-40% 0px -50% 0px", threshold: [0, 0.25, 0.5, 0.75, 1] }
    );
    elements.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  const navLinks = [
    { name: "Home", href: "/#home", shortName: "Home", match: { path: "/", section: "home" } },
    { name: "Services", href: "/#services", shortName: "Services", match: { path: "/", section: "services" } },
    { name: "Gallery", href: "/gallery", shortName: "Gallery", match: { path: "/gallery" } },
    { name: "CutRun", href: "/cutrun", shortName: "CutRun", match: { path: "/cutrun" } },
    { name: "Shop", href: "/shop", shortName: "Shop", match: { path: "/shop" } },
    { name: "Masterclasses", href: "/masterclasses", shortName: "Learn", match: { path: "/masterclasses" } },
    { name: "Journal", href: "/journal", shortName: "Journal", match: { path: "/journal" } },
    { name: "We're Recruiting Worldwide", href: "/recruiting", shortName: "Recruiting", match: { path: "/recruiting" } },
    { name: "About", href: "/#about", shortName: "About", match: { path: "/", section: "about" } },
    { name: "Contact", href: "/#contact", shortName: "Contact", match: { path: "/", section: "contact" } },
  ];

  const isLinkActive = (link: typeof navLinks[number]) => {
    if (link.match.section) return pathname === "/" && activeSection === link.match.section;
    return pathname === link.match.path;
  };


  return (
    <nav
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-500 ${
        isScrolled
          ? "py-2 bg-background/95 backdrop-blur-xl border-b border-border shadow-lg shadow-background/20"
          : "py-4 bg-background/80 backdrop-blur-md xl:bg-transparent xl:backdrop-blur-none"
      }`}
    >
      <div className="container mx-auto px-4 sm:px-6 flex items-center justify-between gap-3">
        <a href="/" className="flex-shrink-0 group" aria-label="Home">
          <img
            src={logo}
            alt="Barber Smart Official"
            className="h-10 xl:h-12 w-auto object-contain transition-transform duration-300 group-hover:scale-105"
          />
        </a>

        {/* Desktop Navigation (lg and up) */}
        <div className="hidden xl:flex items-center gap-1 flex-nowrap">
          {navLinks.map((link) => {
            const active = isLinkActive(link);
            return (
              <a
                key={link.name}
                href={link.href}
                aria-current={active ? "page" : undefined}
                className={`px-2 2xl:px-3 py-2 font-body text-[11px] 2xl:text-[12px] font-medium tracking-[0.08em] 2xl:tracking-[0.1em] uppercase transition-colors duration-300 rounded-lg whitespace-nowrap ${
                  active
                    ? "text-primary bg-primary/10"
                    : "text-foreground/70 hover:text-primary hover:bg-primary/5"
                }`}
              >
                <span className="2xl:hidden">{link.shortName}</span>
                <span className="hidden 2xl:inline">{link.name}</span>
              </a>
            );
          })}

          <div className="w-px h-6 bg-border mx-1 2xl:mx-2" />
          <button
            onClick={toggleTheme}
            className="p-2 text-foreground/60 hover:text-primary transition-colors rounded-lg hover:bg-primary/5"
            aria-label="Toggle theme"
          >
            {isDark ? <Sun className="w-[18px] h-[18px]" /> : <Moon className="w-[18px] h-[18px]" />}
          </button>
          <a
            href="/install"
            className="hidden 2xl:inline-flex items-center gap-1.5 px-3 py-2 font-body text-[12px] font-medium tracking-[0.1em] uppercase text-foreground/70 hover:text-primary transition-colors rounded-lg hover:bg-primary/5 whitespace-nowrap"
          >
            <Download className="w-4 h-4" />
            App
          </a>
          <a
            href="/driver"
            className="hidden 2xl:inline-flex px-3 py-2 font-body text-[12px] font-medium tracking-[0.1em] uppercase text-foreground/70 hover:text-primary transition-colors rounded-lg hover:bg-primary/5 whitespace-nowrap"
          >
            Driver
          </a>
          {isAdmin && (
            <a
              href="/dashboard"
              className="px-2 2xl:px-3 py-2 font-body text-[11px] 2xl:text-[12px] font-medium tracking-[0.08em] 2xl:tracking-[0.1em] uppercase text-foreground/70 hover:text-primary transition-colors rounded-lg hover:bg-primary/5 whitespace-nowrap"
            >
              Dashboard
            </a>
          )}
          <a
            href="/login"
            className="px-2 2xl:px-3 py-2 font-body text-[11px] 2xl:text-[12px] font-medium tracking-[0.08em] 2xl:tracking-[0.1em] uppercase text-foreground/70 hover:text-primary transition-colors rounded-lg hover:bg-primary/5 whitespace-nowrap"
          >
            Login
          </a>
          <a
            href="/booking"
            className="btn-primary ml-1 2xl:ml-2 !py-2 !px-3 2xl:!px-5 !text-[11px] 2xl:!text-xs whitespace-nowrap"
          >
            Book Now
          </a>
        </div>

        {/* Mobile / Tablet controls (below lg) */}
        <div className="xl:hidden flex items-center gap-1">
          <button
            onClick={toggleTheme}
            className="p-2.5 text-foreground/60 hover:text-primary transition-colors rounded-lg"
            aria-label="Toggle theme"
          >
            {isDark ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
          </button>
          <button
            className="p-2.5 text-foreground rounded-lg hover:bg-muted/50 transition-colors"
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            aria-label={isMobileMenuOpen ? "Close menu" : "Open menu"}
            aria-expanded={isMobileMenuOpen}
          >
            {isMobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
          </button>
        </div>
      </div>

      {/* Mobile / Tablet Menu (below lg) */}
      <div
        className={`xl:hidden absolute top-full left-0 right-0 bg-background border-b border-border shadow-xl transition-all duration-300 ${
          isMobileMenuOpen ? "opacity-100 visible translate-y-0" : "opacity-0 invisible -translate-y-2 pointer-events-none"
        }`}
        style={{ maxHeight: "calc(100vh - 72px)", overflowY: "auto" }}
      >
        <div className="container mx-auto px-5 py-4 flex flex-col gap-1.5 pb-[max(env(safe-area-inset-bottom),1.5rem)]">
          {navLinks.map((link) => {
            const active = isLinkActive(link);
            return (
              <a
                key={link.name}
                href={link.href}
                aria-current={active ? "page" : undefined}
                className={`flex items-center min-h-[52px] font-body text-[15px] font-medium tracking-wider uppercase transition-colors py-3.5 px-4 rounded-xl border-l-2 ${
                  active
                    ? "text-primary bg-primary/10 border-primary"
                    : "text-foreground/80 hover:text-primary hover:bg-primary/5 border-transparent"
                }`}
                onClick={() => setIsMobileMenuOpen(false)}
              >
                {link.name}
              </a>
            );
          })}

          <div className="h-px bg-border my-2" />

          <a
            href="/install"
            className="flex items-center gap-3 min-h-[52px] font-body text-[15px] font-medium tracking-wider uppercase text-foreground/80 hover:text-primary hover:bg-primary/5 transition-colors py-3.5 px-4 rounded-xl"
            onClick={() => setIsMobileMenuOpen(false)}
          >
            <Download className="w-5 h-5" />
            Get App
          </a>
          <a
            href="/driver"
            className="flex items-center min-h-[52px] font-body text-[15px] font-medium tracking-wider uppercase text-foreground/80 hover:text-primary hover:bg-primary/5 transition-colors py-3.5 px-4 rounded-xl"
            onClick={() => setIsMobileMenuOpen(false)}
          >
            Book Driver
          </a>
          {isAdmin && (
            <a
              href="/dashboard"
              className="flex items-center min-h-[52px] font-body text-[15px] font-medium tracking-wider uppercase text-foreground/80 hover:text-primary hover:bg-primary/5 transition-colors py-3.5 px-4 rounded-xl"
              onClick={() => setIsMobileMenuOpen(false)}
            >
              Dashboard
            </a>
          )}
          <a
            href="/login"
            className="flex items-center min-h-[52px] font-body text-[15px] font-medium tracking-wider uppercase text-foreground/80 hover:text-primary hover:bg-primary/5 transition-colors py-3.5 px-4 rounded-xl"
            onClick={() => setIsMobileMenuOpen(false)}
          >
            Login / Sign Up
          </a>
          <a
            href="/booking"
            className="btn-primary mt-4 w-full text-center min-h-[52px] flex items-center justify-center"
            onClick={() => setIsMobileMenuOpen(false)}
          >
            Book Now
          </a>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
