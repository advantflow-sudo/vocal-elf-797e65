import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { MapPin, Search, Star, ShieldCheck, Car, ArrowRight, ChevronRight } from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { DRIVERS, REGIONS, type Driver } from "@/data/cutrunDrivers";

const initials = (n: string) => n.split(/\s+/).map(p => p[0]).slice(0, 2).join("").toUpperCase();
const gradientFor = (seed: string) => {
  const hues = [42, 200, 160, 280, 320, 20, 100, 240];
  const h = hues[seed.charCodeAt(0) % hues.length];
  return `linear-gradient(135deg, hsl(${h} 50% 22%), hsl(${(h + 40) % 360} 60% 38%))`;
};

const DriverCard = ({ d }: { d: Driver }) => (
  <Link
    to={`/cutrun/drivers/${d.id}`}
    className="block bg-card border border-border rounded-2xl p-5 hover:border-primary/40 transition-all"
  >
    <div className="flex items-start gap-4">
      <div
        className="w-14 h-14 rounded-full flex items-center justify-center text-base font-display font-semibold text-white shrink-0"
        style={{ background: gradientFor(d.name) }}
      >
        {initials(d.name)}
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          <h3 className="font-display text-lg leading-tight">{d.name}</h3>
          <span className="inline-flex items-center gap-1 text-[10px] uppercase tracking-wider text-green-400 bg-green-500/10 border border-green-500/30 px-1.5 py-0.5 rounded">
            <ShieldCheck className="w-3 h-3" /> DBS
          </span>
        </div>
        <div className="flex items-center gap-1 text-xs text-muted-foreground mt-0.5">
          <MapPin className="w-3 h-3" /> {d.city}
        </div>
        <div className="flex items-center gap-1 text-sm mt-1 text-primary">
          <Star className="w-3.5 h-3.5 fill-primary" /> {d.rating}
          <span className="text-muted-foreground ml-1">({d.jobs} jobs)</span>
        </div>
      </div>
    </div>
    <div className="flex flex-wrap gap-1.5 mt-4">
      {d.specialisms.slice(0, 3).map(s => (
        <Badge key={s} variant="secondary" className="text-[10px] font-normal">{s}</Badge>
      ))}
    </div>
    <div className="flex items-center justify-between mt-4 pt-3 border-t border-border">
      <span className="text-xs text-muted-foreground">{d.years} yrs experience</span>
      <span className="text-xs text-primary inline-flex items-center gap-1">View profile <ChevronRight className="w-3 h-3" /></span>
    </div>
  </Link>
);

const CutRunHome = () => {
  const [query, setQuery] = useState("");
  const [region, setRegion] = useState<string>("All UK");

  const filtered = useMemo(() => {
    return DRIVERS.filter(d => {
      const r = region === "All UK" || d.region === region;
      const q = !query || d.city.toLowerCase().includes(query.toLowerCase()) || d.name.toLowerCase().includes(query.toLowerCase());
      return r && q;
    });
  }, [query, region]);

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Navbar />
      <main className="flex-1 pt-[calc(var(--nav-h)+1rem)] pb-20">
        {/* Hero */}
        <section className="container mx-auto px-4 sm:px-6 pt-8 pb-10">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 border border-primary/20 text-primary text-xs uppercase tracking-wider mb-5">
            <Car className="w-3.5 h-3.5" /> CutRun
          </div>
          <h1 className="font-display text-4xl sm:text-5xl md:text-6xl leading-tight">
            Book a Mobile Barber
            <span className="block bg-gradient-to-r from-[hsl(var(--gold))] to-[hsl(var(--gold-light))] bg-clip-text text-transparent">
              Near You
            </span>
          </h1>
          <p className="mt-4 max-w-xl text-muted-foreground">
            Professional cuts brought to your door. DBS-checked drivers across the UK.
          </p>

          {/* Search */}
          <div className="mt-6 max-w-xl">
            <div className="relative">
              <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                value={query}
                onChange={e => setQuery(e.target.value)}
                placeholder="Search by city, postcode or barber"
                className="pl-10 h-12 bg-card"
              />
              <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            </div>
          </div>

          {/* Region chips */}
          <div className="mt-5 -mx-4 sm:mx-0 overflow-x-auto">
            <div className="flex gap-2 px-4 sm:px-0 min-w-max">
              {REGIONS.map(r => (
                <button
                  key={r}
                  onClick={() => setRegion(r)}
                  className={`px-4 py-2 rounded-full text-xs uppercase tracking-wider border transition-colors whitespace-nowrap ${
                    region === r
                      ? "bg-primary text-primary-foreground border-primary"
                      : "bg-card text-foreground/70 border-border hover:border-primary/40"
                  }`}
                >
                  {r}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-6">
            <a href="#drivers">
              <Button size="lg" className="gap-2">Browse Drivers <ArrowRight className="w-4 h-4" /></Button>
            </a>
          </div>
        </section>

        {/* Driver grid */}
        <section id="drivers" className="container mx-auto px-4 sm:px-6">
          <div className="flex items-end justify-between mb-5">
            <h2 className="font-display text-2xl sm:text-3xl">Available Drivers</h2>
            <span className="text-xs text-muted-foreground">{filtered.length} found</span>
          </div>
          {filtered.length === 0 ? (
            <div className="text-center py-16 text-muted-foreground border border-dashed border-border rounded-2xl">
              No drivers match your search. Try a different region.
            </div>
          ) : (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {filtered.map(d => <DriverCard key={d.id} d={d} />)}
            </div>
          )}
        </section>

        {/* Become a driver footer */}
        <section className="container mx-auto px-4 sm:px-6 mt-16">
          <div className="rounded-2xl border border-border bg-card p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h3 className="font-display text-xl sm:text-2xl">Are you a barber?</h3>
              <p className="text-sm text-muted-foreground mt-1">Join CutRun and start earning with mobile bookings near you.</p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link to="/cutrun/become-driver"><Button variant="outline">Become a Driver</Button></Link>
              <Link to="/cutrun/earnings"><Button variant="ghost">Driver earnings</Button></Link>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
};

export default CutRunHome;
