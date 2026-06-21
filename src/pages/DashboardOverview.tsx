import { useEffect, useState, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Calendar, Users, DollarSign, TrendingUp, Plus, Award, Scissors, Clock, ArrowUpRight, ArrowDownRight, CreditCard, Banknote, Pencil, Trash2, Ban, Check } from "lucide-react";
import { format, startOfWeek, endOfWeek, startOfMonth, endOfMonth, subMonths } from "date-fns";
import { useNavigate } from "react-router-dom";
import { useBookingAlerts } from "@/components/NewBookingAlert";

const DashboardOverview = () => {
  const { user } = useAuth();
  const { confirmBooking, rejectBooking } = useBookingAlerts();
  const navigate = useNavigate();
  const [stats, setStats] = useState({
    todayCount: 0,
    weekRevenue: 0,
    monthRevenue: 0,
    lastMonthRevenue: 0,
    totalClients: 0,
    completedToday: 0,
    totalPoints: 0,
    topService: "",
    todayCash: 0,
    todayCard: 0,
    todayUnpaid: 0,
    todayRefunded: 0,
  });
  const [todayAppointments, setTodayAppointments] = useState<any[]>([]);
  const [pendingAll, setPendingAll] = useState<any[]>([]);
  const [recentClients, setRecentClients] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchData = useCallback(async () => {
    if (!user) return;
    const today = format(new Date(), "yyyy-MM-dd");
    const weekStart = format(startOfWeek(new Date(), { weekStartsOn: 1 }), "yyyy-MM-dd");
    const weekEnd = format(endOfWeek(new Date(), { weekStartsOn: 1 }), "yyyy-MM-dd");
    const monthStart = format(startOfMonth(new Date()), "yyyy-MM-dd");
    const monthEnd = format(endOfMonth(new Date()), "yyyy-MM-dd");
    const lastMonthStart = format(startOfMonth(subMonths(new Date(), 1)), "yyyy-MM-dd");
    const lastMonthEnd = format(endOfMonth(subMonths(new Date(), 1)), "yyyy-MM-dd");

    const [todayRes, weekRes, monthRes, lastMonthRes, clientsRes, recentClientsRes, allMonthAppts, pendingRes] = await Promise.all([
      supabase.from("appointments").select("*").eq("date", today).order("time"),
      supabase.from("appointments").select("price").eq("status", "completed").gte("date", weekStart).lte("date", weekEnd),
      supabase.from("appointments").select("price").eq("status", "completed").gte("date", monthStart).lte("date", monthEnd),
      supabase.from("appointments").select("price").eq("status", "completed").gte("date", lastMonthStart).lte("date", lastMonthEnd),
      supabase.from("clients").select("id", { count: "exact", head: true }),
      supabase.from("clients").select("name, loyalty_points, visit_count, last_visit_date").order("last_visit_date", { ascending: false }).limit(5),
      supabase.from("appointments").select("service").eq("status", "completed").gte("date", monthStart).lte("date", monthEnd),
      supabase.from("appointments").select("*").eq("status", "pending").order("date", { ascending: true }).order("time", { ascending: true }),
    ]);

    setPendingAll(pendingRes.data || []);

    const serviceCounts: Record<string, number> = {};
    (allMonthAppts.data || []).forEach((a: any) => {
      serviceCounts[a.service] = (serviceCounts[a.service] || 0) + 1;
    });
    const topService = Object.entries(serviceCounts).sort((a, b) => b[1] - a[1])[0]?.[0] || "—";

    const completedToday = (todayRes.data || []).filter((a: any) => a.status === "completed").length;

    const todayData = todayRes.data || [];
    const todayCash = todayData.filter((a: any) => a.payment_status === "paid" && a.payment_method === "cash").reduce((s: number, a: any) => s + Number(a.price), 0);
    const todayCard = todayData.filter((a: any) => a.payment_status === "paid" && a.payment_method === "card").reduce((s: number, a: any) => s + Number(a.price), 0);
    const todayUnpaid = todayData.filter((a: any) => a.payment_status === "unpaid" || a.payment_status === "partial").reduce((s: number, a: any) => s + Number(a.price), 0);
    const todayRefunded = todayData.filter((a: any) => a.payment_status === "refunded").reduce((s: number, a: any) => s + Number(a.price), 0);

    setTodayAppointments(todayData);
    setRecentClients(recentClientsRes.data || []);
    
    const monthRevenue = (monthRes.data || []).reduce((sum: number, a: any) => sum + Number(a.price), 0);
    const lastMonthRevenue = (lastMonthRes.data || []).reduce((sum: number, a: any) => sum + Number(a.price), 0);

    setStats({
      todayCount: todayRes.data?.length || 0,
      weekRevenue: (weekRes.data || []).reduce((sum: number, a: any) => sum + Number(a.price), 0),
      monthRevenue,
      lastMonthRevenue,
      totalClients: clientsRes.count || 0,
      completedToday,
      totalPoints: (recentClientsRes.data || []).reduce((sum: number, c: any) => sum + (c.loyalty_points || 0), 0),
      topService,
      todayCash,
      todayCard,
      todayUnpaid,
      todayRefunded,
    });
    setLoading(false);
  }, [user]);

  useEffect(() => { fetchData(); }, [fetchData]);

  // Realtime: auto-refresh when appointments change
  useEffect(() => {
    const channel = supabase
      .channel("dashboard-realtime")
      .on("postgres_changes", { event: "*", schema: "public", table: "appointments" }, () => {
        fetchData();
      })
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [fetchData]);

  const markComplete = async (id: string) => {
    const appointment = todayAppointments.find((a) => a.id === id);
    await supabase.from("appointments").update({ status: "completed" as any }).eq("id", id);
    
    if (appointment?.client_id) {
      const { data: client } = await supabase
        .from("clients")
        .select("visit_count, loyalty_points")
        .eq("id", appointment.client_id)
        .single();
      if (client) {
        await supabase.from("clients").update({
          visit_count: client.visit_count + 1,
          loyalty_points: client.loyalty_points + 10,
          last_visit_date: format(new Date(), "yyyy-MM-dd"),
        } as any).eq("id", appointment.client_id);
      }
    }
    fetchData();
  };

  const cancelAppointment = async (id: string) => {
    await supabase.from("appointments").update({ status: "cancelled" as any }).eq("id", id);
    fetchData();
  };

  const deleteAppointment = async (id: string) => {
    if (!confirm("Delete this appointment?")) return;
    await supabase.from("appointments").delete().eq("id", id);
    fetchData();
  };

  const editAppointment = (id: string) => {
    navigate(`/dashboard/appointments?edit=${id}`);
  };

  if (loading) {
    return (
      <div className="p-8 flex items-center justify-center min-h-[60vh]">
        <div className="text-center space-y-3">
          <div className="w-12 h-12 border-2 border-primary border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="font-body text-muted-foreground">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  const revenueChange = stats.lastMonthRevenue > 0
    ? ((stats.monthRevenue - stats.lastMonthRevenue) / stats.lastMonthRevenue * 100).toFixed(0)
    : stats.monthRevenue > 0 ? "+100" : "0";
  const isUp = Number(revenueChange) >= 0;

  const statCards = [
    {
      icon: Calendar,
      label: "Today's Queue",
      value: stats.todayCount,
      sub: `${stats.completedToday} completed`,
      accent: "bg-primary/10 text-primary",
    },
    {
      icon: TrendingUp,
      label: "This Week",
      value: `£${stats.weekRevenue.toFixed(0)}`,
      sub: "revenue",
      accent: "bg-primary/10 text-primary",
    },
    {
      icon: DollarSign,
      label: "This Month",
      value: `£${stats.monthRevenue.toFixed(0)}`,
      sub: (
        <span className={`inline-flex items-center gap-0.5 ${isUp ? "text-green-500" : "text-destructive"}`}>
          {isUp ? <ArrowUpRight className="w-3 h-3" /> : <ArrowDownRight className="w-3 h-3" />}
          {revenueChange}% vs last month
        </span>
      ),
      accent: "bg-primary/10 text-primary",
    },
    {
      icon: Users,
      label: "Total Clients",
      value: stats.totalClients,
      sub: "registered",
      accent: "bg-primary/10 text-primary",
    },
  ];

  const scheduled = todayAppointments.filter((a) => a.status === "scheduled");
  const completed = todayAppointments.filter((a) => a.status === "completed");
  const progressPercent = todayAppointments.length > 0
    ? Math.round((completed.length / todayAppointments.length) * 100) : 0;

  return (
    <div className="p-6 md:p-8 space-y-8">
      {/* Header with greeting */}
      <div className="flex items-start justify-between flex-wrap gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-foreground">
            Good {new Date().getHours() < 12 ? "Morning" : new Date().getHours() < 17 ? "Afternoon" : "Evening"} ✂️
          </h1>
          <p className="font-body text-muted-foreground mt-1">
            {format(new Date(), "EEEE, d MMMM yyyy")}
          </p>
        </div>
        <div className="flex gap-2">
          <a
            href="/dashboard/appointments?new=true"
            className="inline-flex items-center gap-2 bg-gradient-gold text-primary-foreground px-5 py-2.5 font-body text-xs font-bold tracking-widest uppercase hover:shadow-gold transition-all"
          >
            <Plus className="w-4 h-4" /> New Booking
          </a>
        </div>
      </div>

      {/* Pending Booking Requests — always visible regardless of date */}
      {pendingAll.length > 0 && (
        <div className="bg-orange-500/10 border-2 border-orange-500/40 p-5 space-y-3">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <h2 className="font-display text-lg font-bold text-orange-400 uppercase tracking-wider flex items-center gap-2">
              <Clock className="w-5 h-5" />
              {pendingAll.length} New Booking Request{pendingAll.length === 1 ? "" : "s"}
            </h2>
            <p className="font-body text-xs text-muted-foreground">Tap confirm to schedule, or reject to cancel</p>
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
                  <button
                    onClick={async () => { await confirmBooking(a.id); fetchData(); }}
                    className="inline-flex items-center gap-1 bg-green-600 text-white px-3 py-1.5 rounded font-body text-xs font-bold uppercase tracking-wider hover:bg-green-700 transition-colors"
                  >
                    <Check className="w-3.5 h-3.5" /> Confirm
                  </button>
                  <button
                    onClick={async () => { await rejectBooking(a.id); fetchData(); }}
                    className="inline-flex items-center gap-1 bg-destructive text-destructive-foreground px-3 py-1.5 rounded font-body text-xs font-bold uppercase tracking-wider hover:bg-destructive/80 transition-colors"
                  >
                    <Ban className="w-3.5 h-3.5" /> Reject
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Stats Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((s) => (
          <div key={s.label} className="bg-card border border-border p-5 hover:border-primary/30 transition-colors group">
            <div className={`w-10 h-10 rounded-lg ${s.accent} flex items-center justify-center mb-3 group-hover:scale-110 transition-transform`}>
              <s.icon className="w-5 h-5" />
            </div>
            <p className="font-display text-2xl font-bold text-foreground">{s.value}</p>
            <p className="font-body text-xs text-muted-foreground uppercase tracking-wider mt-1">{s.label}</p>
            <p className="font-body text-[10px] text-muted-foreground mt-0.5">{s.sub}</p>
          </div>
        ))}
      </div>

      {/* Two column layout */}
      <div className="grid lg:grid-cols-3 gap-6">
        {/* Today's Schedule - takes 2 cols */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-xl font-semibold text-foreground">Today's Schedule</h2>
            {todayAppointments.length > 0 && (
              <div className="flex items-center gap-3">
                <div className="w-32 h-2 bg-muted rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-gold rounded-full transition-all duration-500"
                    style={{ width: `${progressPercent}%` }}
                  />
                </div>
                <span className="font-body text-xs text-muted-foreground">{progressPercent}%</span>
              </div>
            )}
          </div>

          {todayAppointments.length === 0 ? (
            <div className="bg-card border border-border p-12 text-center">
              <Scissors className="w-10 h-10 text-muted-foreground/30 mx-auto mb-3" />
              <p className="font-body text-muted-foreground">No appointments scheduled for today</p>
              <a href="/dashboard/appointments?new=true" className="inline-block mt-3 font-body text-sm text-primary hover:underline">
                + Add one now
              </a>
            </div>
          ) : (
            <div className="space-y-2">
              {todayAppointments.map((appt, i) => (
                <div
                  key={appt.id}
                  className={`bg-card border border-border p-4 flex items-center justify-between gap-4 transition-all hover:border-primary/30 ${
                    appt.status === "completed" ? "opacity-60" : ""
                  }`}
                  style={{ animationDelay: `${i * 50}ms` }}
                >
                  <div className="flex items-center gap-4">
                    <div className="text-center min-w-[55px]">
                      <p className="font-display text-lg font-bold text-primary leading-none">
                        {appt.time?.slice(0, 5)}
                      </p>
                    </div>
                    <div className="h-8 w-px bg-border" />
                    <div>
                      <p className="font-body font-semibold text-foreground">{appt.client_name}</p>
                      <p className="font-body text-xs text-muted-foreground flex items-center gap-1.5">
                        <Scissors className="w-3 h-3" />
                        {appt.service} • £{Number(appt.price).toFixed(0)}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 flex-wrap">
                    {appt.status === "pending" ? (
                      <>
                        <button
                          onClick={async () => { await confirmBooking(appt.id); fetchData(); }}
                          className="inline-flex items-center gap-1 bg-green-600 text-white px-3 py-1.5 font-body text-xs font-bold uppercase tracking-wider hover:bg-green-700 transition-colors rounded"
                        >
                          <Check className="w-3.5 h-3.5" /> Confirm
                        </button>
                        <button
                          onClick={async () => { await rejectBooking(appt.id); fetchData(); }}
                          className="inline-flex items-center gap-1 bg-destructive text-destructive-foreground px-3 py-1.5 font-body text-xs font-bold uppercase tracking-wider hover:bg-destructive/80 transition-colors rounded"
                        >
                          <Ban className="w-3.5 h-3.5" /> Reject
                        </button>
                      </>
                    ) : appt.status === "completed" ? (
                      <span className="inline-flex items-center gap-1 font-body text-xs text-green-500 font-semibold uppercase tracking-wider bg-green-500/10 px-3 py-1.5 rounded-full">
                        ✓ Done
                      </span>
                    ) : appt.status === "cancelled" ? (
                      <span className="font-body text-xs text-destructive font-semibold uppercase tracking-wider bg-destructive/10 px-3 py-1.5 rounded-full">
                        Cancelled
                      </span>
                    ) : appt.status === "no_show" ? (
                      <span className="font-body text-xs text-muted-foreground font-semibold uppercase tracking-wider bg-muted px-3 py-1.5 rounded-full">
                        No Show
                      </span>
                    ) : (
                      <button
                        onClick={() => markComplete(appt.id)}
                        className="font-body text-xs bg-gradient-gold text-primary-foreground px-4 py-1.5 font-bold uppercase tracking-wider hover:shadow-gold transition-all"
                      >
                        Complete
                      </button>
                    )}
                    {appt.status === "scheduled" && (
                      <button onClick={() => cancelAppointment(appt.id)} className="p-1.5 hover:bg-destructive/10 text-muted-foreground hover:text-destructive transition-colors" title="Cancel">
                        <Ban className="w-4 h-4" />
                      </button>
                    )}
                    <button onClick={() => editAppointment(appt.id)} className="p-1.5 hover:bg-primary/10 text-muted-foreground hover:text-primary transition-colors" title="Edit">
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button onClick={() => deleteAppointment(appt.id)} className="p-1.5 hover:bg-destructive/10 text-muted-foreground hover:text-destructive transition-colors" title="Delete">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Right sidebar */}
        <div className="space-y-6">
          {/* Daily Revenue Summary */}
          <div className="bg-card border border-border p-5 space-y-4">
            <h3 className="font-display text-sm font-bold text-foreground uppercase tracking-wider flex items-center gap-2">
              <DollarSign className="w-4 h-4 text-primary" />
              Today's Revenue
            </h3>
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="font-body text-xs text-muted-foreground flex items-center gap-1.5">
                  <Banknote className="w-3.5 h-3.5" /> Cash
                </span>
                <span className="font-display text-sm font-bold text-green-500">£{stats.todayCash.toFixed(0)}</span>
              </div>
              <div className="h-px bg-border" />
              <div className="flex items-center justify-between">
                <span className="font-body text-xs text-muted-foreground flex items-center gap-1.5">
                  <CreditCard className="w-3.5 h-3.5" /> Card
                </span>
                <span className="font-display text-sm font-bold text-blue-500">£{stats.todayCard.toFixed(0)}</span>
              </div>
              <div className="h-px bg-border" />
              <div className="flex items-center justify-between">
                <span className="font-body text-xs text-muted-foreground">Unpaid</span>
                <span className="font-display text-sm font-bold text-orange-400">£{stats.todayUnpaid.toFixed(0)}</span>
              </div>
              {stats.todayRefunded > 0 && (
                <>
                  <div className="h-px bg-border" />
                  <div className="flex items-center justify-between">
                    <span className="font-body text-xs text-muted-foreground">Refunded</span>
                    <span className="font-display text-sm font-bold text-destructive">-£{stats.todayRefunded.toFixed(0)}</span>
                  </div>
                </>
              )}
              <div className="h-px bg-border" />
              <div className="flex items-center justify-between">
                <span className="font-body text-xs font-semibold text-foreground">Total Collected</span>
                <span className="font-display text-sm font-bold text-primary">£{(stats.todayCash + stats.todayCard).toFixed(0)}</span>
              </div>
            </div>
          </div>

          {/* Quick Insights */}
          <div className="bg-card border border-border p-5 space-y-4">
            <h3 className="font-display text-sm font-bold text-foreground uppercase tracking-wider flex items-center gap-2">
              <Scissors className="w-4 h-4 text-primary" />
              Quick Insights
            </h3>
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="font-body text-xs text-muted-foreground">Top Service</span>
                <span className="font-body text-xs font-semibold text-foreground">{stats.topService}</span>
              </div>
              <div className="h-px bg-border" />
              <div className="flex items-center justify-between">
                <span className="font-body text-xs text-muted-foreground">Completed Today</span>
                <span className="font-body text-xs font-semibold text-foreground">{stats.completedToday}/{stats.todayCount}</span>
              </div>
              <div className="h-px bg-border" />
              <div className="flex items-center justify-between">
                <span className="font-body text-xs text-muted-foreground">Avg / Appointment</span>
                <span className="font-body text-xs font-semibold text-primary">
                  £{todayAppointments.length > 0 ? (todayAppointments.reduce((s: number, a: any) => s + Number(a.price), 0) / todayAppointments.length).toFixed(0) : "0"}
                </span>
              </div>
            </div>
          </div>

          {/* Top Loyal Clients */}
          <div className="bg-card border border-border p-5 space-y-4">
            <h3 className="font-display text-sm font-bold text-foreground uppercase tracking-wider flex items-center gap-2">
              <Award className="w-4 h-4 text-primary" />
              Top Clients
            </h3>
            {recentClients.length === 0 ? (
              <p className="font-body text-xs text-muted-foreground">No clients yet</p>
            ) : (
              <div className="space-y-3">
                {recentClients.map((c, i) => {
                  let tier = "Bronze";
                  if (c.visit_count >= 50) tier = "Platinum";
                  else if (c.visit_count >= 25) tier = "Gold";
                  else if (c.visit_count >= 10) tier = "Silver";

                  const tierStyle: Record<string, string> = {
                    Bronze: "text-amber-600",
                    Silver: "text-gray-400",
                    Gold: "text-primary",
                    Platinum: "text-indigo-400",
                  };

                  return (
                    <div key={i} className="flex items-center justify-between">
                      <div className="flex items-center gap-2 min-w-0">
                        <div className="w-7 h-7 bg-muted rounded-full flex items-center justify-center flex-shrink-0">
                          <span className="font-body text-[10px] font-bold text-foreground">{c.name?.charAt(0)}</span>
                        </div>
                        <div className="min-w-0">
                          <p className="font-body text-xs font-semibold text-foreground truncate">{c.name}</p>
                          <p className={`font-body text-[10px] font-bold uppercase tracking-wider ${tierStyle[tier]}`}>{tier}</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="font-display text-sm font-bold text-primary">{c.loyalty_points}</p>
                        <p className="font-body text-[10px] text-muted-foreground">pts</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Quick Actions */}
          <div className="space-y-2">
            <a
              href="/dashboard/clients"
              className="flex items-center gap-3 bg-card border border-border p-4 hover:border-primary/30 transition-colors group"
            >
              <Users className="w-5 h-5 text-muted-foreground group-hover:text-primary transition-colors" />
              <span className="font-body text-sm text-foreground">View All Clients</span>
            </a>
            <a
              href="/dashboard/loyalty"
              className="flex items-center gap-3 bg-card border border-border p-4 hover:border-primary/30 transition-colors group"
            >
              <Award className="w-5 h-5 text-muted-foreground group-hover:text-primary transition-colors" />
              <span className="font-body text-sm text-foreground">Manage Loyalty</span>
            </a>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DashboardOverview;
