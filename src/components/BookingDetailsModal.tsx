import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { format } from "date-fns";
import { X, Clock, Scissors, Phone, StickyNote, CalendarCheck, Ban, UserCircle, CreditCard, Banknote, RotateCcw, MinusCircle, Pencil, Trash2, Save, Check } from "lucide-react";
import { toast } from "sonner";
import { getStripeEnvironment } from "@/lib/stripe";

const SERVICES = ["Full Trim", "Celebrity Package", "Shape Up", "Kids Cut (Under 13)", "Kids Cut (13+)"];

export type BookingAppt = {
  id: string;
  client_name: string;
  service: string;
  date: string;
  time: string;
  status: string;
  price: number;
  notes: string | null;
  source?: string;
  is_subscription_trim?: boolean | null;
  created_at?: string;
  payment_status: string;
  payment_method: string | null;
  deposit_paid?: boolean | null;
  deposit_amount_cents?: number | null;
};

const statusLabel: Record<string, { text: string; class: string }> = {
  pending: { text: "Pending", class: "text-orange-500 bg-orange-500/10" },
  scheduled: { text: "Scheduled", class: "text-primary bg-primary/10" },
  completed: { text: "Completed", class: "text-green-500 bg-green-500/10" },
  cancelled: { text: "Cancelled", class: "text-destructive bg-destructive/10" },
  no_show: { text: "No Show", class: "text-muted-foreground bg-muted" },
};

const getPhone = (notes: string | null) => {
  if (!notes) return null;
  const match = notes.match(/Phone:\s*([+\d\s()-]+)/i);
  return match ? match[1].trim() : null;
};

interface Props {
  appt: BookingAppt;
  onClose: () => void;
  onUpdated: (a: BookingAppt) => void;
  onDeleted: (id: string) => void;
}

