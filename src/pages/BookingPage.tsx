import { useState, useEffect } from "react";
import { format, addDays, isBefore, startOfDay } from "date-fns";
import { Calendar } from "@/components/ui/calendar";
import { cn } from "@/lib/utils";
import { Check, CalendarIcon, Clock, Scissors, ArrowLeft, Loader2, AlertTriangle, CreditCard, Phone, MapPin, Bell, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { Toaster as Sonner } from "@/components/ui/sonner";
import LoyaltyLookup from "@/components/booking/LoyaltyLookup";
import PushNotificationPrompt from "@/components/PushNotificationPrompt";
import { CheckoutDialog } from "@/components/CheckoutDialog";
import { PaymentTestModeBanner } from "@/components/PaymentTestModeBanner";

type Service = { name: string; price: number; duration: number };

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;

const BookingPage = () => {
  const [step, setStep] = useState<"service" | "date" | "time" | "info" | "confirmed">("service");
  const [services, setServices] = useState<Service[]>([]);
  const [selectedService, setSelectedService] = useState<Service | null>(null);
  const [selectedDate, setSelectedDate] = useState<Date | undefined>();
  const [slots, setSlots] = useState<string[]>([]);
  const [closed, setClosed] = useState(false);
  const [selectedTime, setSelectedTime] = useState<string | null>(null);
  const [clientName, setClientName] = useState("");
  const [phone, setPhone] = useState("");
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [lateAgreed, setLateAgreed] = useState(false);
  const [cancelAgreed, setCancelAgreed] = useState(false);
  const [bookingResult, setBookingResult] = useState<any>(null);
  const [depositOpen, setDepositOpen] = useState(false);

  useEffect(() => {
    const fetchServices = async () => {
      const today = format(new Date(), "yyyy-MM-dd");
      const res = await fetch(`${SUPABASE_URL}/functions/v1/public-booking?date=${today}`);
      const data = await res.json();
      const list: Service[] = data.services || [];
      setServices(list);
      // Pre-select service via ?service=<name> (e.g. "Book my usual")
      const params = new URLSearchParams(window.location.search);
      const preSvc = params.get("service");
      const prePhone = params.get("phone");
      const preName = params.get("name");
      if (prePhone) setPhone(prePhone);
      if (preName) setClientName(preName);
      if (preSvc) {
        const match = list.find(s => s.name.toLowerCase() === preSvc.toLowerCase());
        if (match) {
          setSelectedService(match);
          setStep("date");
        }
      }
    };
    fetchServices();
  }, []);

  const fetchSlots = async (date: Date) => {
    setLoadingSlots(true);
    setClosed(false);
    const dateStr = format(date, "yyyy-MM-dd");
    const res = await fetch(`${SUPABASE_URL}/functions/v1/public-booking?date=${dateStr}`);
    const data = await res.json();
    setSlots(data.slots || []);
    setClosed(data.closed || false);
    setLoadingSlots(false);
  };

  const handleDateSelect = (date: Date | undefined) => {
    if (!date) return;
    setSelectedDate(date);
    setSelectedTime(null);
    fetchSlots(date);
    setStep("time");
  };

  const handleSubmit = async () => {
    if (!selectedService || !selectedDate || !selectedTime || !clientName.trim() || !phone.trim() || !lateAgreed || !cancelAgreed) return;
    setSubmitting(true);
    try {
      const res = await fetch(`${SUPABASE_URL}/functions/v1/public-booking`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          client_name: clientName.trim(),
          phone: phone.trim(),
          service: selectedService.name,
          date: format(selectedDate, "yyyy-MM-dd"),
          time: selectedTime,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Failed to book. Please try again.");
        return;
      }
      setBookingResult(data);
      setStep("confirmed");
    } catch {
      toast.error("Connection error. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const today = startOfDay(new Date());

  return (
    <div className="min-h-screen bg-background">
      <PaymentTestModeBanner />
      <Sonner />
      <CheckoutDialog
        open={depositOpen}
        onOpenChange={setDepositOpen}
        priceId="booking_deposit_5"
        title="Pay £5 deposit to secure your booking"
        metadata={{
          appointment_id: bookingResult?.appointment_id || "",
          client_name: clientName,
          phone,
          payment_type: "deposit",
        }}
        returnUrl={`${window.location.origin}/checkout/return?session_id={CHECKOUT_SESSION_ID}&type=deposit`}
      />
      {/* Header */}
      <header className="border-b border-border">
        <div className="max-w-2xl mx-auto px-6 py-6 flex items-center gap-3">
          <a href="/" className="flex items-center gap-3 group">
            <div className="w-10 h-10 bg-gradient-gold rounded-lg flex items-center justify-center">
              <span className="font-display text-sm font-bold text-primary-foreground">BS</span>
            </div>
            <div>
              <p className="font-display text-lg font-semibold text-foreground group-hover:text-primary transition-colors">BarberSmart</p>
              <p className="font-body text-xs text-muted-foreground">Book Your Appointment</p>
            </div>
          </a>
        </div>
      </header>

      <main className="max-w-2xl mx-auto px-6 py-8">
        {/* Loyalty Points Lookup */}
        {step === "service" && (
          <div className="mb-6">
            <LoyaltyLookup />
          </div>
        )}
        {/* Progress */}
        {step !== "confirmed" && (
          <div className="flex items-center gap-2 mb-8">
            {["service", "date", "time", "info"].map((s, i) => (
              <div key={s} className="flex items-center gap-2">
                <div className={cn(
                  "w-8 h-8 rounded-full flex items-center justify-center font-body text-xs font-bold transition-colors",
                  step === s ? "bg-primary text-primary-foreground" :
                    ["service", "date", "time", "info"].indexOf(step) > i ? "bg-primary/20 text-primary" : "bg-muted text-muted-foreground"
                )}>
                  {["service", "date", "time", "info"].indexOf(step) > i ? <Check className="w-4 h-4" /> : i + 1}
                </div>
                {i < 3 && <div className={cn("w-8 h-px", ["service", "date", "time", "info"].indexOf(step) > i ? "bg-primary" : "bg-border")} />}
              </div>
            ))}
          </div>
        )}

        {/* Step: Service */}
        {step === "service" && (
          <div className="space-y-6 animate-fade-in">
            <div>
              <h1 className="font-display text-2xl font-bold text-foreground">Choose Your Service</h1>
              <p className="font-body text-sm text-muted-foreground mt-1">Select what you'd like to book</p>
            </div>
            <div className="space-y-3">
              {services.map((svc) => (
                <button
                  key={svc.name}
                  onClick={() => { setSelectedService(svc); setStep("date"); }}
                  className={cn(
                    "w-full bg-card border border-border p-5 flex items-center justify-between hover:border-primary/50 transition-all text-left",
                    selectedService?.name === svc.name && "border-primary"
                  )}
                >
                  <div className="flex items-center gap-4">
                    <Scissors className="w-5 h-5 text-primary" />
                    <div>
                      <p className="font-body font-semibold text-foreground">{svc.name}</p>
                      <p className="font-body text-xs text-muted-foreground">{svc.duration} min</p>
                    </div>
                  </div>
                  <span className="font-display text-lg font-bold text-primary">£{svc.price}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Step: Date */}
        {step === "date" && (
          <div className="space-y-6 animate-fade-in">
            <button onClick={() => setStep("service")} className="inline-flex items-center gap-2 font-body text-sm text-muted-foreground hover:text-foreground transition-colors">
              <ArrowLeft className="w-4 h-4" /> Back
            </button>
            <div>
              <h1 className="font-display text-2xl font-bold text-foreground">Choose Your Date</h1>
              <p className="font-body text-sm text-muted-foreground mt-1">
                {selectedService?.name} • £{selectedService?.price}
              </p>
            </div>
            <div className="bg-card border border-border p-4 flex justify-center">
              <Calendar
                mode="single"
                selected={selectedDate}
                onSelect={handleDateSelect}
                disabled={(date) => isBefore(date, today) || date.getDay() === 0 || date > addDays(today, 30)}
                className={cn("p-3 pointer-events-auto")}
              />
            </div>
          </div>
        )}

        {/* Step: Time */}
        {step === "time" && (
          <div className="space-y-6 animate-fade-in">
            <button onClick={() => { setStep("date"); setSelectedTime(null); }} className="inline-flex items-center gap-2 font-body text-sm text-muted-foreground hover:text-foreground transition-colors">
              <ArrowLeft className="w-4 h-4" /> Back
            </button>
            <div>
              <h1 className="font-display text-2xl font-bold text-foreground">Choose Your Time</h1>
              <p className="font-body text-sm text-muted-foreground mt-1">
                {selectedService?.name} • {selectedDate && format(selectedDate, "d MMMM yyyy")}
              </p>
            </div>
            {loadingSlots ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="w-6 h-6 animate-spin text-primary" />
              </div>
            ) : closed ? (
              <div className="bg-card border border-border p-8 text-center">
                <p className="font-body text-muted-foreground">Closed on Sundays. Please choose another day.</p>
              </div>
            ) : slots.length === 0 ? (
              <div className="bg-card border border-border p-8 text-center">
                <p className="font-body text-muted-foreground">No available slots on this day.</p>
              </div>
            ) : (
              <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                {slots.map((slot) => (
                  <button
                    key={slot}
                    onClick={() => { setSelectedTime(slot); setStep("info"); }}
                    className={cn(
                      "bg-card border border-border py-3 font-body text-sm font-medium hover:border-primary hover:text-primary transition-all flex items-center justify-center gap-2",
                      selectedTime === slot && "border-primary text-primary bg-primary/5"
                    )}
                  >
                    <Clock className="w-3.5 h-3.5" />
                    {slot}
                  </button>
                ))}
              </div>
            )}

            {/* Request custom time */}
            <div className="bg-card border border-primary/30 rounded-lg p-5 text-center space-y-3">
              <p className="font-body text-sm text-foreground">
                Don't see a time that works?
              </p>
              <p className="font-body text-xs text-muted-foreground">
                Send a free-form request with your preferred date, time and service — we'll get back to you.
              </p>
              <a
                href={`/#contact?service=${encodeURIComponent(selectedService?.name || "Custom request")}`}
                className="inline-block bg-gradient-gold text-primary-foreground px-6 py-2.5 font-body text-xs font-bold tracking-widest uppercase hover:shadow-gold transition-all rounded-lg"
              >
                Request a Custom Time
              </a>
            </div>
          </div>
        )}

        {/* Step: Info */}
        {step === "info" && (
          <div className="space-y-6 animate-fade-in">
            <button onClick={() => setStep("time")} className="inline-flex items-center gap-2 font-body text-sm text-muted-foreground hover:text-foreground transition-colors">
              <ArrowLeft className="w-4 h-4" /> Back
            </button>
            <div>
              <h1 className="font-display text-2xl font-bold text-foreground">Your Details</h1>
              <p className="font-body text-sm text-muted-foreground mt-1">Confirm your information to complete booking</p>
            </div>

            {/* Booking summary */}
            <div className="bg-card border border-border p-5 space-y-2">
              <div className="flex justify-between">
                <span className="font-body text-sm text-muted-foreground">Service</span>
                <span className="font-body text-sm font-semibold text-foreground">{selectedService?.name}</span>
              </div>
              <div className="flex justify-between">
                <span className="font-body text-sm text-muted-foreground">Date</span>
                <span className="font-body text-sm font-semibold text-foreground">
                  {selectedDate && format(selectedDate, "d MMMM yyyy")}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="font-body text-sm text-muted-foreground">Time</span>
                <span className="font-body text-sm font-semibold text-foreground">{selectedTime}</span>
              </div>
              <div className="flex justify-between border-t border-border pt-2 mt-2">
                <span className="font-body text-sm font-semibold text-foreground">Total</span>
                <span className="font-display text-lg font-bold text-primary">£{selectedService?.price}</span>
              </div>
            </div>

            <div className="space-y-4">
              <div>
                <label className="font-body text-sm text-foreground block mb-1">Full Name *</label>
                <input
                  value={clientName}
                  onChange={(e) => setClientName(e.target.value)}
                  required
                  maxLength={100}
                  placeholder="Your name"
                  className="w-full bg-input border border-border text-foreground px-4 py-2.5 font-body text-sm focus:outline-none focus:border-primary"
                />
              </div>
              <div>
                <label className="font-body text-sm text-foreground block mb-1">Phone *</label>
                <input
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  required
                  maxLength={20}
                  placeholder="+44 7XXX XXXXXX"
                  className="w-full bg-input border border-border text-foreground px-4 py-2.5 font-body text-sm focus:outline-none focus:border-primary"
                />
              </div>
            </div>

            {/* Policies */}
            <div className="bg-card border border-border p-5 space-y-4">
              <div className="flex items-start gap-2 mb-2">
                <AlertTriangle className="w-5 h-5 text-primary flex-shrink-0 mt-0.5" />
                <h3 className="font-display text-sm font-bold text-foreground uppercase tracking-wider">Booking Policies</h3>
              </div>

              {/* Late Policy */}
              <label className="flex items-start gap-3 cursor-pointer group">
                <input
                  type="checkbox"
                  checked={lateAgreed}
                  onChange={(e) => setLateAgreed(e.target.checked)}
                  className="mt-1 w-5 h-5 accent-primary flex-shrink-0"
                />
                <span className="font-body text-xs text-muted-foreground leading-relaxed group-hover:text-foreground transition-colors">
                  I understand there is a <span className="text-primary font-semibold">10-minute grace period</span> for my appointment. 
                  If I arrive more than 10 minutes late, my appointment may be cancelled at the barber's discretion, 
                  and if I am a subscriber, this will count as one of my monthly trims.
                </span>
              </label>

              {/* Cancellation Policy */}
              <label className="flex items-start gap-3 cursor-pointer group">
                <input
                  type="checkbox"
                  checked={cancelAgreed}
                  onChange={(e) => setCancelAgreed(e.target.checked)}
                  className="mt-1 w-5 h-5 accent-primary flex-shrink-0"
                />
                <span className="font-body text-xs text-muted-foreground leading-relaxed group-hover:text-foreground transition-colors">
                  I understand that I must cancel at least <span className="text-primary font-semibold">24 hours before</span> my appointment. 
                  Cancellations made less than 24 hours before will result in a lost trim for subscribers, 
                  or a booking fee may apply for future appointments.
                </span>
              </label>
            </div>

            <button
              onClick={handleSubmit}
              disabled={!clientName.trim() || !phone.trim() || !lateAgreed || !cancelAgreed || submitting}
              className="w-full bg-gradient-gold text-primary-foreground px-8 py-3 font-body text-sm font-bold tracking-widest uppercase hover:shadow-gold transition-all disabled:opacity-50 flex items-center justify-center gap-2"
            >
              {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <CalendarIcon className="w-4 h-4" />}
              Request Booking
            </button>
          </div>
        )}

        {/* Step: Confirmed */}
        {step === "confirmed" && (
          <div className="space-y-6 py-8 animate-fade-in">
            {/* Hero confirmation */}
            <div className="text-center space-y-4">
              <div className="w-20 h-20 bg-gradient-gold-subtle border border-primary/40 rounded-full flex items-center justify-center mx-auto">
                <Check className="w-10 h-10 text-primary" strokeWidth={3} />
              </div>
              <div>
                <h1 className="font-display text-3xl font-bold text-foreground">Request Received ✂️</h1>
                <p className="font-body text-muted-foreground mt-2 max-w-md mx-auto">
                  Thanks {clientName.split(" ")[0]} — your booking request is in. The barber will confirm your slot shortly.
                </p>
              </div>
            </div>

            {/* Appointment details card */}
            <div className="bg-card border border-primary/30 p-6 max-w-md mx-auto rounded-xl space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-border">
                <span className="font-body text-[10px] tracking-[0.2em] uppercase text-primary font-bold">Appointment Details</span>
                <span className="font-body text-[10px] tracking-[0.15em] uppercase bg-primary/10 text-primary px-2 py-1 rounded-full font-semibold">Pending</span>
              </div>

              <div className="flex items-start gap-3">
                <Scissors className="w-4 h-4 text-primary mt-1 flex-shrink-0" />
                <div className="flex-1">
                  <p className="font-body text-xs text-muted-foreground">Service</p>
                  <p className="font-body text-sm font-semibold text-foreground">{selectedService?.name}</p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <CalendarIcon className="w-4 h-4 text-primary mt-1 flex-shrink-0" />
                <div className="flex-1">
                  <p className="font-body text-xs text-muted-foreground">Date &amp; Time</p>
                  <p className="font-body text-sm font-semibold text-foreground">
                    {selectedDate && format(selectedDate, "EEEE, d MMMM yyyy")}
                  </p>
                  <p className="font-body text-sm text-foreground">{selectedTime}</p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Clock className="w-4 h-4 text-primary mt-1 flex-shrink-0" />
                <div className="flex-1">
                  <p className="font-body text-xs text-muted-foreground">Estimated Duration</p>
                  <p className="font-body text-sm font-semibold text-foreground">≈ {selectedService?.duration} minutes</p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Phone className="w-4 h-4 text-primary mt-1 flex-shrink-0" />
                <div className="flex-1">
                  <p className="font-body text-xs text-muted-foreground">Contact</p>
                  <p className="font-body text-sm font-semibold text-foreground">{phone}</p>
                </div>
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-border">
                <span className="font-body text-sm text-muted-foreground">Total</span>
                {bookingResult?.is_subscription_trim ? (
                  <span className="font-body text-sm text-primary font-bold">🎫 Subscription — no charge</span>
                ) : (
                  <span className="font-display text-2xl font-bold text-primary">£{bookingResult?.price ?? selectedService?.price}</span>
                )}
              </div>
            </div>

            {/* What happens next */}
            <div className="bg-card border border-border p-5 max-w-md mx-auto rounded-xl space-y-3">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-primary" />
                <h3 className="font-display text-sm font-bold text-foreground uppercase tracking-wider">What Happens Next</h3>
              </div>
              <ol className="space-y-3">
                <li className="flex gap-3">
                  <span className="flex-shrink-0 w-6 h-6 rounded-full bg-primary/10 text-primary font-body text-xs font-bold flex items-center justify-center">1</span>
                  <p className="font-body text-xs text-muted-foreground leading-relaxed">
                    <span className="text-foreground font-semibold">Confirmation</span> — the barber will review and confirm your slot. You'll get a notification when it's approved.
                  </p>
                </li>
                <li className="flex gap-3">
                  <span className="flex-shrink-0 w-6 h-6 rounded-full bg-primary/10 text-primary font-body text-xs font-bold flex items-center justify-center">2</span>
                  <p className="font-body text-xs text-muted-foreground leading-relaxed">
                    <span className="text-foreground font-semibold">Reminder</span> — we'll send you a reminder 24 hours before your appointment.
                  </p>
                </li>
                <li className="flex gap-3">
                  <span className="flex-shrink-0 w-6 h-6 rounded-full bg-primary/10 text-primary font-body text-xs font-bold flex items-center justify-center">3</span>
                  <p className="font-body text-xs text-muted-foreground leading-relaxed">
                    <span className="text-foreground font-semibold">We come to you</span> — the barber will arrive at your location with everything needed. Allow about {selectedService?.duration} minutes plus a few for setup.
                  </p>
                </li>
                <li className="flex gap-3">
                  <span className="flex-shrink-0 w-6 h-6 rounded-full bg-primary/10 text-primary font-body text-xs font-bold flex items-center justify-center">4</span>
                  <p className="font-body text-xs text-muted-foreground leading-relaxed">
                    <span className="text-foreground font-semibold">Payment</span> — the balance is settled on the day. Cash, card, Apple Pay &amp; Google Pay accepted.
                  </p>
                </li>
              </ol>
            </div>

            {/* Prep tips */}
            <div className="bg-card border border-border p-5 max-w-md mx-auto rounded-xl space-y-2">
              <div className="flex items-center gap-2 mb-2">
                <MapPin className="w-4 h-4 text-primary" />
                <h3 className="font-display text-sm font-bold text-foreground uppercase tracking-wider">Before We Arrive</h3>
              </div>
              <ul className="font-body text-xs text-muted-foreground space-y-1.5 list-disc list-inside">
                <li>Have a power socket and a chair available.</li>
                <li>A bathroom or sink area is ideal for clean-up.</li>
                <li>Reply to our confirmation message with your exact address.</li>
              </ul>
            </div>

            {/* Pay £5 deposit CTA */}
            {!bookingResult?.is_subscription_trim && bookingResult?.appointment_id && (
              <div className="bg-gradient-gold-subtle border border-primary/40 p-5 max-w-md mx-auto rounded-xl space-y-3">
                <p className="font-display text-sm font-bold text-foreground text-center">
                  Secure your slot with a £5 deposit
                </p>
                <p className="font-body text-xs text-muted-foreground text-center">
                  Deposits move your booking to the top of confirmation. Balance paid on the day.
                </p>
                <button
                  onClick={() => setDepositOpen(true)}
                  className="w-full bg-gradient-gold text-primary-foreground px-5 py-2.5 font-body text-xs font-bold tracking-widest uppercase hover:shadow-gold transition-all flex items-center justify-center gap-2 rounded-lg"
                >
                  <CreditCard className="w-4 h-4" />
                  Pay £5 Deposit
                </button>
              </div>
            )}

            <div className="max-w-md mx-auto">
              <PushNotificationPrompt phone={phone} clientName={clientName} />
            </div>

            {/* Policies reminder */}
            <div className="bg-card border border-primary/30 p-4 max-w-md mx-auto text-left rounded-xl flex gap-3">
              <Bell className="w-4 h-4 text-primary flex-shrink-0 mt-0.5" />
              <p className="font-body text-xs text-muted-foreground">
                <span className="text-primary font-semibold">Reminder:</span> 10-minute grace period for lateness. Cancellations must be made at least 24 hours before your appointment.
              </p>
            </div>

            <div className="flex flex-col items-center gap-3 pt-2">
              <a
                href={`/booking/status?phone=${encodeURIComponent(phone)}`}
                className="bg-gradient-gold text-primary-foreground px-8 py-3 font-body text-xs font-bold tracking-widest uppercase hover:shadow-gold transition-all rounded-lg inline-flex items-center gap-2"
              >
                Check Booking Status
              </a>
              <button
                onClick={() => { setStep("service"); setSelectedService(null); setSelectedDate(undefined); setSelectedTime(null); setClientName(""); setPhone(""); setLateAgreed(false); setCancelAgreed(false); setBookingResult(null); }}
                className="font-body text-sm text-primary hover:underline transition-colors"
              >
                Book Another Appointment
              </button>
              <a href="/" className="font-body text-sm text-muted-foreground hover:text-foreground transition-colors">
                Back to Website
              </a>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

export default BookingPage;
