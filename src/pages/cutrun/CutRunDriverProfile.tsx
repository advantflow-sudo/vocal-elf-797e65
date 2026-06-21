import { useMemo, useState } from "react";
import { Link, useParams, useNavigate } from "react-router-dom";
import { ArrowLeft, MapPin, Star, ShieldCheck, Clock, Scissors, CheckCircle2, PoundSterling } from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { DRIVERS, SERVICE_PRICES } from "@/data/cutrunDrivers";

const initials = (n: string) => n.split(/\s+/).map(p => p[0]).slice(0, 2).join("").toUpperCase();
const gradientFor = (seed: string) => {
  const hues = [42, 200, 160, 280, 320, 20, 100, 240];
  const h = hues[seed.charCodeAt(0) % hues.length];
  return `linear-gradient(135deg, hsl(${h} 50% 22%), hsl(${(h + 40) % 360} 60% 38%))`;
};

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const TIME_SLOTS = ["09:00", "10:30", "12:00", "13:30", "15:00", "16:30"];

const CutRunDriverProfile = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const driver = useMemo(() => DRIVERS.find(d => d.id === id), [id]);

  const [bookingOpen, setBookingOpen] = useState(false);
  const [step, setStep] = useState(1);
  const [service, setService] = useState("");
  const [date, setDate] = useState("");
  const [slot, setSlot] = useState("");
  const [address, setAddress] = useState("");
  const [note, setNote] = useState("");
  const [done, setDone] = useState(false);

  const price = service ? SERVICE_PRICES[service] : 0;

  if (!driver) {
    return (
      <div className="min-h-screen bg-background">
        <Navbar />
        <div className="pt-32 container mx-auto px-6 text-center">
          <p className="text-muted-foreground">Driver not found.</p>
          <Link to="/cutrun"><Button className="mt-4">Back to CutRun</Button></Link>
        </div>
      </div>
    );
  }

  const resetBooking = () => {
    setStep(1); setService(""); setDate(""); setSlot(""); setAddress(""); setNote(""); setDone(false);
  };

  const openBooking = () => { resetBooking(); setBookingOpen(true); };

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Navbar />
      <main className="flex-1 pt-[calc(var(--nav-h)+1rem)] pb-24">
        <div className="container mx-auto px-4 sm:px-6">
          <button
            onClick={() => navigate(-1)}
            className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-primary mb-6"
          >
            <ArrowLeft className="w-4 h-4" /> Back
          </button>

          {/* Header */}
          <div className="bg-card border border-border rounded-2xl p-6 sm:p-8">
            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-5">
              <div
                className="w-24 h-24 rounded-full flex items-center justify-center text-2xl font-display font-semibold text-white shrink-0"
                style={{ background: gradientFor(driver.name) }}
              >
                {initials(driver.name)}
              </div>
              <div className="flex-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <h1 className="font-display text-3xl sm:text-4xl">{driver.name}</h1>
                  <span className="inline-flex items-center gap-1 text-xs uppercase tracking-wider text-green-400 bg-green-500/10 border border-green-500/30 px-2 py-0.5 rounded">
                    <ShieldCheck className="w-3.5 h-3.5" /> DBS Verified
                  </span>
                </div>
                <div className="flex items-center gap-4 text-sm text-muted-foreground mt-1.5">
                  <span className="flex items-center gap-1"><MapPin className="w-4 h-4" /> {driver.city}</span>
                  <span className="flex items-center gap-1 text-primary"><Star className="w-4 h-4 fill-primary" /> {driver.rating}</span>
                  <span>{driver.jobs} jobs · {driver.years} yrs</span>
                </div>
              </div>
              <Button size="lg" onClick={openBooking} className="w-full sm:w-auto">Book Now</Button>
            </div>
          </div>

          <div className="grid lg:grid-cols-3 gap-5 mt-5">
            {/* About + specialisms */}
            <div className="lg:col-span-2 space-y-5">
              <div className="bg-card border border-border rounded-2xl p-6">
                <h2 className="font-display text-xl mb-2">About</h2>
                <p className="text-muted-foreground text-sm leading-relaxed">{driver.bio}</p>
              </div>

              <div className="bg-card border border-border rounded-2xl p-6">
                <h2 className="font-display text-xl mb-4">Specialisms</h2>
                <div className="flex flex-wrap gap-2">
                  {driver.specialisms.map(s => (
                    <Badge key={s} variant="secondary" className="gap-1 py-1.5 px-3">
                      <Scissors className="w-3 h-3" /> {s}
                    </Badge>
                  ))}
                </div>
              </div>

              {/* Portfolio */}
              <div className="bg-card border border-border rounded-2xl p-6">
                <h2 className="font-display text-xl mb-4">Portfolio</h2>
                <div className="grid grid-cols-2 gap-3">
                  {driver.gallery.map((g, i) => (
                    <div
                      key={i}
                      className="aspect-square rounded-xl border border-border flex items-center justify-center text-white/40 text-xs"
                      style={{ background: gradientFor(g) }}
                    >
                      Cut #{i + 1}
                    </div>
                  ))}
                </div>
              </div>

              {/* Reviews */}
              {driver.reviews.length > 0 && (
                <div className="bg-card border border-border rounded-2xl p-6">
                  <h2 className="font-display text-xl mb-4">Reviews</h2>
                  <div className="space-y-3">
                    {driver.reviews.map((r, i) => (
                      <div key={i} className="p-4 bg-secondary rounded-xl">
                        <div className="flex items-center justify-between">
                          <span className="font-medium text-sm">{r.name}</span>
                          <span className="text-primary text-xs flex items-center gap-0.5">
                            {Array.from({ length: r.rating }).map((_, j) => <Star key={j} className="w-3 h-3 fill-primary" />)}
                          </span>
                        </div>
                        <p className="text-sm text-muted-foreground mt-1">{r.comment}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Right column */}
            <div className="space-y-5">
              {/* Availability */}
              <div className="bg-card border border-border rounded-2xl p-6">
                <h2 className="font-display text-xl mb-4 flex items-center gap-2"><Clock className="w-4 h-4 text-primary" /> Availability</h2>
                <div className="grid grid-cols-7 gap-1.5">
                  {DAYS.map((d, i) => {
                    const avail = i < 6; // Mon–Sat
                    return (
                      <div
                        key={d}
                        className={`text-center py-2.5 rounded-lg text-xs border ${
                          avail ? "border-primary/30 bg-primary/5 text-primary" : "border-border text-muted-foreground/50"
                        }`}
                      >
                        <div className="font-medium">{d}</div>
                        <div className="mt-0.5 text-[10px]">{avail ? "Open" : "Off"}</div>
                      </div>
                    );
                  })}
                </div>
                <p className="text-[11px] text-muted-foreground mt-3">Mon–Sat 09:00–17:00 · 30 min slots</p>
              </div>

              {/* Pricing */}
              <div className="bg-card border border-border rounded-2xl p-6">
                <h2 className="font-display text-xl mb-4 flex items-center gap-2"><PoundSterling className="w-4 h-4 text-primary" /> Pricing</h2>
                <div className="divide-y divide-border">
                  {driver.specialisms.map(s => (
                    <div key={s} className="flex items-center justify-between py-2.5 text-sm">
                      <span>{s}</span>
                      <span className="text-primary font-medium">£{SERVICE_PRICES[s]}</span>
                    </div>
                  ))}
                </div>
                <Button className="w-full mt-5" onClick={openBooking}>Book Now</Button>
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Booking flow */}
      <Dialog open={bookingOpen} onOpenChange={setBookingOpen}>
        <DialogContent className="max-w-md">
          {done ? (
            <div className="text-center py-6">
              <div className="w-14 h-14 rounded-full bg-green-500/15 border border-green-500/30 mx-auto flex items-center justify-center">
                <CheckCircle2 className="w-7 h-7 text-green-400" />
              </div>
              <h3 className="font-display text-2xl mt-4">Booking confirmed!</h3>
              <p className="text-sm text-muted-foreground mt-2">Your barber is on the way.</p>
              <Button className="mt-6 w-full" onClick={() => setBookingOpen(false)}>Done</Button>
            </div>
          ) : (
            <>
              <DialogHeader>
                <DialogTitle>Book {driver.name}</DialogTitle>
                <DialogDescription>Step {step} of 3</DialogDescription>
              </DialogHeader>

              <div className="flex gap-1.5 mb-4">
                {[1, 2, 3].map(s => (
                  <div key={s} className={`flex-1 h-1 rounded-full ${s <= step ? "bg-primary" : "bg-muted"}`} />
                ))}
              </div>

              {step === 1 && (
                <div className="space-y-4">
                  <div>
                    <Label>Service</Label>
                    <div className="flex flex-wrap gap-2 mt-2">
                      {driver.specialisms.map(s => (
                        <button
                          key={s}
                          onClick={() => setService(s)}
                          className={`px-3 py-1.5 rounded-full text-xs border transition-colors ${
                            service === s ? "bg-primary text-primary-foreground border-primary" : "bg-card border-border hover:border-primary/40"
                          }`}
                        >
                          {s} · £{SERVICE_PRICES[s]}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <Label htmlFor="d">Date</Label>
                    <Input id="d" type="date" value={date} onChange={e => setDate(e.target.value)} />
                  </div>
                  <div>
                    <Label>Time slot</Label>
                    <div className="flex flex-wrap gap-2 mt-2">
                      {TIME_SLOTS.map(t => (
                        <button
                          key={t}
                          onClick={() => setSlot(t)}
                          className={`px-3 py-1.5 rounded-full text-xs border ${
                            slot === t ? "bg-primary text-primary-foreground border-primary" : "bg-card border-border hover:border-primary/40"
                          }`}
                        >
                          {t}
                        </button>
                      ))}
                    </div>
                  </div>
                  <Button
                    className="w-full"
                    disabled={!service || !date || !slot}
                    onClick={() => setStep(2)}
                  >Continue</Button>
                </div>
              )}

              {step === 2 && (
                <div className="space-y-4">
                  <div>
                    <Label htmlFor="ad">Address</Label>
                    <div className="relative">
                      <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                      <Input id="ad" value={address} onChange={e => setAddress(e.target.value)} className="pl-9" placeholder="12 King Street, London, SW1A 1AA" />
                    </div>
                  </div>
                  <div>
                    <Label htmlFor="nt">Note to driver (optional)</Label>
                    <Textarea id="nt" rows={3} value={note} onChange={e => setNote(e.target.value)} placeholder="Gate code, parking info, hair type…" />
                  </div>
                  <div className="flex gap-2">
                    <Button variant="outline" className="flex-1" onClick={() => setStep(1)}>Back</Button>
                    <Button className="flex-1" disabled={!address} onClick={() => setStep(3)}>Continue</Button>
                  </div>
                </div>
              )}

              {step === 3 && (
                <div className="space-y-4">
                  <div className="bg-secondary rounded-xl p-4 space-y-2 text-sm">
                    <div className="flex justify-between"><span className="text-muted-foreground">Driver</span><span>{driver.name}</span></div>
                    <div className="flex justify-between"><span className="text-muted-foreground">Service</span><span>{service}</span></div>
                    <div className="flex justify-between"><span className="text-muted-foreground">Date & time</span><span>{date} · {slot}</span></div>
                    <div className="flex justify-between"><span className="text-muted-foreground">Address</span><span className="text-right max-w-[60%] truncate">{address}</span></div>
                    <div className="border-t border-border pt-2 mt-2 flex justify-between">
                      <span className="text-muted-foreground">Total</span><span className="text-primary font-display text-lg">£{price}</span>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <Button variant="outline" className="flex-1" onClick={() => setStep(2)}>Back</Button>
                    <Button className="flex-1" onClick={() => setDone(true)}>Confirm & Book</Button>
                  </div>
                </div>
              )}
            </>
          )}
        </DialogContent>
      </Dialog>

      <Footer />
    </div>
  );
};

export default CutRunDriverProfile;
