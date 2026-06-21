import { useEffect, useMemo, useState } from "react";
import { Car, MapPin, Star, Clock, CheckCircle2, Truck, Sparkles, PoundSterling, Users, TrendingUp, ArrowRight } from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Progress } from "@/components/ui/progress";
import { toast } from "sonner";
import { useAuth } from "@/hooks/useAuth";
import { DRIVERS, REGIONS, SERVICES, SERVICE_PRICES, type Driver } from "@/data/cutrunDrivers";
import { supabase } from "@/integrations/supabase/client";

const OWNER_EMAILS = ["martynbarbers0@gmail.com", "advantflow@gmail.com"];

interface CutRunBooking {
  id: string;
  clientName: string;
  phone: string;
  address: string;
  service: string;
  time: string;
  notes: string;
  driverId?: string;
  driverName?: string;
  price: number;
  status: "Pending" | "Confirmed" | "Picking up" | "On route" | "Complete";
  createdAt: string;
}

const STORAGE_KEY = "cutrun_bookings_v1";
const APPS_KEY = "cutrun_applications_v1";

const loadBookings = (): CutRunBooking[] => {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]"); } catch { return []; }
};
const saveBookings = (b: CutRunBooking[]) => localStorage.setItem(STORAGE_KEY, JSON.stringify(b));

const initials = (name: string) =>
  name.split(/\s+/).map(p => p[0]).slice(0, 2).join("").toUpperCase();

const gradientFor = (seed: string) => {
  const hues = [42, 200, 160, 280, 320, 20, 100, 240];
  const h = hues[seed.charCodeAt(0) % hues.length];
  return `linear-gradient(135deg, hsl(${h} 60% 25%), hsl(${(h + 40) % 360} 70% 45%))`;
};

const STATUSES: CutRunBooking["status"][] = ["Pending", "Confirmed", "Picking up", "On route", "Complete"];
const statusColor = (s: CutRunBooking["status"]) => {
  switch (s) {
    case "Pending": return "bg-muted text-muted-foreground";
    case "Confirmed": return "bg-blue-500/15 text-blue-400 border-blue-500/30";
    case "Picking up": return "bg-amber-500/15 text-amber-400 border-amber-500/30";
    case "On route": return "bg-primary/15 text-primary border-primary/30";
    case "Complete": return "bg-green-500/15 text-green-400 border-green-500/30";
  }
};

// ---------- Sub components ----------

