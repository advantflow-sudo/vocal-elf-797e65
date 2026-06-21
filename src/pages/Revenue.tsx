import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import {
  format,
  startOfWeek,
  endOfWeek,
  startOfMonth,
  endOfMonth,
  subWeeks,
  subMonths,
  eachDayOfInterval,
  eachWeekOfInterval,
  addDays,
} from "date-fns";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import { Banknote, CreditCard, TrendingUp, RotateCcw, Wallet } from "lucide-react";

type ViewMode = "weekly" | "monthly";

const COLORS = {
  cash: "#22c55e",
  card: "#3b82f6",
  unpaid: "#f97316",
  refunded: "#ef4444",
};

const Revenue = () => {
  const { user } = useAuth();
  const [viewMode, setViewMode] = useState<ViewMode>("weekly");
  const [chartData, setChartData] = useState<any[]>([]);
  const [summary, setSummary] = useState({ cash: 0, card: 0, unpaid: 0, refunded: 0, total: 0 });
  const [depositSummary, setDepositSummary] = useState({ collected: 0, refunded: 0, count: 0 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    const fetchRevenue = async () => {
      setLoading(true);

      let startDate: string;
      let endDate: string;

      if (viewMode === "weekly") {
        // Last 8 weeks
        const now = new Date();
        const start = subWeeks(startOfWeek(now, { weekStartsOn: 1 }), 7);
        startDate = format(start, "yyyy-MM-dd");
        endDate = format(endOfWeek(now, { weekStartsOn: 1 }), "yyyy-MM-dd");
      } else {
        // Last 6 months
        const now = new Date();
        const start = startOfMonth(subMonths(now, 5));
        startDate = format(start, "yyyy-MM-dd");
        endDate = format(endOfMonth(now), "yyyy-MM-dd");
      }

      const { data } = await supabase
        .from("appointments")
        .select("date, price, payment_status, payment_method, status")
        .gte("date", startDate)
        .lte("date", endDate)
        .in("status", ["completed", "scheduled"]);

      const appointments = data || [];

      // Build chart data
      if (viewMode === "weekly") {
        const now = new Date();
        const weeks = eachWeekOfInterval(
          {
            start: subWeeks(startOfWeek(now, { weekStartsOn: 1 }), 7),
            end: now,
          },
          { weekStartsOn: 1 }
        );

        const grouped = weeks.map((weekStart) => {
          const wEnd = addDays(weekStart, 6);
          const weekAppts = appointments.filter((a) => {
            const d = a.date;
            return d >= format(weekStart, "yyyy-MM-dd") && d <= format(wEnd, "yyyy-MM-dd");
          });

          return {
            label: format(weekStart, "d MMM"),
            cash: weekAppts
              .filter((a) => a.payment_status === "paid" && a.payment_method === "cash")
              .reduce((s, a) => s + Number(a.price), 0),
            card: weekAppts
              .filter((a) => a.payment_status === "paid" && a.payment_method === "card")
              .reduce((s, a) => s + Number(a.price), 0),
            unpaid: weekAppts
              .filter((a) => a.payment_status === "unpaid" || a.payment_status === "partial")
              .reduce((s, a) => s + Number(a.price), 0),
            refunded: weekAppts
              .filter((a) => a.payment_status === "refunded")
              .reduce((s, a) => s + Number(a.price), 0),
          };
        });
        setChartData(grouped);
      } else {
        const now = new Date();
        const months = Array.from({ length: 6 }, (_, i) => {
          const m = subMonths(now, 5 - i);
          return { start: startOfMonth(m), end: endOfMonth(m), label: format(m, "MMM yyyy") };
        });

        const grouped = months.map(({ start, end, label }) => {
          const monthAppts = appointments.filter((a) => {
            return a.date >= format(start, "yyyy-MM-dd") && a.date <= format(end, "yyyy-MM-dd");
          });

          return {
            label,
            cash: monthAppts
              .filter((a) => a.payment_status === "paid" && a.payment_method === "cash")
              .reduce((s, a) => s + Number(a.price), 0),
            card: monthAppts
              .filter((a) => a.payment_status === "paid" && a.payment_method === "card")
              .reduce((s, a) => s + Number(a.price), 0),
            unpaid: monthAppts
              .filter((a) => a.payment_status === "unpaid" || a.payment_status === "partial")
              .reduce((s, a) => s + Number(a.price), 0),
            refunded: monthAppts
              .filter((a) => a.payment_status === "refunded")
              .reduce((s, a) => s + Number(a.price), 0),
          };
        });
        setChartData(grouped);
      }

      // Overall summary
      const cash = appointments
        .filter((a) => a.payment_status === "paid" && a.payment_method === "cash")
        .reduce((s, a) => s + Number(a.price), 0);
      const card = appointments
        .filter((a) => a.payment_status === "paid" && a.payment_method === "card")
        .reduce((s, a) => s + Number(a.price), 0);
      const unpaid = appointments
        .filter((a) => a.payment_status === "unpaid" || a.payment_status === "partial")
        .reduce((s, a) => s + Number(a.price), 0);
      const refunded = appointments
        .filter((a) => a.payment_status === "refunded")
        .reduce((s, a) => s + Number(a.price), 0);

      setSummary({ cash, card, unpaid, refunded, total: cash + card });

      // Deposit summary for current month
      const monthStart = format(startOfMonth(new Date()), "yyyy-MM-dd'T'00:00:00");
      const { data: deposits } = await supabase
        .from("payments")
        .select("amount_cents, status")
        .eq("payment_type", "deposit")
        .gte("created_at", monthStart);
      const dCollected = (deposits || [])
        .filter((p) => p.status === "paid")
        .reduce((s, p) => s + p.amount_cents, 0) / 100;
      const dRefunded = (deposits || [])
        .filter((p) => p.status === "refunded")
        .reduce((s, p) => s + p.amount_cents, 0) / 100;
      setDepositSummary({
        collected: dCollected,
        refunded: dRefunded,
        count: (deposits || []).filter((p) => p.status === "paid").length,
      });

      setLoading(false);
    };
    fetchRevenue();
  }, [user, viewMode]);

  const pieData = [
    { name: "Cash", value: summary.cash, color: COLORS.cash },
    { name: "Card", value: summary.card, color: COLORS.card },
    { name: "Unpaid", value: summary.unpaid, color: COLORS.unpaid },
    ...(summary.refunded > 0 ? [{ name: "Refunded", value: summary.refunded, color: COLORS.refunded }] : []),
  ].filter((d) => d.value > 0);

  if (loading) {
    return (
      <div className="p-8 flex items-center justify-center min-h-[60vh]">
        <div className="text-center space-y-3">
          <div className="w-12 h-12 border-2 border-primary border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="font-body text-muted-foreground">Loading revenue data...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 md:p-8 space-y-8">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-foreground">Revenue Reports</h1>
          <p className="font-body text-muted-foreground mt-1">Cash vs card payment trends</p>
        </div>
        <div className="flex bg-card border border-border">
          <button
            onClick={() => setViewMode("weekly")}
            className={`px-5 py-2 font-body text-xs font-bold uppercase tracking-widest transition-all ${
              viewMode === "weekly"
                ? "bg-gradient-gold text-primary-foreground"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            Weekly
          </button>
          <button
            onClick={() => setViewMode("monthly")}
            className={`px-5 py-2 font-body text-xs font-bold uppercase tracking-widest transition-all ${
              viewMode === "monthly"
                ? "bg-gradient-gold text-primary-foreground"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            Monthly
          </button>
        </div>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-card border border-border p-5">
          <div className="w-10 h-10 rounded-lg bg-green-500/10 flex items-center justify-center mb-3">
            <Banknote className="w-5 h-5 text-green-500" />
          </div>
          <p className="font-display text-2xl font-bold text-foreground">£{summary.cash.toFixed(0)}</p>
          <p className="font-body text-xs text-muted-foreground uppercase tracking-wider mt-1">Cash</p>
        </div>
        <div className="bg-card border border-border p-5">
          <div className="w-10 h-10 rounded-lg bg-blue-500/10 flex items-center justify-center mb-3">
            <CreditCard className="w-5 h-5 text-blue-500" />
          </div>
          <p className="font-display text-2xl font-bold text-foreground">£{summary.card.toFixed(0)}</p>
          <p className="font-body text-xs text-muted-foreground uppercase tracking-wider mt-1">Card</p>
        </div>
        <div className="bg-card border border-border p-5">
          <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center mb-3">
            <TrendingUp className="w-5 h-5 text-primary" />
          </div>
          <p className="font-display text-2xl font-bold text-foreground">£{summary.total.toFixed(0)}</p>
          <p className="font-body text-xs text-muted-foreground uppercase tracking-wider mt-1">Total Collected</p>
        </div>
        <div className="bg-card border border-border p-5">
          <div className="w-10 h-10 rounded-lg bg-orange-400/10 flex items-center justify-center mb-3">
            <RotateCcw className="w-5 h-5 text-orange-400" />
          </div>
          <p className="font-display text-2xl font-bold text-foreground">£{summary.unpaid.toFixed(0)}</p>
          <p className="font-body text-xs text-muted-foreground uppercase tracking-wider mt-1">Outstanding</p>
        </div>
      </div>

      {/* Deposits this month — Stripe vs in-shop */}
      <div className="bg-card border border-border p-6 space-y-4">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div>
            <h2 className="font-display text-lg font-semibold text-foreground flex items-center gap-2">
              <Wallet className="w-5 h-5 text-primary" />
              Deposits vs In-Shop ({format(new Date(), "MMMM yyyy")})
            </h2>
            <p className="font-body text-xs text-muted-foreground mt-1">
              Online deposits collected via Stripe vs payments taken in the shop
            </p>
          </div>
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="bg-primary/5 border border-primary/20 p-4 rounded">
            <p className="font-body text-[10px] text-muted-foreground uppercase tracking-wider">Online Deposits</p>
            <p className="font-display text-2xl font-bold text-primary mt-1">£{depositSummary.collected.toFixed(2)}</p>
            <p className="font-body text-xs text-muted-foreground mt-0.5">{depositSummary.count} bookings</p>
          </div>
          <div className="bg-destructive/5 border border-destructive/20 p-4 rounded">
            <p className="font-body text-[10px] text-muted-foreground uppercase tracking-wider">Refunded Deposits</p>
            <p className="font-display text-2xl font-bold text-destructive mt-1">£{depositSummary.refunded.toFixed(2)}</p>
          </div>
          <div className="bg-green-500/5 border border-green-500/20 p-4 rounded">
            <p className="font-body text-[10px] text-muted-foreground uppercase tracking-wider">In-Shop (Cash + Card)</p>
            <p className="font-display text-2xl font-bold text-green-600 mt-1">£{(summary.cash + summary.card).toFixed(2)}</p>
          </div>
          <div className="bg-muted/30 border border-border p-4 rounded">
            <p className="font-body text-[10px] text-muted-foreground uppercase tracking-wider">Net Online</p>
            <p className="font-display text-2xl font-bold text-foreground mt-1">£{(depositSummary.collected - depositSummary.refunded).toFixed(2)}</p>
          </div>
        </div>
      </div>

      {/* Bar Chart */}
      <div className="bg-card border border-border p-6">
        <h2 className="font-display text-lg font-semibold text-foreground mb-6">
          {viewMode === "weekly" ? "Last 8 Weeks" : "Last 6 Months"} — Cash vs Card
        </h2>
        {chartData.length === 0 ? (
          <p className="font-body text-muted-foreground text-center py-12">No payment data to display yet.</p>
        ) : (
          <ResponsiveContainer width="100%" height={320}>
            <BarChart data={chartData} barGap={2}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
              <XAxis dataKey="label" tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} />
              <YAxis tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} tickFormatter={(v) => `£${v}`} />
              <Tooltip
                contentStyle={{
                  backgroundColor: "hsl(var(--card))",
                  border: "1px solid hsl(var(--border))",
                  borderRadius: "0",
                  fontFamily: "var(--font-body)",
                  fontSize: "12px",
                }}
                formatter={(value: number, name: string) => [`£${value.toFixed(0)}`, name.charAt(0).toUpperCase() + name.slice(1)]}
              />
              <Legend wrapperStyle={{ fontSize: "12px" }} />
              <Bar dataKey="cash" fill={COLORS.cash} name="Cash" radius={[2, 2, 0, 0]} />
              <Bar dataKey="card" fill={COLORS.card} name="Card" radius={[2, 2, 0, 0]} />
              <Bar dataKey="unpaid" fill={COLORS.unpaid} name="Unpaid" radius={[2, 2, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        )}
      </div>

      {/* Pie chart + breakdown */}
      <div className="grid lg:grid-cols-2 gap-6">
        <div className="bg-card border border-border p-6">
          <h2 className="font-display text-lg font-semibold text-foreground mb-6">Payment Breakdown</h2>
          {pieData.length === 0 ? (
            <p className="font-body text-muted-foreground text-center py-12">No data yet.</p>
          ) : (
            <ResponsiveContainer width="100%" height={260}>
              <PieChart>
                <Pie
                  data={pieData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={100}
                  paddingAngle={3}
                  dataKey="value"
                  label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                >
                  {pieData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: "hsl(var(--card))",
                    border: "1px solid hsl(var(--border))",
                    borderRadius: "0",
                    fontSize: "12px",
                  }}
                  formatter={(value: number) => `£${value.toFixed(0)}`}
                />
              </PieChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* Detailed breakdown table */}
        <div className="bg-card border border-border p-6">
          <h2 className="font-display text-lg font-semibold text-foreground mb-6">
            {viewMode === "weekly" ? "Weekly" : "Monthly"} Breakdown
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-border">
                  <th className="font-body text-xs text-muted-foreground uppercase tracking-wider text-left py-2">Period</th>
                  <th className="font-body text-xs text-muted-foreground uppercase tracking-wider text-right py-2">Cash</th>
                  <th className="font-body text-xs text-muted-foreground uppercase tracking-wider text-right py-2">Card</th>
                  <th className="font-body text-xs text-muted-foreground uppercase tracking-wider text-right py-2">Unpaid</th>
                  <th className="font-body text-xs text-muted-foreground uppercase tracking-wider text-right py-2">Total</th>
                </tr>
              </thead>
              <tbody>
                {chartData.map((row, i) => (
                  <tr key={i} className="border-b border-border/50">
                    <td className="font-body text-sm text-foreground py-2.5">{row.label}</td>
                    <td className="font-body text-sm text-green-500 text-right py-2.5">£{row.cash.toFixed(0)}</td>
                    <td className="font-body text-sm text-blue-500 text-right py-2.5">£{row.card.toFixed(0)}</td>
                    <td className="font-body text-sm text-orange-400 text-right py-2.5">£{row.unpaid.toFixed(0)}</td>
                    <td className="font-display text-sm font-bold text-primary text-right py-2.5">
                      £{(row.cash + row.card).toFixed(0)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Revenue;
