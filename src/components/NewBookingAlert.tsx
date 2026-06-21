import { useEffect, useRef, useState, createContext, useContext } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { CalendarCheck, X, Check, Ban, BellOff, Bell } from "lucide-react";
import { getAlertTone, playFullAlert } from "@/hooks/useAlertTone";
import { getOsNotificationsEnabled, getSnoozeUntil, snoozeLoopFor, clearSnooze, getLoopIntervalSeconds } from "@/lib/notificationPrefs";
import { logBookingAction } from "@/lib/auditLog";

interface PendingBooking {
  id: string;
  client_name: string;
  service: string;
  date: string;
  time: string;
  price: number;
}

interface BookingAlertContextType {
  pendingBookings: PendingBooking[];
  dismiss: (id: string) => void;
  dismissAll: () => void;
  confirmBooking: (id: string) => Promise<void>;
  rejectBooking: (id: string) => Promise<void>;
}

const BookingAlertContext = createContext<BookingAlertContextType>({
  pendingBookings: [],
  dismiss: () => {},
  dismissAll: () => {},
  confirmBooking: async () => {},
  rejectBooking: async () => {},
});

export const useBookingAlerts = () => useContext(BookingAlertContext);

const NewBookingAlert = ({ children }: { children?: React.ReactNode }) => {
  const audioCtxRef = useRef<AudioContext | null>(null);
  const [flash, setFlash] = useState(false);
  const [pendingBookings, setPendingBookings] = useState<PendingBooking[]>([]);

  useEffect(() => {
    const warmUp = () => {
      if (!audioCtxRef.current) audioCtxRef.current = new AudioContext();
      if (audioCtxRef.current.state === "suspended") audioCtxRef.current.resume();
    };
    document.addEventListener("click", warmUp);
    document.addEventListener("touchstart", warmUp);
    document.addEventListener("keydown", warmUp);

    // Request browser notification permission for OS-level alerts when tab is in background
    if ("Notification" in window && Notification.permission === "default") {
      Notification.requestPermission().catch(() => {});
    }

    return () => {
      document.removeEventListener("click", warmUp);
      document.removeEventListener("touchstart", warmUp);
      document.removeEventListener("keydown", warmUp);
    };
  }, []);

  // Load existing pending bookings on mount
  useEffect(() => {
    const loadPending = async () => {
      const { data } = await supabase
        .from("appointments")
        .select("id, client_name, service, date, time, price")
        .eq("status", "pending" as any)
        .order("created_at", { ascending: false });
      if (data && data.length > 0) {
        setPendingBookings(data.map((a: any) => ({
          id: a.id, client_name: a.client_name, service: a.service, date: a.date, time: a.time, price: a.price,
        })));
      }
    };
    loadPending();
  }, []);

  const playAlertSound = () => {
    try {
      if (!audioCtxRef.current) audioCtxRef.current = new AudioContext();
      const tone = getAlertTone();
      playFullAlert(tone, audioCtxRef.current);
      if (navigator.vibrate) navigator.vibrate([300, 100, 300, 100, 300, 200, 500, 100, 500]);
    } catch (e) {
      console.warn("Audio alert failed:", e);
    }
  };

  const dismiss = (id: string) => setPendingBookings((prev) => prev.filter((b) => b.id !== id));
  const dismissAll = () => setPendingBookings([]);

  const notifyClient = async (apptId: string, title: string, body: string) => {
    try {
      const { data: appt } = await supabase.from("appointments").select("notes").eq("id", apptId).single();
      const phoneMatch = appt?.notes?.match(/Phone:\s*([^\s|]+)/);
      if (phoneMatch?.[1]) {
        await supabase.functions.invoke("push-notify-client", {
          body: { phone: phoneMatch[1], title, body, url: `/booking/status?phone=${encodeURIComponent(phoneMatch[1])}` },
        });
      }
    } catch (e) {
      console.warn("Client push notify failed:", e);
    }
  };

  const confirmBooking = async (id: string) => {
    const booking = pendingBookings.find((b) => b.id === id);
    await supabase.from("appointments").update({ status: "scheduled" } as any).eq("id", id);
    setPendingBookings((prev) => prev.filter((b) => b.id !== id));
    toast.success("Booking confirmed!");
    if (booking) {
      const [y, m, d] = (booking.date || "").split("-");
      const dateDisplay = d && m && y ? `${d}/${m}/${y}` : booking.date;
      notifyClient(id, "✅ Booking Confirmed!", `Your ${booking.service} on ${dateDisplay} at ${booking.time?.slice(0, 5)} is confirmed. See you then!`);
      logBookingAction({
        action: "confirm",
        appointment_id: id,
        client_name: booking.client_name,
        service: booking.service,
        appointment_date: booking.date,
        appointment_time: booking.time,
      });
    }
  };

  const rejectBooking = async (id: string) => {
    const booking = pendingBookings.find((b) => b.id === id);
    await supabase.from("appointments").update({ status: "cancelled" } as any).eq("id", id);
    setPendingBookings((prev) => prev.filter((b) => b.id !== id));
    toast("Booking rejected.");
    if (booking) {
      const [y, m, d] = (booking.date || "").split("-");
      const dateDisplay = d && m && y ? `${d}/${m}/${y}` : booking.date;
      notifyClient(id, "❌ Booking Not Available", `Sorry, your ${booking.service} on ${dateDisplay} at ${booking.time?.slice(0, 5)} could not be confirmed. Please try another time.`);
      logBookingAction({
        action: "reject",
        appointment_id: id,
        client_name: booking.client_name,
        service: booking.service,
        appointment_date: booking.date,
        appointment_time: booking.time,
      });
    }
  };

  useEffect(() => {
    const channel = supabase
      .channel("new-bookings")
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "appointments" }, (payload) => {
        const appt = payload.new as any;
        if (appt.source === "whatsapp") return;

        // Auto-clear any active snooze so a fresh request is never missed
        if (getSnoozeUntil() > Date.now()) {
          clearSnooze();
          toast("Snooze cleared — new booking arrived");
          logBookingAction({
            action: "snooze_auto_cleared",
            appointment_id: appt.id,
            client_name: appt.client_name,
            service: appt.service,
            appointment_date: appt.date,
            appointment_time: appt.time,
            notes: "New booking arrived during snooze",
          });
        }

        playAlertSound();
        setFlash(true);
        setTimeout(() => setFlash(false), 2000);

        setPendingBookings((prev) => [
          { id: appt.id, client_name: appt.client_name, service: appt.service, date: appt.date, time: appt.time, price: appt.price },
          ...prev,
        ]);

        const [y, m, d] = (appt.date || "").split("-");
        const dateDisplay = d && m && y ? `${d}/${m}/${y}` : appt.date;

        // OS-level browser notification (works even if tab is in background)
        try {
          if (getOsNotificationsEnabled() && "Notification" in window && Notification.permission === "granted") {
            const n = new Notification("📅 New Booking Request!", {
              body: `${appt.client_name} — ${appt.service}\n${dateDisplay} at ${appt.time?.slice(0, 5)} • £${Number(appt.price).toFixed(0)}`,
              tag: `booking-${appt.id}`,
              requireInteraction: true,
            });
            n.onclick = () => { window.focus(); n.close(); };
          }
        } catch (e) {
          console.warn("Browser notification failed:", e);
        }

        toast(
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0 mt-0.5">
              <CalendarCheck className="w-5 h-5 text-primary" />
            </div>
            <div>
              <p className="font-display text-sm font-bold text-foreground">New Booking Request! ✂️</p>
              <p className="font-body text-xs text-muted-foreground mt-0.5">{appt.client_name} — {appt.service}</p>
              <p className="font-body text-xs text-muted-foreground">{dateDisplay} at {appt.time?.slice(0, 5)} • £{Number(appt.price).toFixed(0)}</p>
              <p className="font-body text-xs text-primary font-semibold mt-1">Go to dashboard to confirm</p>
            </div>
          </div>,
          { duration: 15000, position: "top-right" }
        );
      })
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, []);

  return (
    <BookingAlertContext.Provider value={{ pendingBookings, dismiss, dismissAll, confirmBooking, rejectBooking }}>
      {children}
      {flash && (
        <div className="fixed inset-0 z-[9999] pointer-events-none">
          <div className="absolute inset-0 bg-destructive/20 animate-pulse" style={{ animationDuration: "0.3s" }} />
        </div>
      )}
      {pendingBookings.length > 0 && (
        <div className="fixed inset-0 z-[9998] pointer-events-none booking-alert-border">
          <div className="absolute inset-0 border-[4px] border-destructive rounded-none animate-border-flash" />
          <div className="absolute top-0 left-0 right-0 h-1 bg-destructive animate-pulse" />
          <div className="absolute bottom-0 left-0 right-0 h-1 bg-destructive animate-pulse" />
          <div className="absolute top-0 bottom-0 left-0 w-1 bg-destructive animate-pulse" />
          <div className="absolute top-0 bottom-0 right-0 w-1 bg-destructive animate-pulse" />
          <button
            onClick={dismissAll}
            className="pointer-events-auto absolute top-4 right-14 bg-destructive text-destructive-foreground px-4 py-2 rounded-md font-body text-xs font-bold uppercase tracking-wider shadow-lg hover:bg-destructive/80 transition-colors animate-pulse"
            style={{ animationDuration: "1s" }}
          >
            ✕ Dismiss Alert
          </button>
        </div>
      )}
    </BookingAlertContext.Provider>
  );
};