const BookDriverForm = ({ preselectedDriver, onBooked }: { preselectedDriver?: Driver; onBooked?: () => void }) => {
  const [form, setForm] = useState({
    clientName: "",
    phone: "+44 ",
    address: "",
    postcode: "",
    service: "",
    time: "",
    notes: "",
  });

  const price = form.service ? SERVICE_PRICES[form.service] : 0;

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.clientName || !form.phone || !form.address || !form.postcode || !form.service || !form.time) {
      toast.error("Please fill in all required fields");
      return;
    }
    if (!/^\+44\s?\d/.test(form.phone)) {
      toast.error("Phone must start with +44");
      return;
    }
    const ukPostcode = /^[A-Z]{1,2}\d[A-Z\d]?\s*\d[A-Z]{2}$/i;
    if (!ukPostcode.test(form.postcode.trim())) {
      toast.error("Please enter a valid UK postcode");
      return;
    }
    const booking: CutRunBooking = {
      id: crypto.randomUUID(),
      clientName: form.clientName,
      phone: form.phone,
      address: `${form.address}, ${form.postcode.toUpperCase()}`,
      service: form.service,
      time: form.time,
      notes: form.notes,
      driverId: preselectedDriver?.id,
      driverName: preselectedDriver?.name,
      price,
      status: "Pending",
      createdAt: new Date().toISOString(),
    };
    const all = loadBookings();
    all.unshift(booking);
    saveBookings(all);
    toast.success(`Booking confirmed — £${price} ${preselectedDriver ? `with ${preselectedDriver.name}` : ""}`);
    setForm({ clientName: "", phone: "+44 ", address: "", postcode: "", service: "", time: "", notes: "" });
    onBooked?.();
  };

  return (
    <form onSubmit={submit} className="grid gap-4">
      {preselectedDriver && (
        <div className="flex items-center gap-3 p-3 rounded-lg bg-primary/10 border border-primary/20">
          <div className="w-10 h-10 rounded-full bg-primary text-primary-foreground flex items-center justify-center font-display font-semibold">
            {initials(preselectedDriver.name)}
          </div>
          <div>
            <div className="font-medium">Booking with {preselectedDriver.name}</div>
            <div className="text-xs text-muted-foreground">{preselectedDriver.city} · ★ {preselectedDriver.rating}</div>
          </div>
        </div>
      )}
      <div className="grid sm:grid-cols-2 gap-4">
        <div>
          <Label htmlFor="cn">Full name *</Label>
          <Input id="cn" value={form.clientName} onChange={e => setForm({ ...form, clientName: e.target.value })} placeholder="John Smith" />
        </div>
        <div>
          <Label htmlFor="ph">Mobile (+44) *</Label>
          <Input id="ph" value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} placeholder="+44 7700 900123" />
        </div>
      </div>
      <div className="grid sm:grid-cols-[1fr_160px] gap-4">
        <div>
          <Label htmlFor="ad">Full UK address *</Label>
          <Input id="ad" value={form.address} onChange={e => setForm({ ...form, address: e.target.value })} placeholder="12 King Street, Milton Keynes" />
        </div>
        <div>
          <Label htmlFor="pc">Postcode *</Label>
          <Input id="pc" value={form.postcode} onChange={e => setForm({ ...form, postcode: e.target.value.toUpperCase() })} placeholder="MK9 1AA" />
        </div>
      </div>
      <div className="grid sm:grid-cols-2 gap-4">
        <div>
          <Label>Service *</Label>
          <Select value={form.service} onValueChange={v => setForm({ ...form, service: v })}>
            <SelectTrigger><SelectValue placeholder="Choose service" /></SelectTrigger>
            <SelectContent>
              {SERVICES.map(s => (
                <SelectItem key={s} value={s}>{s} — £{SERVICE_PRICES[s]}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div>
          <Label htmlFor="tm">Preferred time *</Label>
          <Input id="tm" type="datetime-local" value={form.time} onChange={e => setForm({ ...form, time: e.target.value })} />
        </div>
      </div>
      <div>
        <Label htmlFor="nt">Notes for driver</Label>
        <Textarea id="nt" value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })} placeholder="Gate code, parking info, hair type, etc." rows={3} />
      </div>
      <div className="flex items-center justify-between p-4 rounded-lg bg-secondary border border-border">
        <span className="text-sm text-muted-foreground">Total</span>
        <span className="font-display text-2xl text-primary">£{price || "—"}</span>
      </div>
      <Button type="submit" className="w-full" size="lg">
        <Car className="w-4 h-4" /> Confirm booking
      </Button>
    </form>
  );
};

const DriverCard = ({ driver, onOpen }: { driver: Driver; onOpen: () => void }) => (
  <button
    onClick={onOpen}
    className="text-left bg-card border border-border rounded-2xl p-5 hover:border-primary/40 transition-all hover:shadow-[var(--shadow-card-hover)] group"
  >
    <div className="flex items-start gap-4">
      <div
        className="w-16 h-16 rounded-xl flex items-center justify-center text-xl font-display font-semibold text-white shrink-0"
        style={{ background: gradientFor(driver.name) }}
      >
        {initials(driver.name)}
      </div>
      <div className="flex-1 min-w-0">
        <h3 className="font-display text-lg group-hover:text-primary transition-colors">{driver.name}</h3>
        <div className="flex items-center gap-1 text-sm text-muted-foreground">
          <MapPin className="w-3.5 h-3.5" /> {driver.city}
        </div>
        <div className="flex items-center gap-3 mt-1.5 text-sm">
          <span className="flex items-center gap-1 text-primary">
            <Star className="w-3.5 h-3.5 fill-primary" /> {driver.rating}
          </span>
          <span className="text-muted-foreground">{driver.jobs} jobs</span>
          <span className="text-muted-foreground">{driver.years}y exp</span>
        </div>
      </div>
    </div>
    <div className="flex flex-wrap gap-1.5 mt-4">
      {driver.specialisms.map(s => (
        <Badge key={s} variant="outline" className="text-xs">{s}</Badge>
      ))}
    </div>
  </button>
);

