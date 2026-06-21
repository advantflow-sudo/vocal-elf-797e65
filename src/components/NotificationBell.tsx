import { useState, useEffect, useRef } from "react";
import { Bell, CalendarCheck, X, Check, XCircle } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { format } from "date-fns";
import { toast } from "sonner";

interface BookingNotification {
  id: string;
  client_name: string;
  service: string;
  date: string;
  time: string;
  price: number;
  created_at: string;
  status?: string;
}

const NotificationBell = () => {
  const { user } = useAuth();
  const [notifications, setNotifications] = useState<BookingNotification[]>([]);
  const [open, setOpen] = useState(false);
  const [actioning, setActioning] = useState<string | null>(null);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!user) return;
    const today = format(new Date(), "yyyy-MM-dd");

    const fetchToday = async () => {
      const { data } = await supabase
        .from("appointments")
        .select("id, client_name, service, date, time, price, created_at, source, status")
        .eq("user_id", user.id)
        .eq("date", today)
        .neq("source", "whatsapp")
        .order("created_at", { ascending: false });
      setNotifications(data || []);
    };

    fetchToday();

    const channel = supabase
      .channel("bell-notifications")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "appointments" },
        (payload) => {
          const appt = payload.new as any;
          if (!appt || appt.date !== today || appt.source === "whatsapp") return;

          if (payload.eventType === "INSERT") {
            setNotifications((prev) => [appt, ...prev]);
          } else if (payload.eventType === "UPDATE") {
            setNotifications((prev) =>
              prev.map((n) => (n.id === appt.id ? { ...n, ...appt } : n))
            );
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user]);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const handleAction = async (id: string, action: "completed" | "cancelled") => {
    setActioning(id);
    const { error } = await supabase
      .from("appointments")
      .update({ status: action })
      .eq("id", id);

    if (error) {
      toast.error("Failed to update booking");
    } else {
      toast.success(action === "completed" ? "Booking confirmed ✅" : "Booking declined ❌");
    }
    setActioning(null);
  };

  const pending = notifications.filter((n) => n.status === "scheduled");
  const resolved = notifications.filter((n) => n.status !== "scheduled");

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setOpen(!open)}
        className="relative p-2 rounded-lg hover:bg-muted/50 transition-colors"
        aria-label="Notifications"
      >
        <Bell className="w-5 h-5 text-muted-foreground" />
        {pending.length > 0 && (
          <span className="absolute -top-0.5 -right-0.5 w-5 h-5 bg-primary text-primary-foreground text-[10px] font-bold rounded-full flex items-center justify-center animate-pulse">
            {pending.length > 9 ? "9+" : pending.length}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 top-full mt-2 w-80 bg-card border border-border rounded-lg shadow-lg z-50 overflow-hidden">
          <div className="flex items-center justify-between px-4 py-3 border-b border-border">
            <p className="font-display text-sm font-bold text-foreground">
              Today's Bookings ({notifications.length})
            </p>
            <button onClick={() => setOpen(false)}>
              <X className="w-4 h-4 text-muted-foreground hover:text-foreground" />
            </button>
          </div>

          <div className="max-h-96 overflow-y-auto">
            {notifications.length === 0 ? (
              <p className="px-4 py-6 text-center font-body text-sm text-muted-foreground">
                No bookings today yet
              </p>
            ) : (
              <>
                {pending.length > 0 && (
                  <div>
                    <p className="px-4 pt-3 pb-1 font-body text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
                      Pending ({pending.length})
                    </p>
                    {pending.map((n) => (
                      <div
                        key={n.id}
                        className="px-4 py-3 border-b border-border last:border-0 hover:bg-muted/30 transition-colors"
                      >
                        <div className="flex items-start gap-3">
                          <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0 mt-0.5">
                            <CalendarCheck className="w-4 h-4 text-primary" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="font-body text-sm font-semibold text-foreground truncate">
                              {n.client_name}
                            </p>
                            <p className="font-body text-xs text-muted-foreground">
                              {n.service} • {n.time?.slice(0, 5)} • £{Number(n.price).toFixed(0)}
                            </p>
                            <div className="flex gap-2 mt-2">
                              <button
                                disabled={actioning === n.id}
                                onClick={() => handleAction(n.id, "completed")}
                                className="flex items-center gap-1 px-3 py-1.5 rounded-md bg-emerald-500/10 text-emerald-600 hover:bg-emerald-500/20 font-body text-xs font-semibold transition-colors disabled:opacity-50"
                              >
                                <Check className="w-3.5 h-3.5" />
                                Confirm
                              </button>
                              <button
                                disabled={actioning === n.id}
                                onClick={() => handleAction(n.id, "cancelled")}
                                className="flex items-center gap-1 px-3 py-1.5 rounded-md bg-destructive/10 text-destructive hover:bg-destructive/20 font-body text-xs font-semibold transition-colors disabled:opacity-50"
                              >
                                <XCircle className="w-3.5 h-3.5" />
                                Decline
                              </button>
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {resolved.length > 0 && (
                  <div>
                    <p className="px-4 pt-3 pb-1 font-body text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
                      Resolved ({resolved.length})
                    </p>
                    {resolved.map((n) => (
                      <div
                        key={n.id}
                        className="px-4 py-3 border-b border-border last:border-0 opacity-60"
                      >
                        <div className="flex items-start gap-3">
                          <div className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 mt-0.5 ${
                            n.status === "completed" ? "bg-emerald-500/10" : "bg-destructive/10"
                          }`}>
                            {n.status === "completed" ? (
                              <Check className="w-4 h-4 text-emerald-600" />
                            ) : (
                              <XCircle className="w-4 h-4 text-destructive" />
                            )}
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="font-body text-sm font-semibold text-foreground truncate">
                              {n.client_name}
                            </p>
                            <p className="font-body text-xs text-muted-foreground">
                              {n.service} • {n.time?.slice(0, 5)} • {n.status === "completed" ? "Confirmed" : "Declined"}
                            </p>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default NotificationBell;
