import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import {
  format,
  startOfMonth,
  endOfMonth,
  eachDayOfInterval,
  getDay,
  addMonths,
  subMonths,
  isToday,
} from "date-fns";
import { ChevronLeft, ChevronRight, X, Clock, Scissors, Phone, StickyNote, CalendarCheck, Ban, UserCircle, CreditCard, Banknote, RotateCcw, MinusCircle, Pencil, Trash2, Save } from "lucide-react";
import { toast } from "sonner";

const SERVICES = ["Full Trim", "Shape Up", "Kids Cut"];

type Appointment = {
  id: string;
  client_name: string;
  service: string;
  date: string;
  time: string;
  status: string;
  price: number;
  notes: string | null;
  source: string;
  is_subscription_trim: boolean | null;
  created_at: string;
  payment_status: string;
  payment_method: string | null;
};

const statusDot: Record<string, string> = {
  scheduled: "bg-primary",
  completed: "bg-green-500",
  cancelled: "bg-destructive",
  no_show: "bg-muted-foreground",
};

const statusLabel: Record<string, { text: string; class: string }> = {
  scheduled: { text: "Scheduled", class: "text-primary bg-primary/10" },
  completed: { text: "Completed", class: "text-green-500 bg-green-500/10" },
  cancelled: { text: "Cancelled", class: "text-destructive bg-destructive/10" },
  no_show: { text: "No Show", class: "text-muted-foreground bg-muted" },
};

