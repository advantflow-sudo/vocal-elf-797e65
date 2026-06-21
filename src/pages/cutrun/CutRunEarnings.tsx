import { Link } from "react-router-dom";
import { ArrowLeft, PoundSterling, Calendar, Star, TrendingUp } from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const WEEK = [85, 120, 45, 95, 140, 110, 60]; // placeholder GBP

const RECENT = [
  { client: "J. Smith", service: "Skin Fade", date: "Sun 7 Jun", amount: 35 },
  { client: "A. Patel", service: "Full Cut", date: "Sat 6 Jun", amount: 45 },
  { client: "M. Brown", service: "Beard Trim", date: "Sat 6 Jun", amount: 25 },
  { client: "K. O'Neill", service: "Fade + Line-up", date: "Fri 5 Jun", amount: 40 },
  { client: "T. Hughes", service: "Kids Cut", date: "Thu 4 Jun", amount: 25 },
];

const StatCard = ({ icon: Icon, label, value }: { icon: any; label: string; value: string }) => (
  <div className="bg-card border border-border rounded-2xl p-5">
    <div className="flex items-center justify-between">
      <span className="text-xs uppercase tracking-wider text-muted-foreground">{label}</span>
      <Icon className="w-4 h-4 text-primary" />
    </div>
    <div className="font-display text-3xl mt-3">{value}</div>
  </div>
);

const CutRunEarnings = () => {
  const total = WEEK.reduce((a, b) => a + b, 0);
  const max = Math.max(...WEEK);

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Navbar />
      <main className="flex-1 pt-[calc(var(--nav-h)+1rem)] pb-24">
        <div className="container mx-auto px-4 sm:px-6 max-w-4xl">
          <Link to="/cutrun" className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-primary mb-6">
            <ArrowLeft className="w-4 h-4" /> Back to CutRun
          </Link>

          <h1 className="font-display text-3xl sm:text-4xl">Driver Earnings</h1>
          <p className="text-muted-foreground mt-2">Your performance at a glance.</p>

          {/* Stats */}
          <div className="grid sm:grid-cols-3 gap-4 mt-6">
            <StatCard icon={PoundSterling} label="Total this month" value={`£${total * 4}`} />
            <StatCard icon={Calendar} label="Bookings completed" value="42" />
            <StatCard icon={Star} label="Average rating" value="4.9" />
          </div>

          {/* Weekly chart */}
          <div className="bg-card border border-border rounded-2xl p-6 mt-5">
            <div className="flex items-center justify-between mb-5">
              <h2 className="font-display text-xl flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-primary" /> This week
              </h2>
              <span className="text-sm text-primary font-medium">£{total}</span>
            </div>
            <div className="flex items-end justify-between gap-2 h-40">
              {WEEK.map((v, i) => (
                <div key={i} className="flex-1 flex flex-col items-center gap-2">
                  <div
                    className="w-full bg-gradient-to-t from-primary to-[hsl(var(--gold-light))] rounded-t-md transition-all hover:opacity-80"
                    style={{ height: `${(v / max) * 100}%` }}
                    title={`£${v}`}
                  />
                  <span className="text-[10px] text-muted-foreground uppercase tracking-wider">{DAYS[i]}</span>
                  <span className="text-[10px] text-foreground/70">£{v}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Recent bookings */}
          <div className="bg-card border border-border rounded-2xl p-6 mt-5">
            <h2 className="font-display text-xl mb-4">Recent bookings</h2>
            <div className="divide-y divide-border">
              {RECENT.map((b, i) => (
                <div key={i} className="flex items-center justify-between py-3">
                  <div>
                    <div className="font-medium text-sm">{b.client}</div>
                    <div className="text-xs text-muted-foreground">{b.service} · {b.date}</div>
                  </div>
                  <div className="text-primary font-display text-lg">£{b.amount}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default CutRunEarnings;