/** Persistent banner shown at the top of the dashboard with confirm/reject actions */
export const BookingAlertBanner = () => {
  const { pendingBookings, dismiss, confirmBooking, rejectBooking } = useBookingAlerts();
  const [snoozeUntil, setSnoozeUntil] = useState<number>(getSnoozeUntil());
  const [now, setNow] = useState<number>(Date.now());

  useEffect(() => {
    const onChange = () => setSnoozeUntil(getSnoozeUntil());
    window.addEventListener("pending-loop-snooze-changed", onChange);
    window.addEventListener("storage", onChange);
    const tick = window.setInterval(() => setNow(Date.now()), 1000);
    return () => {
      window.removeEventListener("pending-loop-snooze-changed", onChange);
      window.removeEventListener("storage", onChange);
      clearInterval(tick);
    };
  }, []);

  if (pendingBookings.length === 0) return null;

  const isSnoozed = snoozeUntil > now;
  const minsLeft = isSnoozed ? Math.ceil((snoozeUntil - now) / 60000) : 0;

  const handleSnooze = () => {
    const until = snoozeLoopFor(5);
    setSnoozeUntil(until);
    toast.success("Reminder snoozed for 5 minutes");
    logBookingAction({ action: "snooze", notes: `5 minute snooze (${pendingBookings.length} pending)` });
  };

  const handleUnsnooze = () => {
    clearSnooze();
    setSnoozeUntil(0);
    toast("Reminder resumed");
    logBookingAction({ action: "unsnooze", notes: "Manually resumed" });
  };

  return (
    <div className="bg-primary/10 border-b border-primary/20 animate-fade-in">
      <div className="px-4 py-2">
        <div className="flex items-center justify-between mb-1 gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded-md bg-primary/20 flex items-center justify-center animate-pulse">
              <CalendarCheck className="w-3.5 h-3.5 text-primary" />
            </div>
            <p className="font-display text-xs font-bold text-primary uppercase tracking-wider">
              {pendingBookings.length} Pending Request{pendingBookings.length > 1 ? "s" : ""} — Action Required
            </p>
          </div>
          {isSnoozed ? (
            <button
              onClick={handleUnsnooze}
              className="inline-flex items-center gap-1.5 bg-muted text-foreground px-3 py-1 rounded font-body text-[11px] font-semibold hover:bg-muted/70 transition-colors"
              title="Resume reminder sound"
            >
              <Bell className="w-3.5 h-3.5" /> Snoozed ({minsLeft}m left) — Resume
            </button>
          ) : (
            <button
              onClick={handleSnooze}
              className="inline-flex items-center gap-1.5 bg-card border border-border text-muted-foreground px-3 py-1 rounded font-body text-[11px] font-semibold hover:text-foreground hover:border-primary/40 transition-colors"
              title="Pause the looping reminder sound for 5 minutes"
            >
              <BellOff className="w-3.5 h-3.5" /> Snooze 5 min
            </button>
          )}
        </div>
        <div className="space-y-1.5">
          {pendingBookings.map((b) => {
            const [y, m, d] = (b.date || "").split("-");
            const dateDisplay = d && m && y ? `${d}/${m}/${y}` : b.date;
            return (
              <div key={b.id} className="flex items-center justify-between bg-card/60 rounded-md px-3 py-2 border border-border/50">
                <div className="flex items-center gap-2 min-w-0">
                  <p className="font-body text-sm font-semibold text-foreground truncate">{b.client_name}</p>
                  <span className="text-muted-foreground font-body text-xs">—</span>
                  <p className="font-body text-xs text-muted-foreground whitespace-nowrap">
                    {b.service} • {dateDisplay} at {b.time?.slice(0, 5)} • £{Number(b.price).toFixed(0)}
                  </p>
                </div>
                <div className="flex items-center gap-1.5 ml-2 flex-shrink-0">
                  <button
                    onClick={() => confirmBooking(b.id)}
                    className="inline-flex items-center gap-1 bg-green-600 text-white px-3 py-1.5 rounded font-body text-xs font-bold uppercase tracking-wider hover:bg-green-700 transition-colors"
                  >
                    <Check className="w-3.5 h-3.5" /> Confirm
                  </button>
                  <button
                    onClick={() => rejectBooking(b.id)}
                    className="inline-flex items-center gap-1 bg-destructive text-destructive-foreground px-3 py-1.5 rounded font-body text-xs font-bold uppercase tracking-wider hover:bg-destructive/80 transition-colors"
                  >
                    <Ban className="w-3.5 h-3.5" /> Reject
                  </button>
                  <button onClick={() => dismiss(b.id)} className="p-1 rounded hover:bg-muted/50 transition-colors">
                    <X className="w-3.5 h-3.5 text-muted-foreground" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default NewBookingAlert;