const CalendarView = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [selectedAppt, setSelectedAppt] = useState<Appointment | null>(null);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [editForm, setEditForm] = useState({ client_name: "", service: "", date: "", time: "", price: 0, notes: "" });
  const [saving, setSaving] = useState(false);

  const openEdit = (a: Appointment) => {
    setEditForm({
      client_name: a.client_name,
      service: a.service,
      date: a.date,
      time: a.time?.slice(0, 5) || "",
      price: Number(a.price),
      notes: a.notes || "",
    });
    setEditing(true);
  };

  const saveEdit = async () => {
    if (!selectedAppt) return;
    setSaving(true);
    const newTime = editForm.time.length === 5 ? `${editForm.time}:00` : editForm.time;
    const dateChanged = editForm.date !== selectedAppt.date;
    const timeChanged = newTime !== selectedAppt.time;
    const oldDate = selectedAppt.date;
    const oldTime = selectedAppt.time;
    const updates = {
      client_name: editForm.client_name.trim(),
      service: editForm.service,
      date: editForm.date,
      time: newTime,
      price: Number(editForm.price),
      notes: editForm.notes || null,
    };
    const { error } = await supabase.from("appointments").update(updates as any).eq("id", selectedAppt.id);
    setSaving(false);
    if (error) { toast.error("Failed to update booking"); return; }
    toast.success("Booking updated");
    const updated = { ...selectedAppt, ...updates } as Appointment;
    setSelectedAppt(updated);
    setAppointments(prev => prev.map(a => a.id === updated.id ? updated : a));
    setEditing(false);

    // Notify client if rescheduled (date or time changed)
    if (dateChanged || timeChanged) {
      supabase.functions.invoke("notify-client-status", {
        body: { appointment_id: updated.id, new_status: "rescheduled", old_date: oldDate, old_time: oldTime },
      }).then(({ error }) => {
        if (error) console.error("Reschedule notify failed", error);
        else toast.success("Client notified of new time");
      });
    }
  };

  const cancelAppt = async () => {
    if (!selectedAppt) return;
    if (!confirm(`Cancel ${selectedAppt.client_name}'s booking? The client will be notified.`)) return;
    const { error } = await supabase.from("appointments").update({ status: "cancelled" } as any).eq("id", selectedAppt.id);
    if (error) { toast.error("Failed to cancel"); return; }
    toast.success("Booking cancelled");
    const updated = { ...selectedAppt, status: "cancelled" };
    setSelectedAppt(updated);
    setAppointments(prev => prev.map(a => a.id === updated.id ? updated : a));

    // Notify client of cancellation
    supabase.functions.invoke("notify-client-status", {
      body: { appointment_id: selectedAppt.id, new_status: "cancelled" },
    }).then(({ error }) => {
      if (error) console.error("Cancel notify failed", error);
      else toast.success("Client notified of cancellation");
    });
  };

  const deleteAppt = async () => {
    if (!selectedAppt) return;
    if (!confirm(`Delete ${selectedAppt.client_name}'s booking permanently? This cannot be undone.`)) return;
    const { error } = await supabase.from("appointments").delete().eq("id", selectedAppt.id);
    if (error) { toast.error("Failed to delete"); return; }
    toast.success("Booking deleted");
    setAppointments(prev => prev.filter(a => a.id !== selectedAppt.id));
    setSelectedAppt(null);
    setEditing(false);
  };

  useEffect(() => {
    if (!user) return;
    const fetchMonth = async () => {
      setLoading(true);
      const start = format(startOfMonth(currentMonth), "yyyy-MM-dd");
      const end = format(endOfMonth(currentMonth), "yyyy-MM-dd");
      const { data } = await supabase
        .from("appointments")
        .select("id, client_name, service, date, time, status, price, notes, source, is_subscription_trim, created_at, payment_status, payment_method")
        .gte("date", start)
        .lte("date", end)
        .order("time");
      setAppointments((data as Appointment[]) || []);
      setLoading(false);
    };
    fetchMonth();
  }, [user, currentMonth]);

  const monthStart = startOfMonth(currentMonth);
  const monthEnd = endOfMonth(currentMonth);
  const days = eachDayOfInterval({ start: monthStart, end: monthEnd });
  const startPad = getDay(monthStart);

  const appointmentsByDate = appointments.reduce<Record<string, Appointment[]>>((acc, a) => {
    (acc[a.date] ||= []).push(a);
    return acc;
  }, {});

  const selectedAppts = selectedDate ? appointmentsByDate[selectedDate] || [] : [];

  const weekdays = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

  // Extract phone from notes (format: "Phone: +44...")
  const getPhone = (notes: string | null) => {
    if (!notes) return null;
    const match = notes.match(/Phone:\s*([+\d\s()-]+)/i);
    return match ? match[1].trim() : null;
  };

  return (
    <div className="p-6 md:p-8 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h1 className="font-display text-3xl font-bold text-foreground">Calendar</h1>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setCurrentMonth(subMonths(currentMonth, 1))}
            className="p-2 hover:bg-muted transition-colors"
          >
            <ChevronLeft className="w-5 h-5 text-muted-foreground" />
          </button>
          <span className="font-display text-lg font-semibold text-foreground min-w-[180px] text-center">
            {format(currentMonth, "MMMM yyyy")}
          </span>
          <button
            onClick={() => setCurrentMonth(addMonths(currentMonth, 1))}
            className="p-2 hover:bg-muted transition-colors"
          >
            <ChevronRight className="w-5 h-5 text-muted-foreground" />
          </button>
        </div>
      </div>

      {loading ? (
        <p className="font-body text-muted-foreground">Loading...</p>
      ) : (
        <div className="grid grid-cols-7 gap-px bg-border">
          {weekdays.map((d) => (
            <div key={d} className="bg-card p-2 text-center">
              <span className="font-body text-xs text-muted-foreground uppercase tracking-wider">{d}</span>
            </div>
          ))}

          {Array.from({ length: startPad }).map((_, i) => (
            <div key={`pad-${i}`} className="bg-background min-h-[90px]" />
          ))}

          {days.map((day) => {
            const dateStr = format(day, "yyyy-MM-dd");
            const dayAppts = appointmentsByDate[dateStr] || [];
            const isSelected = selectedDate === dateStr;
            const today = isToday(day);

            return (
              <button
                key={dateStr}
                onClick={() => setSelectedDate(isSelected ? null : dateStr)}
                onDoubleClick={() => navigate(`/dashboard/appointments?new=true&date=${dateStr}`)}
                title="Click to view bookings · Double-click to add a new booking"
                className={`bg-card min-h-[90px] p-2 text-left transition-colors hover:bg-muted/50 ${
                  isSelected ? "ring-2 ring-primary ring-inset" : ""
                }`}
              >
                <span
                  className={`font-body text-sm inline-flex items-center justify-center w-7 h-7 ${
                    today ? "bg-primary text-primary-foreground rounded-full font-bold" : "text-foreground"
                  }`}
                >
                  {format(day, "d")}
                </span>
                {dayAppts.length > 0 && (
                  <div className="mt-1 space-y-0.5">
                    {dayAppts.slice(0, 3).map((a) => (
                      <div key={a.id} className="flex items-center gap-1">
                        <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${statusDot[a.status] || "bg-muted-foreground"}`} />
                        <span className="font-body text-[10px] text-muted-foreground truncate">
                          {a.time?.slice(0, 5)} {a.client_name}
                        </span>
                      </div>
                    ))}
                    {dayAppts.length > 3 && (
                      <span className="font-body text-[10px] text-primary">+{dayAppts.length - 3} more</span>
                    )}
                  </div>
                )}
              </button>
            );
          })}
        </div>
      )}

      {/* Selected day detail */}
      {selectedDate && (
        <div className="space-y-3">
          <h2 className="font-display text-xl font-semibold text-foreground">
            {format(new Date(selectedDate + "T12:00:00"), "EEEE, d MMMM yyyy")}
          </h2>
          {selectedAppts.length === 0 ? (
            <div className="bg-card border border-border p-6 text-center">
              <p className="font-body text-muted-foreground">No appointments on this day.</p>
            </div>
          ) : (
            selectedAppts.map((a) => {
              const stripeColor =
                a.status === "completed" ? "bg-green-500" :
                a.status === "cancelled" ? "bg-destructive" :
                a.status === "no_show" ? "bg-muted-foreground" :
                a.status === "pending" ? "bg-orange-500" :
                "bg-primary";
              const payColor =
                a.payment_status === "paid" ? "bg-green-500" :
                a.payment_status === "partial" ? "bg-yellow-500" :
                a.payment_status === "refunded" ? "bg-destructive" :
                "bg-orange-400";
              return (
                <button
                  key={a.id}
                  onClick={() => setSelectedAppt(a)}
                  className="w-full bg-card border border-border p-4 pl-6 pr-6 relative flex items-center gap-4 hover:border-primary/40 transition-colors text-left overflow-hidden"
                >
                  <span className={`absolute left-0 top-0 bottom-0 w-1.5 ${stripeColor}`} aria-hidden />
                  <span className={`absolute right-0 top-0 bottom-0 w-1.5 ${payColor}`} aria-hidden />
                  <div className="text-center min-w-[50px]">
                    <p className="font-display text-lg font-bold text-primary">{a.time?.slice(0, 5)}</p>
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-body font-semibold text-foreground truncate">{a.client_name}</p>
                    <p className="font-body text-sm text-muted-foreground">
                      {a.service} • £{Number(a.price).toFixed(0)}
                    </p>
                  </div>
                  <span className="font-body text-xs text-muted-foreground uppercase tracking-wider">{a.status}</span>
                </button>
              );
            })
          )}
        </div>
      )}

      {/* Appointment Detail Modal */}
      {selectedAppt && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4" onClick={() => { setSelectedAppt(null); setEditing(false); }}>
          <div className="absolute inset-0 bg-background/80 backdrop-blur-sm" />
          <div
            className="relative bg-card border border-border w-full max-w-md shadow-2xl animate-fade-in flex flex-col h-[calc(100dvh-1rem)] sm:h-auto sm:max-h-[85vh] rounded-lg overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex items-center justify-between p-5 border-b border-border shrink-0">
              <h3 className="font-display text-lg font-bold text-foreground">{editing ? "Edit Booking" : "Booking Details"}</h3>
              <button
                onClick={() => { setSelectedAppt(null); setEditing(false); }}
                className="p-1.5 hover:bg-muted transition-colors rounded"
              >
                <X className="w-5 h-5 text-muted-foreground" />
              </button>
            </div>

            {/* Body */}
            {editing ? (
              <div className="p-5 space-y-4 overflow-y-auto flex-1 min-h-0">
                <div>
                  <label className="font-body text-[10px] text-muted-foreground uppercase tracking-wider">Client Name</label>
                  <input
                    type="text"
                    value={editForm.client_name}
                    onChange={(e) => setEditForm({ ...editForm, client_name: e.target.value })}
                    className="w-full mt-1 bg-muted/30 border border-border px-3 py-2 font-body text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="font-body text-[10px] text-muted-foreground uppercase tracking-wider">Service</label>
                    <select
                      value={editForm.service}
                      onChange={(e) => setEditForm({ ...editForm, service: e.target.value })}
                      className="w-full mt-1 bg-muted/30 border border-border px-3 py-2 font-body text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
                    >
                      {!SERVICES.includes(editForm.service) && <option value={editForm.service}>{editForm.service}</option>}
                      {SERVICES.map(s => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="font-body text-[10px] text-muted-foreground uppercase tracking-wider">Price (£)</label>
                    <input
                      type="number"
                      value={editForm.price}
                      onChange={(e) => setEditForm({ ...editForm, price: Number(e.target.value) })}
                      className="w-full mt-1 bg-muted/30 border border-border px-3 py-2 font-body text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
                    />
                  </div>
                  <div>
                    <label className="font-body text-[10px] text-muted-foreground uppercase tracking-wider">Date</label>
                    <input
                      type="date"
                      value={editForm.date}
                      onChange={(e) => setEditForm({ ...editForm, date: e.target.value })}
                      className="w-full mt-1 bg-muted/30 border border-border px-3 py-2 font-body text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
                    />
                  </div>
                  <div>
                    <label className="font-body text-[10px] text-muted-foreground uppercase tracking-wider">Time</label>
                    <input
                      type="time"
                      value={editForm.time}
                      onChange={(e) => setEditForm({ ...editForm, time: e.target.value })}
                      className="w-full mt-1 bg-muted/30 border border-border px-3 py-2 font-body text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
                    />
                  </div>
                </div>
                <div>
                  <label className="font-body text-[10px] text-muted-foreground uppercase tracking-wider">Notes</label>
                  <textarea
                    value={editForm.notes}
                    onChange={(e) => setEditForm({ ...editForm, notes: e.target.value })}
                    rows={3}
                    className="w-full mt-1 bg-muted/30 border border-border px-3 py-2 font-body text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-primary resize-none"
                  />
                </div>
                <div className="flex gap-2 pt-2">
                  <button
                    onClick={() => setEditing(false)}
                    className="flex-1 px-3 py-2 border border-border font-body text-xs font-semibold uppercase tracking-wider hover:bg-muted transition-colors text-foreground"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={saveEdit}
                    disabled={saving}
                    className="flex-1 flex items-center justify-center gap-2 bg-primary text-primary-foreground px-3 py-2 font-body text-xs font-semibold uppercase tracking-wider hover:bg-primary/90 transition-colors disabled:opacity-50"
                  >
                    <Save className="w-4 h-4" /> {saving ? "Saving..." : "Save"}
                  </button>
                </div>
              </div>
            ) : (
            /* Body */
            <div className="p-5 space-y-5 overflow-y-auto flex-1 min-h-0">
              {/* Client */}
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center">
                  <UserCircle className="w-6 h-6 text-primary" />
                </div>
                <div>
                  <p className="font-display text-xl font-bold text-foreground">{selectedAppt.client_name}</p>
                  {getPhone(selectedAppt.notes) && (
                    <span className="font-body text-sm text-muted-foreground flex items-center gap-1">
                      <Phone className="w-3 h-3" />
                      {getPhone(selectedAppt.notes)}
                    </span>
                  )}
                </div>
              </div>

              {/* Details grid */}
              <div className="grid grid-cols-2 gap-3">
                <div className="bg-muted/30 p-3 border border-border">
                  <div className="flex items-center gap-1.5 mb-1">
                    <Scissors className="w-3.5 h-3.5 text-muted-foreground" />
                    <span className="font-body text-[10px] text-muted-foreground uppercase tracking-wider">Service</span>
                  </div>
                  <p className="font-body text-sm font-semibold text-foreground">{selectedAppt.service}</p>
                </div>
                <div className="bg-muted/30 p-3 border border-border">
                  <div className="flex items-center gap-1.5 mb-1">
                    <Clock className="w-3.5 h-3.5 text-muted-foreground" />
                    <span className="font-body text-[10px] text-muted-foreground uppercase tracking-wider">Time</span>
                  </div>
                  <p className="font-body text-sm font-semibold text-foreground">{selectedAppt.time?.slice(0, 5)}</p>
                </div>
                <div className="bg-muted/30 p-3 border border-border">
                  <div className="flex items-center gap-1.5 mb-1">
                    <CalendarCheck className="w-3.5 h-3.5 text-muted-foreground" />
                    <span className="font-body text-[10px] text-muted-foreground uppercase tracking-wider">Date</span>
                  </div>
                  <p className="font-body text-sm font-semibold text-foreground">
                    {format(new Date(selectedAppt.date + "T12:00:00"), "d MMM yyyy")}
                  </p>
                </div>
                <div className="bg-muted/30 p-3 border border-border">
                  <div className="flex items-center gap-1.5 mb-1">
                    <span className="font-body text-[10px] text-muted-foreground">£</span>
                    <span className="font-body text-[10px] text-muted-foreground uppercase tracking-wider">Price</span>
                  </div>
                  <p className="font-display text-sm font-bold text-primary">
                    {selectedAppt.is_subscription_trim ? (
                      <span className="text-green-500">Subscription ✓</span>
                    ) : (
                      `£${Number(selectedAppt.price).toFixed(0)}`
                    )}
                  </p>
                </div>
              </div>

              {/* Status */}
              <div className="flex items-center justify-between">
                <span className="font-body text-xs text-muted-foreground uppercase tracking-wider">Status</span>
                <span className={`px-3 py-1 font-body text-xs font-bold uppercase tracking-wider rounded-full ${statusLabel[selectedAppt.status]?.class || "text-muted-foreground bg-muted"}`}>
                  {statusLabel[selectedAppt.status]?.text || selectedAppt.status}
                </span>
              </div>

              {/* Payment */}
              <div className="flex items-center justify-between">
                <span className="font-body text-xs text-muted-foreground uppercase tracking-wider">Payment</span>
                <span className={`px-3 py-1 font-body text-xs font-bold uppercase tracking-wider rounded-full ${
                  selectedAppt.payment_status === "paid" 
                    ? "text-green-500 bg-green-500/10" 
                    : selectedAppt.payment_status === "partial"
                    ? "text-yellow-500 bg-yellow-500/10"
                    : selectedAppt.payment_status === "refunded"
                    ? "text-destructive bg-destructive/10"
                    : "text-orange-400 bg-orange-400/10"
                }`}>
                  {selectedAppt.payment_status === "paid" 
                    ? `${selectedAppt.payment_method || "paid"}` 
                    : selectedAppt.payment_status === "partial"
                    ? "partial"
                    : selectedAppt.payment_status === "refunded"
                    ? "refunded"
                    : "unpaid"}
                </span>
              </div>

              {/* Payment Actions */}
              {selectedAppt.payment_status === "unpaid" && (
                <div className="flex gap-2">
                  <button
                    onClick={async () => {
                      await supabase.from("appointments").update({ payment_status: "paid", payment_method: "cash" } as any).eq("id", selectedAppt.id);
                      setSelectedAppt({ ...selectedAppt, payment_status: "paid", payment_method: "cash" });
                      setAppointments(prev => prev.map(a => a.id === selectedAppt.id ? { ...a, payment_status: "paid", payment_method: "cash" } : a));
                    }}
                    className="flex-1 flex items-center justify-center gap-2 bg-green-500/10 text-green-500 border border-green-500/20 px-3 py-2 font-body text-xs font-semibold uppercase tracking-wider hover:bg-green-500/20 transition-colors"
                  >
                    <Banknote className="w-4 h-4" /> Cash
                  </button>
                  <button
                    onClick={async () => {
                      await supabase.from("appointments").update({ payment_status: "paid", payment_method: "card" } as any).eq("id", selectedAppt.id);
                      setSelectedAppt({ ...selectedAppt, payment_status: "paid", payment_method: "card" });
                      setAppointments(prev => prev.map(a => a.id === selectedAppt.id ? { ...a, payment_status: "paid", payment_method: "card" } : a));
                    }}
                    className="flex-1 flex items-center justify-center gap-2 bg-blue-500/10 text-blue-500 border border-blue-500/20 px-3 py-2 font-body text-xs font-semibold uppercase tracking-wider hover:bg-blue-500/20 transition-colors"
                  >
                    <CreditCard className="w-4 h-4" /> Card
                  </button>
                </div>
              )}

              {(selectedAppt.payment_status === "paid" || selectedAppt.payment_status === "partial") && (
                <button
                  onClick={async () => {
                    if (!confirm("Mark as refunded?")) return;
                    await supabase.from("appointments").update({ payment_status: "refunded", payment_method: null } as any).eq("id", selectedAppt.id);
                    setSelectedAppt({ ...selectedAppt, payment_status: "refunded", payment_method: null });
                    setAppointments(prev => prev.map(a => a.id === selectedAppt.id ? { ...a, payment_status: "refunded", payment_method: null } : a));
                  }}
                  className="w-full flex items-center justify-center gap-2 bg-destructive/10 text-destructive border border-destructive/20 px-3 py-2 font-body text-xs font-semibold uppercase tracking-wider hover:bg-destructive/20 transition-colors"
                >
                  <RotateCcw className="w-4 h-4" /> Mark Refunded
                </button>
              )}

              {/* Source */}
              <div className="flex items-center justify-between">
                <span className="font-body text-xs text-muted-foreground uppercase tracking-wider">Booked via</span>
                <span className="font-body text-xs font-semibold text-foreground capitalize">{selectedAppt.source || "manual"}</span>
              </div>

              {/* Notes */}
              {selectedAppt.notes && !selectedAppt.notes.match(/^Phone:\s*[+\d\s()-]+$/i) && (
                <div className="bg-muted/30 p-3 border border-border">
                  <div className="flex items-center gap-1.5 mb-1">
                    <StickyNote className="w-3.5 h-3.5 text-muted-foreground" />
                    <span className="font-body text-[10px] text-muted-foreground uppercase tracking-wider">Notes</span>
                  </div>
                  <p className="font-body text-sm text-foreground">{selectedAppt.notes}</p>
                </div>
              )}

              {/* Booked at */}
              <p className="font-body text-[10px] text-muted-foreground text-center">
                Booked {format(new Date(selectedAppt.created_at), "d MMM yyyy 'at' HH:mm")}
              </p>
            </div>
            )}

            {/* Manage actions */}
            {!editing && (
              <div className="p-5 border-t border-border space-y-2 shrink-0">
                <div className="grid grid-cols-3 gap-2">
                  <button
                    onClick={() => openEdit(selectedAppt)}
                    className="flex items-center justify-center gap-1.5 bg-muted/50 text-foreground border border-border px-3 py-2 font-body text-xs font-semibold uppercase tracking-wider hover:bg-muted transition-colors"
                  >
                    <Pencil className="w-3.5 h-3.5" /> Edit
                  </button>
                  <button
                    onClick={cancelAppt}
                    disabled={selectedAppt.status === "cancelled"}
                    className="flex items-center justify-center gap-1.5 bg-orange-500/10 text-orange-500 border border-orange-500/20 px-3 py-2 font-body text-xs font-semibold uppercase tracking-wider hover:bg-orange-500/20 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    <Ban className="w-3.5 h-3.5" /> Cancel
                  </button>
                  <button
                    onClick={deleteAppt}
                    className="flex items-center justify-center gap-1.5 bg-destructive/10 text-destructive border border-destructive/20 px-3 py-2 font-body text-xs font-semibold uppercase tracking-wider hover:bg-destructive/20 transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Delete
                  </button>
                </div>
                {getPhone(selectedAppt.notes) && (
                  <div className="w-full flex items-center justify-center gap-2 bg-muted/30 text-muted-foreground border border-border px-4 py-2.5 font-body text-sm rounded">
                    <Phone className="w-4 h-4" /> {getPhone(selectedAppt.notes)}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default CalendarView;
