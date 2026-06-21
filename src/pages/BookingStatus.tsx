import { useState, useEffect, useCallback } from "react";
import { Search, Clock, CheckCircle2, XCircle, Loader2, ArrowLeft, Ban, BadgeCheck, Repeat, History } from "lucide-react";
import { Link } from "react-router-dom";
import PushNotificationPrompt from "@/components/PushNotificationPrompt";
import { supabase } from "@/integrations/supabase/client";

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;

interface BookingResult {
  id: string;
  client_name: string;
  service: string;
  date: string;
  time: string;
  price: number;
  status: string;
  deposit_paid?: boolean | null;
  deposit_amount_cents?: number | null;
}

const statusConfig: Record<string, { label: string; icon: typeof Clock; colorClass: string }> = {
  pending: { label: "Awaiting Confirmation", icon: Clock, colorClass: "text-yellow-500" },
  scheduled: { label: "Confirmed", icon: CheckCircle2, colorClass: "text-green-500" },
  completed: { label: "Completed", icon: CheckCircle2, colorClass: "text-primary" },
  cancelled: { label: "Not Available", icon: XCircle, colorClass: "text-destructive" },
  no_show: { label: "No Show", icon: XCircle, colorClass: "text-muted-foreground" },
};

const BookingStatus = () => {
  const [phone, setPhone] = useState("");
  const [bookings, setBookings] = useState<BookingResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);
  const [cancellingId, setCancellingId] = useState<string | null>(null);

  const lookupBookingsRef = useCallback(async (phoneNum: string) => {
    const clean = phoneNum.trim();
    if (clean.length < 8) return;
    setLoading(true);
    setSearched(true);
    try {
      const res = await fetch(
        `${SUPABASE_URL}/functions/v1/public-booking?status_phone=${encodeURIComponent(clean)}`
      );
      const data = await res.json();
      setBookings(data.bookings || []);
    } catch {
      setBookings([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const p = params.get("phone");
    if (p) {
      setPhone(p);
      lookupBookingsRef(p);
    }
  }, [lookupBookingsRef]);

  useEffect(() => {
    if (!searched || bookings.length === 0) return;
    const channel = supabase
      .channel('booking-status-updates')
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'appointments' },
        (payload) => {
          const updated = payload.new as any;
          setBookings(prev => prev.map(b =>
            b.id === updated.id ? { ...b, status: updated.status } : b
          ));
        }
      )
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [searched, bookings.length]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    lookupBookingsRef(phone);
  };

  const handleCancel = async (bookingId: string) => {
    if (!confirm("Are you sure you want to cancel this booking?")) return;
    setCancellingId(bookingId);
    try {
      const res = await fetch(`${SUPABASE_URL}/functions/v1/public-booking`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ appointment_id: bookingId, phone: phone.trim() }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setBookings(prev => prev.map(b =>
          b.id === bookingId ? { ...b, status: "cancelled" } : b
        ));
      } else {
        alert(data.error || "Could not cancel booking");
      }
    } catch {
      alert("Something went wrong. Please try again.");
    } finally {
      setCancellingId(null);
    }
  };

  const canCancel = (b: BookingResult) => {
    return b.status === "pending" || b.status === "scheduled";
  };

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="bg-card border-b border-border">
        <div className="max-w-2xl mx-auto px-4 py-4 flex items-center gap-3">
          <div className="w-10 h-10 bg-primary rounded-lg flex items-center justify-center font-display font-bold text-primary-foreground text-sm">
            BS
          </div>
          <div>
            <h1 className="font-display text-lg font-bold">BarberSmart</h1>
            <p className="font-body text-xs text-muted-foreground">Check Your Booking Status</p>
          </div>
        </div>
      </header>

      <main className="max-w-2xl mx-auto px-4 py-8 space-y-6">
        <form onSubmit={handleSubmit} className="space-y-3">
          <label className="font-display text-sm font-bold uppercase tracking-wider text-muted-foreground">
            Enter your phone number
          </label>
          <div className="flex gap-2">
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="07XXX XXXXXX"
              className="flex-1 bg-card border border-border px-4 py-3 font-body text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary transition-colors"
            />
            <button
              type="submit"
              disabled={loading || phone.trim().length < 8}
              className="bg-primary text-primary-foreground px-5 py-3 font-body text-sm font-bold uppercase tracking-wider hover:bg-primary/90 transition-colors disabled:opacity-50 flex items-center gap-2"
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
            </button>
          </div>
        </form>

        {loading && (
          <div className="flex justify-center py-12">
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
          </div>
        )}

        {!loading && searched && bookings.length === 0 && (
          <div className="text-center py-12 space-y-2">
            <p className="font-display text-lg text-muted-foreground">No bookings found</p>
            <p className="font-body text-sm text-muted-foreground">
              Make sure you entered the same phone number used when booking.
            </p>
            <Link
              to="/booking"
              className="inline-block mt-4 bg-primary text-primary-foreground px-6 py-2.5 font-body text-xs font-bold uppercase tracking-widest hover:bg-primary/90 transition-colors"
            >
              Book an Appointment
            </Link>
          </div>
        )}

        {!loading && bookings.length > 0 && (() => {
          const todayStr = new Date().toISOString().slice(0, 10);
          const isPast = (b: BookingResult) =>
            b.status === "completed" || b.status === "no_show" || (b.date && b.date < todayStr);
          const upcoming = bookings.filter(b => !isPast(b));
          const past = bookings.filter(isPast);
          const lastService = past[0]?.service || upcoming[0]?.service;
          const clientName = bookings[0]?.client_name || "";

          const renderCard = (b: BookingResult, opts: { showCancel: boolean; showRebook: boolean }) => {
            const config = statusConfig[b.status] || statusConfig.pending;
            const StatusIcon = config.icon;
            const [y, m, d] = (b.date || "").split("-");
            const dateDisplay = d && m && y ? `${d}/${m}/${y}` : b.date;
            return (
              <div key={b.id} className="bg-card border border-border p-4 space-y-3">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="font-display text-base font-bold">{b.service}</p>
                    <p className="font-body text-sm text-muted-foreground">
                      {dateDisplay} at {b.time?.slice(0, 5)}
                    </p>
                  </div>
                  <p className="font-display text-lg font-bold text-primary">
                    £{Number(b.price).toFixed(0)}
                  </p>
                </div>
                <div className={`flex items-center gap-2 ${config.colorClass}`}>
                  <StatusIcon className="w-4 h-4" />
                  <span className="font-body text-sm font-semibold">{config.label}</span>
                </div>
                {b.deposit_paid && (
                  <div className="flex items-center gap-2 text-green-600 bg-green-500/10 border border-green-500/30 rounded px-3 py-1.5">
                    <BadgeCheck className="w-4 h-4" />
                    <span className="font-body text-xs font-semibold">
                      Deposit £{((b.deposit_amount_cents ?? 500) / 100).toFixed(0)} paid — secured ✓
                    </span>
                  </div>
                )}
                {b.status === "pending" && (
                  <p className="font-body text-xs text-muted-foreground">
                    Your booking request is being reviewed by the barber. You'll receive a notification once it's confirmed.
                  </p>
                )}
                {b.status === "cancelled" && (
                  <p className="font-body text-xs text-muted-foreground">
                    This booking could not be confirmed. Please try booking a different time.
                  </p>
                )}
                <div className="flex flex-wrap gap-2">
                  {opts.showCancel && canCancel(b) && (
                    <button
                      onClick={() => handleCancel(b.id)}
                      disabled={cancellingId === b.id}
                      className="inline-flex items-center gap-1.5 border border-destructive text-destructive px-3 py-1.5 font-body text-xs font-bold uppercase tracking-wider hover:bg-destructive hover:text-destructive-foreground transition-colors disabled:opacity-50"
                    >
                      {cancellingId === b.id ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Ban className="w-3.5 h-3.5" />
                      )}
                      Cancel Booking
                    </button>
                  )}
                  {opts.showRebook && (
                    <Link
                      to={`/booking?service=${encodeURIComponent(b.service)}&phone=${encodeURIComponent(phone.trim())}&name=${encodeURIComponent(b.client_name || "")}`}
                      className="inline-flex items-center gap-1.5 border border-primary text-primary px-3 py-1.5 font-body text-xs font-bold uppercase tracking-wider hover:bg-primary hover:text-primary-foreground transition-colors"
                    >
                      <Repeat className="w-3.5 h-3.5" />
                      Book Again
                    </Link>
                  )}
                </div>
              </div>
            );
          };

          return (
            <div className="space-y-6">
              {lastService && (
                <Link
                  to={`/booking?service=${encodeURIComponent(lastService)}&phone=${encodeURIComponent(phone.trim())}&name=${encodeURIComponent(clientName)}`}
                  className="block bg-gradient-to-r from-primary to-primary/80 text-primary-foreground p-4 hover:opacity-95 transition-opacity"
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-display text-xs uppercase tracking-widest opacity-80">One-tap rebook</p>
                      <p className="font-display text-lg font-bold">Book my usual — {lastService}</p>
                    </div>
                    <Repeat className="w-6 h-6" />
                  </div>
                </Link>
              )}

              {upcoming.length > 0 && (
                <div className="space-y-3">
                  <p className="font-display text-sm font-bold uppercase tracking-wider text-muted-foreground">
                    Upcoming
                  </p>
                  {upcoming.map(b => renderCard(b, { showCancel: true, showRebook: false }))}
                </div>
              )}

              {past.length > 0 && (
                <div className="space-y-3">
                  <p className="font-display text-sm font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-2">
                    <History className="w-4 h-4" />
                    Appointment history
                  </p>
                  {past.map(b => renderCard(b, { showCancel: false, showRebook: true }))}
                </div>
              )}

              <PushNotificationPrompt phone={phone} compact={false} />
            </div>
          );
        })()}

        <div className="flex flex-col items-center gap-3 pt-4">
          <Link
            to="/booking"
            className="font-body text-sm text-primary hover:underline flex items-center gap-1"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Book a new appointment
          </Link>
          <Link
            to="/"
            className="font-body text-xs text-muted-foreground hover:text-foreground transition-colors"
          >
            Back to Website
          </Link>
        </div>
      </main>
    </div>
  );
};

export default BookingStatus;