const BookingDetailsModal = ({ appt, onClose, onUpdated, onDeleted }: Props) => {
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [dragY, setDragY] = useState(0);
  const touchStartY = useState({ y: 0, active: false })[0] as { y: number; active: boolean };
  const [editForm, setEditForm] = useState({
    client_name: appt.client_name,
    service: appt.service,
    date: appt.date,
    time: appt.time?.slice(0, 5) || "",
    price: Number(appt.price),
    notes: appt.notes || "",
  });

  const onTouchStart = (e: React.TouchEvent) => {
    if (editing) return;
    touchStartY.y = e.touches[0].clientY;
    touchStartY.active = true;
  };
  const onTouchMove = (e: React.TouchEvent) => {
    if (!touchStartY.active) return;
    const delta = e.touches[0].clientY - touchStartY.y;
    if (delta > 0) setDragY(delta);
  };
  const onTouchEnd = () => {
    if (!touchStartY.active) return;
    touchStartY.active = false;
    if (dragY > 120) { onClose(); return; }
    setDragY(0);
  };

  const close = () => { setEditing(false); onClose(); };

  const saveEdit = async () => {
    setSaving(true);
    const newTime = editForm.time.length === 5 ? `${editForm.time}:00` : editForm.time;
    const dateChanged = editForm.date !== appt.date;
    const timeChanged = newTime !== appt.time;
    const oldDate = appt.date;
    const oldTime = appt.time;
    const updates = {
      client_name: editForm.client_name.trim(),
      service: editForm.service,
      date: editForm.date,
      time: newTime,
      price: Number(editForm.price),
      notes: editForm.notes || null,
    };
    const { error } = await supabase.from("appointments").update(updates as any).eq("id", appt.id);
    setSaving(false);
    if (error) { toast.error("Failed to update booking"); return; }
    toast.success("Booking updated");
    onUpdated({ ...appt, ...updates } as BookingAppt);
    setEditing(false);

    if (dateChanged || timeChanged) {
      supabase.functions.invoke("notify-client-status", {
        body: { appointment_id: appt.id, new_status: "rescheduled", old_date: oldDate, old_time: oldTime },
      }).then(({ error }) => {
        if (error) console.error("Reschedule notify failed", error);
        else toast.success("Client notified of new time");
      });
    }
  };

  const updateStatus = async (status: string) => {
    const { error } = await supabase.from("appointments").update({ status } as any).eq("id", appt.id);
    if (error) { toast.error("Failed to update"); return; }
    toast.success(`Booking ${status}`);
    onUpdated({ ...appt, status });

    if (status === "scheduled" || status === "cancelled") {
      supabase.functions.invoke("notify-client-status", {
        body: { appointment_id: appt.id, new_status: status },
      }).catch((e) => console.error("Notify failed", e));
    }

    // Auto-refund deposit on cancel
    if (status === "cancelled" && appt.deposit_paid) {
      toast.loading("Refunding deposit...", { id: "refund" });
      const { data, error: refundErr } = await supabase.functions.invoke("refund-deposit", {
        body: { appointment_id: appt.id, environment: getStripeEnvironment(), reason: "Cancelled by barber" },
      });
      if (refundErr || !data?.refunded) {
        toast.error(data?.error || "Could not auto-refund deposit. Refund manually in Stripe.", { id: "refund" });
      } else {
        toast.success(`Refunded £${(data.amount_cents / 100).toFixed(0)} deposit`, { id: "refund" });
        onUpdated({ ...appt, status, deposit_paid: false });
      }
    }
  };

  const cancelAppt = async () => {
    const msg = appt.deposit_paid
      ? `Cancel ${appt.client_name}'s booking? Their £${((appt.deposit_amount_cents ?? 500) / 100).toFixed(0)} deposit will be auto-refunded via Stripe.`
      : `Cancel ${appt.client_name}'s booking? The client will be notified.`;
    if (!confirm(msg)) return;
    await updateStatus("cancelled");
  };

  const deleteAppt = async () => {
    if (!confirm(`Delete ${appt.client_name}'s booking permanently? This cannot be undone.`)) return;
    const { error } = await supabase.from("appointments").delete().eq("id", appt.id);
    if (error) { toast.error("Failed to delete"); return; }
    toast.success("Booking deleted");
    onDeleted(appt.id);
  };

  const setPayment = async (payment_status: string, payment_method: string | null) => {
    const { error } = await supabase.from("appointments").update({ payment_status, payment_method } as any).eq("id", appt.id);
    if (error) { toast.error("Failed to update payment"); return; }
    onUpdated({ ...appt, payment_status, payment_method });
  };

  const markPartial = async () => {
    const amountStr = prompt("Enter amount paid (£):");
    if (!amountStr) return;
    const amount = Number(amountStr);
    if (isNaN(amount) || amount <= 0) return;
    const methodChoice = prompt("Payment method? Type 'cash' or 'card':");
    const method = methodChoice === "card" ? "card" : "cash";
    const newNotes = (appt.notes || "") + ` | Partial: £${amount} (${method})`;
    const { error } = await supabase.from("appointments").update({
      payment_status: "partial", payment_method: method, notes: newNotes,
    } as any).eq("id", appt.id);
    if (error) { toast.error("Failed"); return; }
    onUpdated({ ...appt, payment_status: "partial", payment_method: method, notes: newNotes });
  };

  const markRefund = async () => {
    if (!confirm("Mark this appointment as refunded?")) return;
    await setPayment("refunded", null);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4" onClick={close}>
      <div className="absolute inset-0 bg-background/80 backdrop-blur-sm" />
      <div
        className="relative bg-card border border-border w-full max-w-md shadow-2xl animate-fade-in flex flex-col h-[calc(100dvh-1rem)] sm:h-auto sm:max-h-[85vh] rounded-lg overflow-hidden"
        style={{ transform: dragY ? `translateY(${dragY}px)` : undefined, transition: dragY ? "none" : "transform 0.2s ease-out" }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Drag handle (mobile swipe-to-close) */}
        <div
          className="sm:hidden flex justify-center pt-2 pb-1 shrink-0 cursor-grab active:cursor-grabbing touch-none"
          onTouchStart={onTouchStart}
          onTouchMove={onTouchMove}
          onTouchEnd={onTouchEnd}
        >
          <div className="w-10 h-1.5 bg-muted-foreground/30 rounded-full" />
        </div>
        {/* Header */}
        <div
          className="flex items-center justify-between px-5 py-4 border-b border-border shrink-0"
          onTouchStart={onTouchStart}
          onTouchMove={onTouchMove}
          onTouchEnd={onTouchEnd}
        >
          <h3 className="font-display text-lg font-bold text-foreground">{editing ? "Edit Booking" : "Booking Details"}</h3>
          <button onClick={close} className="p-1.5 hover:bg-muted transition-colors rounded">
            <X className="w-5 h-5 text-muted-foreground" />
          </button>
        </div>


        {/* Body */}
        {editing ? (
          <div className="p-5 space-y-4 overflow-y-auto flex-1 min-h-0">
            <div>
              <label className="font-body text-[10px] text-muted-foreground uppercase tracking-wider">Client Name</label>
              <input type="text" value={editForm.client_name} onChange={(e) => setEditForm({ ...editForm, client_name: e.target.value })} className="w-full mt-1 bg-muted/30 border border-border px-3 py-2 font-body text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-primary" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="font-body text-[10px] text-muted-foreground uppercase tracking-wider">Service</label>
                <select value={editForm.service} onChange={(e) => setEditForm({ ...editForm, service: e.target.value })} className="w-full mt-1 bg-muted/30 border border-border px-3 py-2 font-body text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-primary">
                  {!SERVICES.includes(editForm.service) && <option value={editForm.service}>{editForm.service}</option>}
                  {SERVICES.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div>
                <label className="font-body text-[10px] text-muted-foreground uppercase tracking-wider">Price (£)</label>
                <input type="number" value={editForm.price} onChange={(e) => setEditForm({ ...editForm, price: Number(e.target.value) })} className="w-full mt-1 bg-muted/30 border border-border px-3 py-2 font-body text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-primary" />
              </div>
              <div>
                <label className="font-body text-[10px] text-muted-foreground uppercase tracking-wider">Date</label>
                <input type="date" value={editForm.date} onChange={(e) => setEditForm({ ...editForm, date: e.target.value })} className="w-full mt-1 bg-muted/30 border border-border px-3 py-2 font-body text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-primary" />
              </div>
              <div>
                <label className="font-body text-[10px] text-muted-foreground uppercase tracking-wider">Time</label>
                <input type="time" value={editForm.time} onChange={(e) => setEditForm({ ...editForm, time: e.target.value })} className="w-full mt-1 bg-muted/30 border border-border px-3 py-2 font-body text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-primary" />
              </div>
            </div>
            <div>
              <label className="font-body text-[10px] text-muted-foreground uppercase tracking-wider">Notes</label>
              <textarea value={editForm.notes} onChange={(e) => setEditForm({ ...editForm, notes: e.target.value })} rows={3} className="w-full mt-1 bg-muted/30 border border-border px-3 py-2 font-body text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-primary resize-none" />
            </div>
            <div className="flex gap-2 pt-2">
              <button onClick={() => setEditing(false)} className="flex-1 px-3 py-2 border border-border font-body text-xs font-semibold uppercase tracking-wider hover:bg-muted transition-colors text-foreground">Cancel</button>
              <button onClick={saveEdit} disabled={saving} className="flex-1 flex items-center justify-center gap-2 bg-primary text-primary-foreground px-3 py-2 font-body text-xs font-semibold uppercase tracking-wider hover:bg-primary/90 transition-colors disabled:opacity-50">
                <Save className="w-4 h-4" /> {saving ? "Saving..." : "Save"}
              </button>
            </div>
          </div>
        ) : (
          <div className="p-5 space-y-5 overflow-y-auto flex-1 min-h-0">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center">
                <UserCircle className="w-6 h-6 text-primary" />
              </div>
              <div>
                <p className="font-display text-xl font-bold text-foreground">{appt.client_name}</p>
                {getPhone(appt.notes) && (
                  <span className="font-body text-sm text-muted-foreground flex items-center gap-1">
                    <Phone className="w-3 h-3" />{getPhone(appt.notes)}
                  </span>
                )}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="bg-muted/30 p-3 border border-border">
                <div className="flex items-center gap-1.5 mb-1"><Scissors className="w-3.5 h-3.5 text-muted-foreground" /><span className="font-body text-[10px] text-muted-foreground uppercase tracking-wider">Service</span></div>
                <p className="font-body text-sm font-semibold text-foreground">{appt.service}</p>
              </div>
              <div className="bg-muted/30 p-3 border border-border">
                <div className="flex items-center gap-1.5 mb-1"><Clock className="w-3.5 h-3.5 text-muted-foreground" /><span className="font-body text-[10px] text-muted-foreground uppercase tracking-wider">Time</span></div>
                <p className="font-body text-sm font-semibold text-foreground">{appt.time?.slice(0, 5)}</p>
              </div>
              <div className="bg-muted/30 p-3 border border-border">
                <div className="flex items-center gap-1.5 mb-1"><CalendarCheck className="w-3.5 h-3.5 text-muted-foreground" /><span className="font-body text-[10px] text-muted-foreground uppercase tracking-wider">Date</span></div>
                <p className="font-body text-sm font-semibold text-foreground">{format(new Date(appt.date + "T12:00:00"), "d MMM yyyy")}</p>
              </div>
              <div className="bg-muted/30 p-3 border border-border">
                <div className="flex items-center gap-1.5 mb-1"><span className="font-body text-[10px] text-muted-foreground">£</span><span className="font-body text-[10px] text-muted-foreground uppercase tracking-wider">Price</span></div>
                <p className="font-display text-sm font-bold text-primary">
                  {appt.is_subscription_trim ? <span className="text-green-500">Subscription ✓</span> : `£${Number(appt.price).toFixed(0)}`}
                </p>
              </div>
            </div>

            <div className="flex items-center justify-between">
              <span className="font-body text-xs text-muted-foreground uppercase tracking-wider">Status</span>
              <span className={`px-3 py-1 font-body text-xs font-bold uppercase tracking-wider rounded-full ${statusLabel[appt.status]?.class || "text-muted-foreground bg-muted"}`}>
                {statusLabel[appt.status]?.text || appt.status}
              </span>
            </div>

            {/* Status actions */}
            {appt.status === "pending" && (
              <div className="grid grid-cols-2 gap-2">
                <button onClick={() => updateStatus("scheduled")} className="flex items-center justify-center gap-1.5 bg-green-500/10 text-green-500 border border-green-500/20 px-3 py-2 font-body text-xs font-semibold uppercase tracking-wider hover:bg-green-500/20 transition-colors">
                  <Check className="w-3.5 h-3.5" /> Confirm
                </button>
                <button onClick={() => updateStatus("cancelled")} className="flex items-center justify-center gap-1.5 bg-destructive/10 text-destructive border border-destructive/20 px-3 py-2 font-body text-xs font-semibold uppercase tracking-wider hover:bg-destructive/20 transition-colors">
                  <Ban className="w-3.5 h-3.5" /> Reject
                </button>
              </div>
            )}
            {appt.status === "scheduled" && (
              <div className="grid grid-cols-2 gap-2">
                <button onClick={() => updateStatus("completed")} className="flex items-center justify-center gap-1.5 bg-primary/10 text-primary border border-primary/20 px-3 py-2 font-body text-xs font-semibold uppercase tracking-wider hover:bg-primary/20 transition-colors">
                  <Check className="w-3.5 h-3.5" /> Complete
                </button>
                <button onClick={() => updateStatus("no_show")} className="flex items-center justify-center gap-1.5 bg-muted text-muted-foreground border border-border px-3 py-2 font-body text-xs font-semibold uppercase tracking-wider hover:bg-muted/70 transition-colors">
                  <Clock className="w-3.5 h-3.5" /> No Show
                </button>
              </div>
            )}

            <div className="flex items-center justify-between">
              <span className="font-body text-xs text-muted-foreground uppercase tracking-wider">Payment</span>
              <div className="flex items-center gap-2">
                {appt.deposit_paid && (
                  <span className="inline-flex items-center gap-1 px-2 py-1 font-body text-[10px] font-bold uppercase tracking-wider rounded-full text-green-600 bg-green-500/15 border border-green-500/30">
                    <Check className="w-3 h-3" /> Deposit £{((appt.deposit_amount_cents ?? 500) / 100).toFixed(0)}
                  </span>
                )}
                <span className={`px-3 py-1 font-body text-xs font-bold uppercase tracking-wider rounded-full ${
                  appt.payment_status === "paid" ? "text-green-500 bg-green-500/10"
                  : appt.payment_status === "partial" ? "text-yellow-500 bg-yellow-500/10"
                  : appt.payment_status === "refunded" ? "text-destructive bg-destructive/10"
                  : "text-orange-400 bg-orange-400/10"
                }`}>
                  {appt.payment_status === "paid" ? `${appt.payment_method || "paid"}` : appt.payment_status}
                </span>
              </div>
            </div>

            {appt.payment_status === "unpaid" && (
              <div className="grid grid-cols-3 gap-2">
                <button onClick={() => setPayment("paid", "cash")} className="flex items-center justify-center gap-1.5 bg-green-500/10 text-green-500 border border-green-500/20 px-2 py-2 font-body text-xs font-semibold uppercase tracking-wider hover:bg-green-500/20 transition-colors">
                  <Banknote className="w-4 h-4" /> Cash
                </button>
                <button onClick={() => setPayment("paid", "card")} className="flex items-center justify-center gap-1.5 bg-blue-500/10 text-blue-500 border border-blue-500/20 px-2 py-2 font-body text-xs font-semibold uppercase tracking-wider hover:bg-blue-500/20 transition-colors">
                  <CreditCard className="w-4 h-4" /> Card
                </button>
                <button onClick={markPartial} className="flex items-center justify-center gap-1.5 bg-yellow-500/10 text-yellow-500 border border-yellow-500/20 px-2 py-2 font-body text-xs font-semibold uppercase tracking-wider hover:bg-yellow-500/20 transition-colors">
                  <MinusCircle className="w-4 h-4" /> Partial
                </button>
              </div>
            )}

            {(appt.payment_status === "paid" || appt.payment_status === "partial") && (
              <button onClick={markRefund} className="w-full flex items-center justify-center gap-2 bg-destructive/10 text-destructive border border-destructive/20 px-3 py-2 font-body text-xs font-semibold uppercase tracking-wider hover:bg-destructive/20 transition-colors">
                <RotateCcw className="w-4 h-4" /> Mark Refunded
              </button>
            )}

            {appt.source && (
              <div className="flex items-center justify-between">
                <span className="font-body text-xs text-muted-foreground uppercase tracking-wider">Booked via</span>
                <span className="font-body text-xs font-semibold text-foreground capitalize">{appt.source || "manual"}</span>
              </div>
            )}

            {appt.notes && !appt.notes.match(/^Phone:\s*[+\d\s()-]+$/i) && (
              <div className="bg-muted/30 p-3 border border-border">
                <div className="flex items-center gap-1.5 mb-1"><StickyNote className="w-3.5 h-3.5 text-muted-foreground" /><span className="font-body text-[10px] text-muted-foreground uppercase tracking-wider">Notes</span></div>
                <p className="font-body text-sm text-foreground whitespace-pre-wrap">{appt.notes}</p>
              </div>
            )}

            {appt.created_at && (
              <p className="font-body text-[10px] text-muted-foreground text-center">
                Booked {format(new Date(appt.created_at), "d MMM yyyy 'at' HH:mm")}
              </p>
            )}
          </div>
        )}

        {/* Footer — Manage actions (always pinned at bottom on all viewports) */}
        {!editing && (
          <div className="p-4 sm:p-5 border-t-2 border-primary/30 bg-card space-y-2 shrink-0">
            <p className="font-body text-[10px] text-muted-foreground uppercase tracking-wider text-center mb-1">Manage Booking</p>
            <div className="grid grid-cols-3 gap-2">
              <button onClick={() => setEditing(true)} className="flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-1.5 bg-muted/50 text-foreground border border-border px-2 py-2.5 font-body text-[11px] sm:text-xs font-semibold uppercase tracking-wider hover:bg-muted transition-colors rounded">
                <Pencil className="w-4 h-4" /> Edit
              </button>
              <button onClick={cancelAppt} disabled={appt.status === "cancelled"} className="flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-1.5 bg-orange-500/10 text-orange-500 border border-orange-500/20 px-2 py-2.5 font-body text-[11px] sm:text-xs font-semibold uppercase tracking-wider hover:bg-orange-500/20 transition-colors disabled:opacity-40 disabled:cursor-not-allowed rounded">
                <Ban className="w-4 h-4" /> Cancel
              </button>
              <button onClick={deleteAppt} className="flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-1.5 bg-destructive/10 text-destructive border border-destructive/20 px-2 py-2.5 font-body text-[11px] sm:text-xs font-semibold uppercase tracking-wider hover:bg-destructive/20 transition-colors rounded">
                <Trash2 className="w-4 h-4" /> Delete
              </button>
            </div>
            {getPhone(appt.notes) && (
              <div className="w-full flex items-center justify-center gap-2 bg-muted/30 text-muted-foreground border border-border px-4 py-2.5 font-body text-sm rounded">
                <Phone className="w-4 h-4" /> {getPhone(appt.notes)}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default BookingDetailsModal;