const DriverModal = ({ driver, open, onOpenChange, onBook }: {
  driver: Driver | null;
  open: boolean;
  onOpenChange: (v: boolean) => void;
  onBook: (d: Driver) => void;
}) => {
  if (!driver) return null;
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <div className="flex items-center gap-4">
            <div
              className="w-16 h-16 rounded-xl flex items-center justify-center text-xl font-display font-semibold text-white"
              style={{ background: gradientFor(driver.name) }}
            >
              {initials(driver.name)}
            </div>
            <div>
              <DialogTitle className="font-display text-2xl">{driver.name}</DialogTitle>
              <DialogDescription className="flex items-center gap-3">
                <span className="flex items-center gap-1"><MapPin className="w-3 h-3" />{driver.city}</span>
                <span className="flex items-center gap-1 text-primary"><Star className="w-3 h-3 fill-primary" />{driver.rating}</span>
                <span>{driver.jobs} jobs</span>
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="space-y-5">
          <p className="text-sm text-muted-foreground">{driver.bio}</p>

          <div>
            <h4 className="font-display text-sm uppercase tracking-wider text-muted-foreground mb-2">Specialisms</h4>
            <div className="flex flex-wrap gap-1.5">
              {driver.specialisms.map(s => <Badge key={s}>{s}</Badge>)}
            </div>
          </div>

          <div>
            <h4 className="font-display text-sm uppercase tracking-wider text-muted-foreground mb-2">Portfolio</h4>
            <div className="grid grid-cols-4 gap-2">
              {driver.gallery.map((g, i) => (
                <div key={i} className="aspect-square rounded-lg" style={{ background: gradientFor(g + driver.id) }} />
              ))}
            </div>
          </div>

          <div>
            <h4 className="font-display text-sm uppercase tracking-wider text-muted-foreground mb-2">Client reviews</h4>
            <div className="space-y-2">
              {driver.reviews.map((r, i) => (
                <div key={i} className="p-3 rounded-lg bg-secondary border border-border">
                  <div className="flex items-center justify-between">
                    <span className="font-medium text-sm">{r.name}</span>
                    <span className="flex items-center gap-0.5 text-primary text-sm">
                      {Array.from({ length: r.rating }).map((_, j) => <Star key={j} className="w-3 h-3 fill-primary" />)}
                    </span>
                  </div>
                  <p className="text-sm text-muted-foreground mt-1">{r.comment}</p>
                </div>
              ))}
            </div>
          </div>

          <Button className="w-full" size="lg" onClick={() => onBook(driver)}>
            Book this driver <ArrowRight className="w-4 h-4" />
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

const JoinDriverForm = () => {
  const [form, setForm] = useState({
    name: "", phone: "+44 ", postcode: "", years: "", specialism: "", about: "",
  });
  const steps = [
    { label: "Apply", icon: Sparkles },
    { label: "Portfolio review", icon: Star },
    { label: "DBS check", icon: CheckCircle2 },
    { label: "Go live", icon: Truck },
  ];

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name || !form.phone || !form.postcode || !form.years || !form.specialism) {
      toast.error("Please fill in all required fields");
      return;
    }
    const apps = JSON.parse(localStorage.getItem(APPS_KEY) || "[]");
    apps.unshift({ ...form, id: crypto.randomUUID(), createdAt: new Date().toISOString() });
    localStorage.setItem(APPS_KEY, JSON.stringify(apps));
    toast.success("Application submitted — we'll be in touch within 48 hours");
    setForm({ name: "", phone: "+44 ", postcode: "", years: "", specialism: "", about: "" });
  };

  return (
    <div className="grid lg:grid-cols-[1fr_320px] gap-8">
      <form onSubmit={submit} className="space-y-4">
        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <Label>Full name *</Label>
            <Input value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} />
          </div>
          <div>
            <Label>Mobile (+44) *</Label>
            <Input value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} />
          </div>
        </div>
        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <Label>Postcode *</Label>
            <Input value={form.postcode} onChange={e => setForm({ ...form, postcode: e.target.value.toUpperCase() })} placeholder="MK9 1AA" />
          </div>
          <div>
            <Label>Years of experience *</Label>
            <Select value={form.years} onValueChange={v => setForm({ ...form, years: v })}>
              <SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger>
              <SelectContent>
                {["1-2", "3-5", "6-9", "10+"].map(y => <SelectItem key={y} value={y}>{y} years</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
        </div>
        <div>
          <Label>Primary specialism *</Label>
          <Select value={form.specialism} onValueChange={v => setForm({ ...form, specialism: v })}>
            <SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger>
            <SelectContent>
              {SERVICES.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
        <div>
          <Label>About me</Label>
          <Textarea rows={4} value={form.about} onChange={e => setForm({ ...form, about: e.target.value })} placeholder="Tell us about your experience, the clients you've worked with, and your style." />
        </div>
        <Button type="submit" size="lg" className="w-full sm:w-auto">Submit application</Button>
      </form>

      <div className="space-y-4">
        <Card className="bg-primary/5 border-primary/20">
          <CardHeader>
            <CardTitle className="font-display text-xl flex items-center gap-2">
              <PoundSterling className="w-5 h-5 text-primary" /> Earn £25–£55 per job
            </CardTitle>
            <CardDescription>Plus tips. Set your own hours, choose your area.</CardDescription>
          </CardHeader>
        </Card>
        <div className="space-y-2">
          {steps.map((s, i) => (
            <div key={s.label} className="flex items-center gap-3 p-3 rounded-lg bg-card border border-border">
              <div className="w-8 h-8 rounded-full bg-primary/15 text-primary flex items-center justify-center text-sm font-semibold">{i + 1}</div>
              <s.icon className="w-4 h-4 text-muted-foreground" />
              <span className="text-sm font-medium">{s.label}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

const AdminPanel = () => {
  const [bookings, setBookings] = useState<CutRunBooking[]>([]);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    setBookings(loadBookings());
  }, [tick]);

  const updateStatus = async (id: string, status: CutRunBooking["status"]) => {
    const current = loadBookings().find(b => b.id === id);
    const all = loadBookings().map(b => b.id === id ? { ...b, status } : b);
    saveBookings(all);
    setTick(t => t + 1);

    // Persist audit trail to backend (admin-only via RLS)
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (user && current) {
        await (supabase.from as any)("driver_booking_audit_log").insert({
          booking_id: current.id,
          client_name: current.clientName,
          service: current.service,
          driver_name: current.driverName ?? null,
          old_status: current.status,
          new_status: status,
          action: "status_change",
          user_id: user.id,
        });
      }
    } catch (err) {
      console.warn("Audit log write failed", err);
    }
  };

  const today = new Date().toISOString().slice(0, 10);
  const todayBookings = bookings.filter(b => b.createdAt.slice(0, 10) === today);
  const todayRevenue = todayBookings.reduce((s, b) => s + b.price, 0);
  const avgRating = (DRIVERS.reduce((s, d) => s + d.rating, 0) / DRIVERS.length).toFixed(2);

  // Mock weekly earnings (with some real data factored in)
  const weeklyTarget = 800;
  const driverEarnings = DRIVERS.slice(0, 5).map((d, i) => {
    const base = [620, 540, 410, 720, 380][i];
    const realBoost = bookings.filter(b => b.driverId === d.id).reduce((s, b) => s + b.price, 0);
    return { driver: d, earnings: base + realBoost };
  });

  const stats = [
    { label: "Active drivers", value: DRIVERS.length, icon: Users },
    { label: "Today's bookings", value: todayBookings.length, icon: Truck },
    { label: "Avg rating", value: `★ ${avgRating}`, icon: Star },
    { label: "Today's revenue", value: `£${todayRevenue}`, icon: PoundSterling },
  ];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map(s => (
          <Card key={s.label}>
            <CardContent className="p-5">
              <div className="flex items-center justify-between">
                <s.icon className="w-5 h-5 text-primary" />
                <span className="text-xs text-muted-foreground uppercase tracking-wider">{s.label}</span>
              </div>
              <div className="font-display text-3xl mt-3">{s.value}</div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid lg:grid-cols-[1.6fr_1fr] gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="font-display flex items-center gap-2">
              <Truck className="w-5 h-5 text-primary" /> Live bookings
            </CardTitle>
            <CardDescription>All CutRun deliveries — tap status to advance</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            {bookings.length === 0 && (
              <p className="text-sm text-muted-foreground text-center py-8">No bookings yet.</p>
            )}
            {bookings.map(b => {
              const driver = DRIVERS.find(d => d.id === b.driverId);
              const dn = b.driverName || "Unassigned";
              return (
                <div key={b.id} className="flex items-center gap-3 p-3 rounded-lg border border-border bg-secondary/50">
                  <div
                    className="w-10 h-10 rounded-full flex items-center justify-center text-sm font-semibold text-white shrink-0"
                    style={{ background: driver ? gradientFor(driver.name) : "hsl(var(--muted))" }}
                  >
                    {initials(dn)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 text-sm">
                      <span className="font-medium truncate">{b.clientName}</span>
                      <span className="text-muted-foreground">·</span>
                      <span className="text-muted-foreground text-xs truncate">{b.service}</span>
                    </div>
                    <div className="text-xs text-muted-foreground truncate flex items-center gap-1">
                      <MapPin className="w-3 h-3" /> {b.address}
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <button
                      onClick={() => {
                        const idx = STATUSES.indexOf(b.status);
                        updateStatus(b.id, STATUSES[(idx + 1) % STATUSES.length]);
                      }}
                      className={`text-xs px-2 py-1 rounded-md border ${statusColor(b.status)}`}
                    >
                      {b.status}
                    </button>
                    <div className="font-display text-primary mt-1">£{b.price}</div>
                  </div>
                </div>
              );
            })}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="font-display flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-primary" /> Weekly earnings
            </CardTitle>
            <CardDescription>Target £{weeklyTarget}/driver</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {driverEarnings.map(({ driver, earnings }) => (
              <div key={driver.id}>
                <div className="flex justify-between text-sm mb-1.5">
                  <span className="font-medium">{driver.name}</span>
                  <span className="text-primary">£{earnings}</span>
                </div>
                <Progress value={Math.min(100, (earnings / weeklyTarget) * 100)} />
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

// ---------- Main page ----------

const DriverDelivery = () => {
  const { user } = useAuth();
  const isAdmin = !!user && OWNER_EMAILS.includes(user.email || "");
  const [region, setRegion] = useState<string>("All UK");
  const [selectedDriver, setSelectedDriver] = useState<Driver | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [tab, setTab] = useState("find");
  const [bookingDriver, setBookingDriver] = useState<Driver | undefined>(undefined);

  const filtered = useMemo(() => {
    if (region === "All UK") return DRIVERS;
    return DRIVERS.filter(d => d.region === region);
  }, [region]);

  return (
    <div className="min-h-screen bg-background text-foreground">
      <Navbar />

      {/* Hero */}
      <section className="pt-32 pb-12 px-6 border-b border-border bg-gradient-to-b from-primary/5 to-background">
        <div className="container mx-auto max-w-5xl text-center">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-primary/10 border border-primary/20 text-primary text-xs uppercase tracking-[0.2em] mb-6">
            <Truck className="w-3.5 h-3.5" /> CutRun · UK-wide
          </div>
          <h1 className="font-display text-4xl md:text-6xl mb-4">
            A barber, <span className="text-primary italic">to your door</span>.
          </h1>
          <p className="text-muted-foreground max-w-2xl mx-auto text-lg">
            The UK's premium mobile barber network. Book a vetted driver to come to your home, hotel, studio or training ground — anywhere in the UK.
          </p>
        </div>
      </section>

      <section className="py-12 px-6">
        <div className="container mx-auto max-w-6xl">
          <Tabs value={tab} onValueChange={setTab}>
            <TabsList className="grid w-full sm:w-auto sm:inline-grid grid-cols-2 sm:grid-cols-4 mb-8 h-auto">
              <TabsTrigger value="find" className="py-2.5">Find a driver</TabsTrigger>
              <TabsTrigger value="book" className="py-2.5">Book a driver</TabsTrigger>
              <TabsTrigger value="join" className="py-2.5">Join as driver</TabsTrigger>
              {isAdmin && <TabsTrigger value="admin" className="py-2.5">Dashboard</TabsTrigger>}
            </TabsList>

            <TabsContent value="find" className="space-y-6">
              <div className="flex flex-wrap gap-2">
                {REGIONS.map(r => (
                  <button
                    key={r}
                    onClick={() => setRegion(r)}
                    className={`px-4 py-2 rounded-full text-sm border transition-all ${
                      region === r
                        ? "bg-primary text-primary-foreground border-primary"
                        : "bg-card border-border text-muted-foreground hover:text-foreground hover:border-primary/40"
                    }`}
                  >
                    {r}
                  </button>
                ))}
              </div>
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {filtered.map(d => (
                  <DriverCard
                    key={d.id}
                    driver={d}
                    onOpen={() => { setSelectedDriver(d); setModalOpen(true); }}
                  />
                ))}
                {filtered.length === 0 && (
                  <p className="col-span-full text-center text-muted-foreground py-12">No drivers in this region yet.</p>
                )}
              </div>
            </TabsContent>

            <TabsContent value="book">
              <Card className="max-w-2xl mx-auto">
                <CardHeader>
                  <CardTitle className="font-display flex items-center gap-2">
                    <Clock className="w-5 h-5 text-primary" /> Book a driver
                  </CardTitle>
                  <CardDescription>
                    We'll match you with the closest available barber in your area.
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <BookDriverForm
                    preselectedDriver={bookingDriver}
                    onBooked={() => { setBookingDriver(undefined); setTab("find"); }}
                  />
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="join">
              <Card>
                <CardHeader>
                  <CardTitle className="font-display flex items-center gap-2">
                    <Sparkles className="w-5 h-5 text-primary" /> Join the CutRun network
                  </CardTitle>
                  <CardDescription>
                    Apply in 2 minutes. We review applications within 48 hours.
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <JoinDriverForm />
                </CardContent>
              </Card>
            </TabsContent>

            {isAdmin && (
              <TabsContent value="admin">
                <AdminPanel />
              </TabsContent>
            )}
          </Tabs>
        </div>
      </section>

      <DriverModal
        driver={selectedDriver}
        open={modalOpen}
        onOpenChange={setModalOpen}
        onBook={(d) => {
          setBookingDriver(d);
          setModalOpen(false);
          setTab("book");
          window.scrollTo({ top: 0, behavior: "smooth" });
        }}
      />

      <Footer />
    </div>
  );
};

export default DriverDelivery;
