import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Plus, X, Check, Ban, Clock, CreditCard, Banknote, RotateCcw, MinusCircle } from "lucide-react";
import { format } from "date-fns";
import { useSearchParams } from "react-router-dom";
import BookingDetailsModal, { type BookingAppt } from "@/components/BookingDetailsModal";

const serviceOptions = ["Full Trim", "Celebrity Package", "Shape Up", "Kids Cut (Under 13)", "Kids Cut (13+)"];
const priceDefaults: Record<string, number> = { "Full Trim": 50, "Celebrity Package": 200, "Shape Up": 25, "Kids Cut (Under 13)": 25, "Kids Cut (13+)": 30, "Kids Cut": 25 };

type ClientOption = { id: string; name: string };

const Appointments = () => {
  const { user } = useAuth();
  const [searchParams] = useSearchParams();
  const [appointments, setAppointments] = useState<any[]>([]);
  const [pendingAll, setPendingAll] = useState<any[]>([]);
  const prefillDate = searchParams.get("date");
  const [showForm, setShowForm] = useState(searchParams.get("new") === "true"); 
  const editFromDashboard = searchParams.get("edit");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [filterDate, setFilterDate] = useState(prefillDate || format(new Date(), "yyyy-MM-dd"));
  const [clientsList, setClientsList] = useState<ClientOption[]>([]);
  const [selectedAppt, setSelectedAppt] = useState<BookingAppt | null>(null);

  // Form state
  const [clientName, setClientName] = useState("");
  const [selectedClientId, setSelectedClientId] = useState<string | null>(null);
  const [service, setService] = useState(serviceOptions[0]);
  const [price, setPrice] = useState(priceDefaults[serviceOptions[0]]);
  const [date, setDate] = useState(prefillDate || format(new Date(), "yyyy-MM-dd"));
  const [time, setTime] = useState("10:00");
  const [notes, setNotes] = useState("");

  const fetchClients = async () => {
    if (!user) return;
    const { data } = await supabase.from("clients").select("id, name").order("name");
    setClientsList(data || []);
  };

  const fetchAppointments = async () => {
    if (!user) return;
    const { data } = await supabase
      .from("appointments")
      .select("*, clients(name)")
      .eq("date", filterDate)
      .order("time");
    setAppointments(data || []);
    setLoading(false);
  };

  const fetchPending = async () => {
    if (!user) return;
    const { data } = await supabase
      .from("appointments")
      .select("*")
      .eq("status", "pending")
      .order("date", { ascending: true })
      .order("time", { ascending: true });
    setPendingAll(data || []);
  };

  useEffect(() => { fetchClients(); }, [user]);
  useEffect(() => { fetchAppointments(); fetchPending(); }, [user, filterDate]);

  // Realtime: refresh when any appointment changes
  useEffect(() => {
    if (!user) return;
    const ch = supabase
      .channel("appointments-page-realtime")
      .on("postgres_changes", { event: "*", schema: "public", table: "appointments" }, () => {
        fetchAppointments();
        fetchPending();
      })
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [user, filterDate]);

  // Auto-open edit form when navigating from dashboard
  useEffect(() => {
    if (editFromDashboard && appointments.length > 0 && !editingId) {
      const appt = appointments.find((a) => a.id === editFromDashboard);
      if (appt) {
        startEdit(appt);
      } else {
        // Appointment might be on a different date, fetch it
        supabase.from("appointments").select("*").eq("id", editFromDashboard).single().then(({ data }) => {
          if (data) {
            setFilterDate(data.date);
            setTimeout(() => startEdit(data), 300);
          }
        });
      }
    }
  }, [editFromDashboard, appointments]);

  const handleClientSelect = (clientId: string) => {
    if (clientId === "") {
      setSelectedClientId(null);
      setClientName("");
    } else {
      setSelectedClientId(clientId);
      const c = clientsList.find((cl) => cl.id === clientId);
      if (c) setClientName(c.name);
    }
  };

  const handleServiceChange = (s: string) => {
    setService(s);
    if (!editingId) setPrice(priceDefaults[s] || 0);
  };

  const resetForm = () => {
    setClientName(""); setSelectedClientId(null); setService(serviceOptions[0]); setPrice(priceDefaults[serviceOptions[0]]);
    setDate(format(new Date(), "yyyy-MM-dd")); setTime("10:00"); setNotes("");
    setEditingId(null); setShowForm(false);
  };

  const startEdit = (a: any) => {
    setEditingId(a.id);
    setClientName(a.client_name);
    setSelectedClientId(a.client_id || null);
    setService(a.service);
    setPrice(Number(a.price));
    setDate(a.date);
    setTime(a.time?.slice(0, 5) || "10:00");
    setNotes(a.notes || "");
    setShowForm(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    if (editingId) {
      await supabase.from("appointments").update({
        client_name: clientName, client_id: selectedClientId, service, price, date, time, notes: notes || null,
      } as any).eq("id", editingId);
    } else {
      await supabase.from("appointments").insert({
        user_id: user.id, client_name: clientName, client_id: selectedClientId, service, price, date, time, notes: notes || null,
      } as any);
    }

    resetForm();
    setFilterDate(date);
    fetchAppointments();
  };

  const deleteAppointment = async (id: string) => {
    if (!confirm("Delete this appointment?")) return;
    await supabase.from("appointments").delete().eq("id", id);
    fetchAppointments();
  };

  const markPayment = async (id: string, method: "cash" | "card") => {
    await supabase.from("appointments").update({ payment_status: "paid", payment_method: method } as any).eq("id", id);
    fetchAppointments();
  };

  const markPartialPayment = async (id: string) => {
    const amountStr = prompt("Enter amount paid (£):");
    if (!amountStr) return;
    const amount = Number(amountStr);
    if (isNaN(amount) || amount <= 0) return;
    const methodChoice = prompt("Payment method? Type 'cash' or 'card':");
    const method = methodChoice === "card" ? "card" : "cash";
    // Store partial info in notes-style approach via payment fields
    await supabase.from("appointments").update({ 
      payment_status: "partial", 
      payment_method: method,
      notes: (appointments.find(a => a.id === id)?.notes || "") + ` | Partial: £${amount} (${method})`
    } as any).eq("id", id);
    fetchAppointments();
  };

  const markRefund = async (id: string) => {
    if (!confirm("Mark this appointment as refunded?")) return;
    await supabase.from("appointments").update({ payment_status: "refunded", payment_method: null } as any).eq("id", id);
    fetchAppointments();
  };

  const updateStatus = async (id: string, status: string) => {
    const target = appointments.find((a) => a.id === id) || pendingAll.find((a) => a.id === id);
    await supabase.from("appointments").update({ status } as any).eq("id", id);

    // Notify client via WhatsApp + push when confirming or rejecting
    if (status === "scheduled" || status === "cancelled") {
      try {
        const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
        fetch(`${SUPABASE_URL}/functions/v1/notify-client-status`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ appointment_id: id, new_status: status }),
        });
      } catch (e) {
        console.error("Client notification error:", e);
      }
    }

    // Auto-refund deposit on cancel
    if (status === "cancelled" && target?.deposit_paid) {
      const { getStripeEnvironment } = await import("@/lib/stripe");
      const { toast } = await import("sonner");
      toast.loading("Refunding deposit...", { id: `refund-${id}` });
      const { data, error: refundErr } = await supabase.functions.invoke("refund-deposit", {
        body: { appointment_id: id, environment: getStripeEnvironment(), reason: "Cancelled by barber" },
      });
      if (refundErr || !data?.refunded) {
        toast.error(data?.error || "Could not auto-refund. Refund manually in Stripe.", { id: `refund-${id}` });
      } else {
        toast.success(`Refunded £${(data.amount_cents / 100).toFixed(0)} deposit`, { id: `refund-${id}` });
      }
    }

    // Auto-award loyalty points when marking as completed
    if (status === "completed") {
      const appointment = appointments.find((a) => a.id === id);
      if (appointment?.client_id) {
        const { data: client } = await supabase
          .from("clients")
          .select("visit_count, loyalty_points")
          .eq("id", appointment.client_id)
          .single();
        
        if (client) {
          await supabase
            .from("clients")
            .update({
              visit_count: client.visit_count + 1,
              loyalty_points: client.loyalty_points + 10,
              last_visit_date: format(new Date(), "yyyy-MM-dd"),
            } as any)
            .eq("id", appointment.client_id);
        }
      }
    }
    
    fetchAppointments();
    fetchPending();
  };

  const statusColors: Record<string, string> = {
    pending: "text-orange-500", scheduled: "text-primary", completed: "text-green-500", cancelled: "text-destructive", no_show: "text-muted-foreground",
  };

  const paymentBadge = (a: any) => {
    if (a.payment_status === "paid") {
      return (
        <span className="inline-flex items-center gap-1 font-body text-xs font-semibold uppercase tracking-wider text-green-500">
          {a.payment_method === "card" ? <CreditCard className="w-3 h-3" /> : <Banknote className="w-3 h-3" />}
          {a.payment_method}
        </span>
      );
    }
    if (a.payment_status === "partial") {
      return (
        <span className="inline-flex items-center gap-1 font-body text-xs font-semibold uppercase tracking-wider text-yellow-500">
          <MinusCircle className="w-3 h-3" /> Partial
        </span>
      );
    }
    if (a.payment_status === "refunded") {
      return (
        <span className="inline-flex items-center gap-1 font-body text-xs font-semibold uppercase tracking-wider text-destructive">
          <RotateCcw className="w-3 h-3" /> Refunded
        </span>
      );
    }
    return <span className="font-body text-xs font-semibold uppercase tracking-wider text-orange-400">Unpaid</span>;
  };

  return (
    <div className="p-6 md:p-8 space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <h1 className="font-display text-3xl font-bold text-foreground">Appointments</h1>
        <button
          onClick={() => { if (showForm) resetForm(); else setShowForm(true); }}
          className="inline-flex items-center gap-2 bg-gradient-gold text-primary-foreground px-5 py-2.5 font-body text-xs font-bold tracking-widest uppercase hover:shadow-gold transition-all"
        >
          {showForm ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
          {showForm ? "Cancel" : "Add Appointment"}
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleSubmit} className="bg-card border border-border p-6 grid md:grid-cols-2 gap-4">
          <div>
            <label className="font-body text-sm text-foreground block mb-1">Client *</label>
            <select
              value={selectedClientId || ""}
              onChange={(e) => handleClientSelect(e.target.value)}
              className="w-full bg-input border border-border text-foreground px-4 py-2.5 font-body text-sm focus:outline-none focus:border-primary"
            >
              <option value="">-- Walk-in (type name below) --</option>
              {clientsList.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          <div>
            <label className="font-body text-sm text-foreground block mb-1">Client Name *</label>
            <input value={clientName} onChange={(e) => setClientName(e.target.value)} required className="w-full bg-input border border-border text-foreground px-4 py-2.5 font-body text-sm focus:outline-none focus:border-primary" placeholder={selectedClientId ? "Auto-filled from client" : "Walk-in client name"} />
          </div>
          <div>
            <label className="font-body text-sm text-foreground block mb-1">Service *</label>
            <select value={service} onChange={(e) => handleServiceChange(e.target.value)} className="w-full bg-input border border-border text-foreground px-4 py-2.5 font-body text-sm focus:outline-none focus:border-primary">
              {serviceOptions.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
          <div>
            <label className="font-body text-sm text-foreground block mb-1">Price (£)</label>
            <input type="number" value={price} onChange={(e) => setPrice(Number(e.target.value))} className="w-full bg-input border border-border text-foreground px-4 py-2.5 font-body text-sm focus:outline-none focus:border-primary" />
          </div>
          <div>
            <label className="font-body text-sm text-foreground block mb-1">Date *</label>
            <input type="date" value={date} onChange={(e) => setDate(e.target.value)} required className="w-full bg-input border border-border text-foreground px-4 py-2.5 font-body text-sm focus:outline-none focus:border-primary" />
          </div>
          <div>
            <label className="font-body text-sm text-foreground block mb-1">Time *</label>
            <input type="time" value={time} onChange={(e) => setTime(e.target.value)} required className="w-full bg-input border border-border text-foreground px-4 py-2.5 font-body text-sm focus:outline-none focus:border-primary" />
          </div>
          <div>
            <label className="font-body text-sm text-foreground block mb-1">Notes</label>
            <input value={notes} onChange={(e) => setNotes(e.target.value)} className="w-full bg-input border border-border text-foreground px-4 py-2.5 font-body text-sm focus:outline-none focus:border-primary" placeholder="Optional notes" />
          </div>
          <div className="md:col-span-2">
            <button type="submit" className="bg-gradient-gold text-primary-foreground px-8 py-2.5 font-body text-xs font-bold tracking-widest uppercase hover:shadow-gold transition-all">
              {editingId ? "Update Appointment" : "Save Appointment"}
            </button>
          </div>
        </form>
      )}

      {pendingAll.length > 0 && (
        <div className="bg-orange-500/10 border-2 border-orange-500/40 p-5 space-y-3">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <h2 className="font-display text-lg font-bold text-orange-400 uppercase tracking-wider flex items-center gap-2">
              <Clock className="w-5 h-5" />
              {pendingAll.length} Pending Request{pendingAll.length === 1 ? "" : "s"}
            </h2>
            <p className="font-body text-xs text-muted-foreground">New booking requests awaiting your confirmation</p>
          </div>
          <div className="space-y-2">
            {pendingAll.map((a) => (
              <div key={a.id} className="bg-card border border-orange-500/30 p-4 flex items-center justify-between gap-3 flex-wrap">
                <div className="min-w-0">
                  <p className="font-body font-semibold text-foreground truncate">
                    {a.client_name} <span className="text-muted-foreground font-normal">— {a.service}</span>
                  </p>
                  <p className="font-body text-sm text-muted-foreground">
                    {format(new Date(a.date + "T12:00:00"), "EEE d MMM yyyy")} at {a.time?.slice(0, 5)} • £{Number(a.price).toFixed(0)}
                  </p>
                  {a.notes && <p className="font-body text-xs text-muted-foreground mt-0.5 truncate">{a.notes}</p>}
                </div>
                <div className="flex items-center gap-2 flex-wrap">
                  <button onClick={() => updateStatus(a.id, "scheduled")} className="inline-flex items-center gap-1 bg-green-600 text-white px-3 py-1.5 rounded font-body text-xs font-bold uppercase tracking-wider hover:bg-green-700 transition-colors">
                    <Check className="w-3.5 h-3.5" /> Confirm
                  </button>
                  <button onClick={() => updateStatus(a.id, "cancelled")} className="inline-flex items-center gap-1 bg-destructive text-destructive-foreground px-3 py-1.5 rounded font-body text-xs font-bold uppercase tracking-wider hover:bg-destructive/80 transition-colors">
                    <Ban className="w-3.5 h-3.5" /> Reject
                  </button>
                  <button onClick={() => setFilterDate(a.date)} className="font-body text-xs text-primary hover:underline px-2">
                    View date
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="flex items-center gap-3">
        <label className="font-body text-sm text-muted-foreground">Date:</label>
        <input type="date" value={filterDate} onChange={(e) => setFilterDate(e.target.value)} className="bg-input border border-border text-foreground px-3 py-2 font-body text-sm focus:outline-none focus:border-primary" />
      </div>

      {loading ? (
        <p className="font-body text-muted-foreground">Loading...</p>
      ) : appointments.length === 0 ? (
        <div className="bg-card border border-border p-8 text-center">
          <p className="font-body text-muted-foreground">No appointments for {format(new Date(filterDate), "d MMMM yyyy")}.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {appointments.map((a) => {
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
                onClick={() => setSelectedAppt(a as BookingAppt)}
                className="w-full bg-card border border-border p-5 pl-6 pr-6 relative flex items-center justify-between gap-4 flex-wrap hover:border-primary/40 transition-colors text-left overflow-hidden"
              >
                <span className={`absolute left-0 top-0 bottom-0 w-1.5 ${stripeColor}`} aria-hidden />
                <span className={`absolute right-0 top-0 bottom-0 w-1.5 ${payColor}`} aria-hidden />
                <div className="flex items-center gap-4 min-w-0">
                  <div className="text-center min-w-[60px]">
                    <p className="font-display text-lg font-bold text-primary">{a.time?.slice(0, 5)}</p>
                  </div>
                  <div className="min-w-0">
                    <p className="font-body font-semibold text-foreground truncate">{a.client_name}</p>
                    <p className="font-body text-sm text-muted-foreground">{a.service} • £{Number(a.price).toFixed(0)}</p>
                    <div className="flex items-center gap-2 mt-1 flex-wrap">
                      {paymentBadge(a)}
                      {a.deposit_paid && (
                        <span className="inline-flex items-center gap-1 px-1.5 py-0.5 font-body text-[10px] font-bold uppercase tracking-wider rounded text-green-600 bg-green-500/15 border border-green-500/30">
                          <Check className="w-3 h-3" /> Deposit
                        </span>
                      )}
                    </div>
                    {a.notes && <p className="font-body text-xs text-muted-foreground mt-1 truncate">{a.notes}</p>}
                  </div>
                </div>
                <span className={`font-body text-xs font-semibold uppercase tracking-wider ${statusColors[a.status] || ""}`}>
                  {a.status}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {selectedAppt && (
        <BookingDetailsModal
          appt={selectedAppt}
          onClose={() => setSelectedAppt(null)}
          onUpdated={(updated) => {
            setSelectedAppt(updated);
            fetchAppointments();
            fetchPending();
          }}
          onDeleted={() => {
            setSelectedAppt(null);
            fetchAppointments();
            fetchPending();
          }}
        />
      )}
    </div>
  );
};

export default Appointments;
