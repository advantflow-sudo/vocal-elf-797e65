import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  BookOpen, Download, Search, ChevronRight, Bell, Calendar, CalendarDays,
  Users, TrendingUp, Crown, Award, Settings as SettingsIcon, Shield,
  Sparkles, AlertCircle, CheckCircle2, Clock, FileText,
} from "lucide-react";

const PDF_PATH = "/BarberSmart-Dashboard-Manual.pdf";

type Section = {
  id: string;
  num: string;
  title: string;
  icon: React.ComponentType<{ className?: string }>;
  summary: string;
  keywords: string;
  body: React.ReactNode;
};

const Step = ({ n, children }: { n: number; children: React.ReactNode }) => (
  <div className="flex gap-4 py-3 border-b border-border/50 last:border-0">
    <div className="font-display text-2xl font-bold text-primary leading-none w-8 shrink-0">
      {String(n).padStart(2, "0")}
    </div>
    <div className="font-body text-sm text-foreground leading-relaxed">{children}</div>
  </div>
);

const Bullet = ({ children }: { children: React.ReactNode }) => (
  <li className="flex gap-2 font-body text-sm text-foreground leading-relaxed">
    <span className="text-primary mt-1.5 shrink-0">•</span>
    <span>{children}</span>
  </li>
);

const Callout = ({
  title, children, tone = "primary",
}: {
  title: string;
  children: React.ReactNode;
  tone?: "primary" | "destructive" | "success";
}) => {
  const toneCls =
    tone === "destructive"
      ? "border-destructive/40 bg-destructive/5"
      : tone === "success"
      ? "border-green-600/40 bg-green-600/5"
      : "border-primary/40 bg-primary/5";
  const titleCls =
    tone === "destructive" ? "text-destructive" : tone === "success" ? "text-green-700 dark:text-green-400" : "text-primary";
  return (
    <div className={`border-l-2 ${toneCls} px-4 py-3 my-3`}>
      <p className={`font-display text-sm font-bold ${titleCls} mb-1`}>{title}</p>
      <div className="font-body text-sm text-foreground/90 leading-relaxed">{children}</div>
    </div>
  );
};

const KV = ({ rows }: { rows: [string, React.ReactNode][] }) => (
  <div className="border border-border my-3">
    {rows.map(([k, v], i) => (
      <div key={i} className="grid grid-cols-[140px_1fr] gap-3 border-b border-border/60 last:border-0">
        <div className="bg-muted/30 px-3 py-2 font-body text-xs font-bold text-foreground">{k}</div>
        <div className="px-3 py-2 font-body text-sm text-foreground/90">{v}</div>
      </div>
    ))}
  </div>
);

const SECTIONS: Section[] = [
  {
    id: "welcome", num: "01", title: "Welcome & Getting Started", icon: Sparkles,
    summary: "What this manual covers and what you need to begin.",
    keywords: "welcome start install pwa browser permission",
    body: (
      <>
        <p className="font-body text-sm text-foreground leading-relaxed mb-3">
          This guide walks through every feature you need to run the chair day-to-day —
          taking bookings, managing clients, handling subscriptions, tracking revenue,
          and using the alert system so you never miss a request.
        </p>
        <h4 className="font-display text-base font-bold text-foreground mt-4 mb-2">What you'll need</h4>
        <ul className="space-y-1.5">
          <Bullet>An authorised owner email.</Bullet>
          <Bullet>A modern browser — Chrome, Safari, Edge or Firefox on desktop or mobile.</Bullet>
          <Bullet>The dashboard installed as a PWA on your phone for the best alert experience.</Bullet>
          <Bullet>Notification permissions granted in your browser when prompted.</Bullet>
        </ul>
        <Callout title="Tip — Install as an app">
          On your phone, open the public site, tap <em>Get App</em> in the menu, and add to home screen for push notifications and a fullscreen view.
        </Callout>
      </>
    ),
  },
  {
    id: "signin", num: "02", title: "Signing In & Access Control", icon: Shield,
    summary: "Authorised emails and how to sign in safely.",
    keywords: "login signin access security owner email",
    body: (
      <>
        <p className="font-body text-sm text-foreground mb-3">
          The dashboard is locked to authorised owner accounts only. Other emails are signed out automatically.
        </p>
        <KV rows={[
          ["Owner", <code>martynbarbers0@gmail.com</code>],
          ["Operator", <code>advantflow@gmail.com</code>],
        ]} />
        <h4 className="font-display text-base font-bold text-foreground mt-4 mb-1">How to sign in</h4>
        <Step n={1}>Go to <Link to="/login" className="text-primary underline">/login</Link>.</Step>
        <Step n={2}>Choose <strong>Continue with Google</strong> (recommended) or use email and password.</Step>
        <Step n={3}>Allow notifications when prompted — this enables real-time alerts.</Step>
        <Step n={4}>You'll land on the Overview page. All features are one click away in the sidebar.</Step>
        <Callout title="Security" tone="destructive">
          Never share credentials. To add or remove operator accounts, contact your developer.
        </Callout>
      </>
    ),
  },
  {
    id: "tour", num: "03", title: "Dashboard Tour", icon: BookOpen,
    summary: "Sidebar pages, top bar, badges and where to find things.",
    keywords: "tour overview sidebar navigation badge",
    body: (
      <>
        <p className="font-body text-sm text-foreground mb-3">
          A red pulsing badge appears next to <strong>Overview</strong> and <strong>Appointments</strong>
          whenever there are unconfirmed booking requests.
        </p>
        <KV rows={[
          ["Overview", "Today's bookings + global pending requests panel."],
          ["Calendar", "Monthly view. Tap any day to drill in."],
          ["Appointments", "Full list with filter, edit and lifecycle controls."],
          ["Clients", "Searchable database with blocking, notes, visit history."],
          ["Revenue", "Daily / weekly / monthly with breakdowns."],
          ["Subscriptions", "Active monthly trim plans, usage and renewals."],
          ["Loyalty", "Reward catalogue, redemptions, points balances."],
          ["Settings", "Tones, OS notifications, reminder loop, templates."],
        ]} />
      </>
    ),
  },
  {
    id: "pending", num: "04", title: "Pending Bookings & Real-Time Alerts", icon: Bell,
    summary: "How new requests arrive and how to confirm or reject them.",
    keywords: "pending booking alert notification snooze sound",
    body: (
      <>
        <p className="font-body text-sm text-foreground mb-3">
          When a customer books online, the request lands as <strong>pending</strong> — not yet on the calendar.
        </p>
        <h4 className="font-display text-base font-bold text-foreground mt-4 mb-2">When a booking arrives</h4>
        <ul className="space-y-1.5">
          <Bullet>Aggressive alert tone plays through your speakers.</Bullet>
          <Bullet>Red border flashes around the entire dashboard.</Bullet>
          <Bullet>Phone vibrates if supported.</Bullet>
          <Bullet>OS-level notification appears even if the tab is in the background.</Bullet>
          <Bullet>Push notification sent to subscribed devices.</Bullet>
          <Bullet>Browser tab title and favicon update with the new count.</Bullet>
          <Bullet>Pending banner appears at the top of every dashboard page.</Bullet>
        </ul>
        <h4 className="font-display text-base font-bold text-foreground mt-4 mb-1">Acting on a pending booking</h4>
        <Step n={1}>Read the banner — client name, service, date, time, price.</Step>
        <Step n={2}>Tap <strong>Confirm</strong> to accept. Customer is notified and the appointment moves to Scheduled.</Step>
        <Step n={3}>Tap <strong>Reject</strong> if you can't take it. The customer is notified the time wasn't available.</Step>
        <Step n={4}>Tap <strong>×</strong> to dismiss without changing status — the request stays pending.</Step>
        <Callout title="Snooze the reminder loop" tone="success">
          The alert tone replays every 15s / 30s / 60s / 2min (Settings) — desktop only, and only when the tab is in the background.
          Use <strong>Snooze 5 min</strong> on the banner to silence temporarily.
        </Callout>
      </>
    ),
  },
  {
    id: "appointments", num: "05", title: "Appointments — Daily Workflow", icon: Calendar,
    summary: "Statuses, edit/complete/cancel, walk-ins.",
    keywords: "appointments statuses complete cancel no-show payment",
    body: (
      <>
        <p className="font-body text-sm text-foreground mb-3">
          Default view shows today. The global <strong>Pending Requests</strong> panel always shows pending bookings regardless of date filter.
        </p>
        <KV rows={[
          ["Pending", "Customer-submitted, awaiting confirmation."],
          ["Scheduled", "Confirmed and on the calendar."],
          ["Completed", "Service delivered. Counts toward revenue."],
          ["Cancelled", "Cancelled by client or rejected by you."],
          ["No-show", "Client didn't turn up. Tracked separately."],
        ]} />
        <h4 className="font-display text-base font-bold text-foreground mt-4 mb-2">Per-appointment actions</h4>
        <ul className="space-y-1.5">
          <Bullet><strong>Edit</strong> — service, date, time, price, notes.</Bullet>
          <Bullet><strong>Mark complete</strong> — locks revenue and increments visit count.</Bullet>
          <Bullet><strong>Set payment</strong> — paid/unpaid + method (cash, card, subscription).</Bullet>
          <Bullet><strong>Cancel</strong> — frees slot and notifies client.</Bullet>
          <Bullet><strong>Delete</strong> — removes record. Use sparingly; prefer cancel.</Bullet>
        </ul>
      </>
    ),
  },
  {
    id: "calendar", num: "06", title: "Calendar View", icon: CalendarDays,
    summary: "Monthly overview, daily drill-down, navigation.",
    keywords: "calendar month day appointments",
    body: (
      <>
        <Step n={1}>Tap any day to open the side panel listing every appointment.</Step>
        <Step n={2}>Tap an appointment for full details and actions.</Step>
        <Step n={3}>Use month arrows to move forward/back.</Step>
        <Step n={4}>Use <strong>Today</strong> to jump back instantly.</Step>
      </>
    ),
  },
  {
    id: "clients", num: "07", title: "Clients & Blocking", icon: Users,
    summary: "Search, notes, visit history, and how to block or unblock.",
    keywords: "clients block unblock notes loyalty visit",
    body: (
      <>
        <p className="font-body text-sm text-foreground mb-3">
          Searchable database. Each card shows name, phone, visit count, loyalty points, last visit, notes.
        </p>
        <h4 className="font-display text-base font-bold text-foreground mt-3 mb-2">Tabs</h4>
        <ul className="space-y-1.5">
          <Bullet><strong>All</strong> — every client.</Bullet>
          <Bullet><strong>Active</strong> — non-blocked. Default for daily use.</Bullet>
          <Bullet><strong>Blocked</strong> — quick access with reasons.</Bullet>
        </ul>
        <h4 className="font-display text-base font-bold text-foreground mt-4 mb-1">Blocking a client</h4>
        <Step n={1}>Open the client card and tap <strong>Block</strong>.</Step>
        <Step n={2}>Enter a reason (e.g. <em>repeat no-show</em>). For your records.</Step>
        <Step n={3}>Confirm. They're moved to Blocked and rejected from new bookings.</Step>
        <Step n={4}>To unblock, open from Blocked tab and tap <strong>Unblock</strong>.</Step>
        <Callout title="What blocked clients see" tone="destructive">
          The booking form rejects them with a generic message. They aren't told the reason.
        </Callout>
      </>
    ),
  },
  {
    id: "loyalty", num: "08", title: "Loyalty Program", icon: Award,
    summary: "Rewards catalogue, points and redemptions.",
    keywords: "loyalty points rewards redeem",
    body: (
      <>
        <Step n={1}>Open <strong>Loyalty</strong> from the sidebar.</Step>
        <Step n={2}>Tap <strong>+ Add reward</strong> — name, points cost, optional discount.</Step>
        <Step n={3}>Toggle <strong>Active</strong> off to retire without deleting.</Step>
        <Step n={4}>Use the redemption log to see who cashed in what.</Step>
        <p className="font-body text-sm text-foreground mt-3">
          Points are added automatically when an appointment is marked <strong>Completed</strong>.
        </p>
      </>
    ),
  },
  {
    id: "subscriptions", num: "09", title: "Subscriptions", icon: Crown,
    summary: "Three monthly tiers, usage and renewals.",
    keywords: "subscriptions plans tier monthly trims",
    body: (
      <>
        <KV rows={[
          ["Basic", "£35 / month — 1 trim included."],
          ["Standard", "£60 / month — 2 trims included."],
          ["Premium", "£100 / month — 4 trims included."],
        ]} />
        <Callout title="Linking an appointment to a subscription">
          When booking on a subscriber's behalf, tick <em>This is a subscription trim</em>. Price is set to £0; counts toward monthly quota when completed.
        </Callout>
      </>
    ),
  },
  {
    id: "revenue", num: "10", title: "Revenue & Reporting", icon: TrendingUp,
    summary: "What counts, weekly review workflow.",
    keywords: "revenue money totals weekly monthly report",
    body: (
      <>
        <ul className="space-y-1.5">
          <Bullet>Only <strong>Completed</strong> appointments count.</Bullet>
          <Bullet>Subscription trims show £0 (monthly fee tracked separately).</Bullet>
          <Bullet>Cancelled and no-show appointments do not count.</Bullet>
          <Bullet>Switch between day, week, month, year views.</Bullet>
        </ul>
        <h4 className="font-display text-base font-bold text-foreground mt-4 mb-1">Weekly review</h4>
        <Step n={1}>Sunday evening, open Revenue → <strong>This week</strong>.</Step>
        <Step n={2}>Cross-check total against cash + card receipts.</Step>
        <Step n={3}>Fix gaps — usually a Scheduled appointment that should be Completed.</Step>
        <Step n={4}>Compare to previous week. Use the service breakdown to spot trends.</Step>
      </>
    ),
  },
  {
    id: "settings", num: "11", title: "Settings — Tones, Notifications, Templates", icon: SettingsIcon,
    summary: "OS notifications toggle, alert tone, reminder interval, quick replies.",
    keywords: "settings notification tone reminder template snooze",
    body: (
      <>
        <h4 className="font-display text-base font-bold text-foreground mb-2">OS browser notifications</h4>
        <ul className="space-y-1.5">
          <Bullet>Toggle on for system-level popups, even when the tab is in the background.</Bullet>
          <Bullet>If your browser blocked permission, fix it in browser site settings first.</Bullet>
        </ul>
        <h4 className="font-display text-base font-bold text-foreground mt-4 mb-2">Booking alert tone</h4>
        <ul className="space-y-1.5">
          <Bullet><strong>Urgent Alarm</strong> — recommended.</Bullet>
          <Bullet><strong>Rising Chime</strong> — bright ascending notes.</Bullet>
          <Bullet><strong>Shop Bell</strong> — classic ding-dong.</Bullet>
          <Bullet><strong>Alert Siren</strong> — pulsing high-pitched siren.</Bullet>
        </ul>
        <h4 className="font-display text-base font-bold text-foreground mt-4 mb-2">Pending reminder loop</h4>
        <ul className="space-y-1.5">
          <Bullet>Choose interval: 15s, 30s, 60s, 2min.</Bullet>
          <Bullet>Desktop only. Pauses when the dashboard tab is focused.</Bullet>
          <Bullet>Use <strong>Snooze 5 min</strong> on the banner to silence temporarily.</Bullet>
        </ul>
      </>
    ),
  },
  {
    id: "day", num: "12", title: "A Day in the Life — Step-by-Step", icon: Clock,
    summary: "Open, between clients, end of day, weekly review.",
    keywords: "workflow checklist daily routine morning evening weekly",
    body: (
      <>
        <h4 className="font-display text-base font-bold text-foreground mb-1">Morning open (8:45–9:00)</h4>
        <Step n={1}>Sign in from your phone or tablet at the chair.</Step>
        <Step n={2}>Allow notifications (one-time per device).</Step>
        <Step n={3}>Open Overview — confirm today's count and clear leftover pending requests.</Step>
        <Step n={4}>Glance at Calendar for the rest of the week.</Step>

        <h4 className="font-display text-base font-bold text-foreground mt-6 mb-1">Between clients</h4>
        <Step n={1}>When the alert fires, confirm or reject within minutes.</Step>
        <Step n={2}>Mark each finished appointment <strong>Completed</strong> and set payment method while paying.</Step>
        <Step n={3}>If a no-show happens, set <strong>No-show</strong> — don't delete it.</Step>
        <Step n={4}>Add walk-ins manually so they count toward revenue and visit history.</Step>

        <h4 className="font-display text-base font-bold text-foreground mt-6 mb-1">End of day (17:00–17:15)</h4>
        <Step n={1}>Check no rows are still <strong>Scheduled</strong> for today.</Step>
        <Step n={2}>Open Revenue and check the day total.</Step>
        <Step n={3}>Confirm any pending requests for tomorrow.</Step>
        <Step n={4}>Check Subscriptions for anyone close to monthly quota.</Step>

        <h4 className="font-display text-base font-bold text-foreground mt-6 mb-1">Weekly (Sunday evening)</h4>
        <Step n={1}>Revenue → This week. Note total + anomalies.</Step>
        <Step n={2}>Review Clients for lapsed regulars (6+ weeks).</Step>
        <Step n={3}>Review Blocked tab. Anyone to unblock?</Step>
        <Step n={4}>Loyalty log — celebrate top redeemers with a quick message.</Step>
      </>
    ),
  },
  {
    id: "faq", num: "13", title: "Troubleshooting & FAQ", icon: AlertCircle,
    summary: "Common issues and their fixes.",
    keywords: "faq help troubleshoot fix problem error",
    body: (
      <div className="space-y-4">
        {[
          ["I'm not getting alert sounds.", "Click anywhere on the dashboard once after opening — browsers require a user gesture before allowing audio. Check device isn't on silent and the tone is set in Settings."],
          ["OS notification popups don't appear.", "Settings → OS Browser Notifications. If permission is denied, fix it via the lock icon next to the URL bar, then re-enable here."],
          ["A booking didn't appear.", "Open Appointments — pending bookings always show in the global Pending Requests panel regardless of date filter. Refresh if needed."],
          ["The reminder loop is annoying me.", "Settings → Pending Booking Reminder. Or use Snooze 5 min on the banner. Plays only on desktop, only when the tab is in the background."],
          ["I rejected a booking by mistake.", "Open Appointments, find it (filter by date), edit, set status back to Scheduled. Then message the client."],
          ["Revenue total looks too low.", "Usually appointments still in Scheduled instead of Completed. Filter by yesterday and complete them."],
          ["A client is being abusive.", "Clients → search → Block with a reason. They'll be silently rejected from online bookings."],
        ].map(([q, a]) => (
          <div key={q}>
            <p className="font-body text-sm font-bold text-foreground">Q. {q}</p>
            <p className="font-body text-sm text-muted-foreground mt-1"><strong className="text-foreground">A.</strong> {a}</p>
          </div>
        ))}
      </div>
    ),
  },
  {
    id: "best", num: "14", title: "Best Practices & House Rules", icon: CheckCircle2,
    summary: "Habits, client relationships and house rules.",
    keywords: "best practices rules policy hours pricing",
    body: (
      <>
        <h4 className="font-display text-base font-bold text-foreground mb-2">Operational hygiene</h4>
        <ul className="space-y-1.5">
          <Bullet>Confirm or reject pending bookings within 30 minutes.</Bullet>
          <Bullet>Mark Completed the moment the client pays — never end of day.</Bullet>
          <Bullet>Use the notes field for anything a stand-in barber would want to know.</Bullet>
          <Bullet>Never delete an appointment unless duplicate. Cancelled / no-show data is valuable.</Bullet>
          <Bullet>Treat the dashboard as your single source of truth.</Bullet>
        </ul>
        <h4 className="font-display text-base font-bold text-foreground mt-4 mb-2">Client relationships</h4>
        <ul className="space-y-1.5">
          <Bullet>Block sparingly. A clear reason protects you in any dispute.</Bullet>
          <Bullet>Reach out to lapsed regulars (6+ weeks) personally.</Bullet>
          <Bullet>Reward loyal customers visibly — a free trim beats a discount.</Bullet>
          <Bullet>Subscribers come first when the diary tightens.</Bullet>
        </ul>
        <h4 className="font-display text-base font-bold text-foreground mt-4 mb-2">House rules</h4>
        <KV rows={[
          ["Operating hours", "Monday–Saturday, 09:00–17:00. Closed Sundays."],
          ["Slot length", "30 minutes."],
          ["Cancellation", "24 hours notice required."],
          ["Late policy", "10-minute grace, then forfeit."],
          ["Pricing", "Full Trim £50 · Shape Up £25 · Kids Cut £25 (under 13) / £30 (13+) · Celebrity Package £200"],
          ["Contact", "In-app messaging · bsmarter931@gmail.com"],
        ]} />
      </>
    ),
  },
];

const FAQ_QA: [string, string][] = [
  ["I'm not getting alert sounds.", "Click anywhere on the dashboard once after opening — browsers require a user gesture before allowing audio. Check device isn't on silent and the tone is set in Settings."],
  ["OS notification popups don't appear.", "Settings → OS Browser Notifications. If permission is denied, fix it via the lock icon next to the URL bar, then re-enable here."],
  ["A booking didn't appear.", "Open Appointments — pending bookings always show in the global Pending Requests panel regardless of date filter. Refresh if needed."],
  ["The reminder loop is annoying me.", "Settings → Pending Booking Reminder. Or use Snooze 5 min on the banner. Plays only on desktop, only when the tab is in the background."],
  ["I rejected a booking by mistake.", "Open Appointments, find it (filter by date), edit, set status back to Scheduled. Then message the client."],
  ["Revenue total looks too low.", "Usually appointments still in Scheduled instead of Completed. Filter by yesterday and complete them."],
  ["A client is being abusive.", "Clients → search → Block with a reason. They'll be silently rejected from online bookings."],
];

const Help = () => {
  const [query, setQuery] = useState("");
  const [active, setActive] = useState<string>(SECTIONS[0].id);

  useEffect(() => {
    const ld = document.createElement("script");
    ld.type = "application/ld+json";
    ld.textContent = JSON.stringify({
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: FAQ_QA.map(([q, a]) => ({
        "@type": "Question",
        name: q,
        acceptedAnswer: { "@type": "Answer", text: a },
      })),
    });
    document.head.appendChild(ld);
    return () => { ld.remove(); };
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return SECTIONS;
    return SECTIONS.filter(
      (s) =>
        s.title.toLowerCase().includes(q) ||
        s.summary.toLowerCase().includes(q) ||
        s.keywords.toLowerCase().includes(q)
    );
  }, [query]);

  const activeSection = SECTIONS.find((s) => s.id === active) || SECTIONS[0];

  return (
    <div className="p-6 md:p-8">
      {/* Header */}
      <div className="flex items-start justify-between flex-wrap gap-4 mb-6">
        <div>
          <p className="font-body text-xs font-bold tracking-widest uppercase text-primary mb-1">
            Operator Manual
          </p>
          <h1 className="font-display text-3xl font-bold text-foreground">Help & Documentation</h1>
          <p className="font-body text-sm text-muted-foreground mt-1">
            Everything you need to run the chair from this dashboard.
          </p>
        </div>
        <a
          href={PDF_PATH}
          download
          className="inline-flex items-center gap-2 bg-gradient-gold text-primary-foreground px-5 py-2.5 font-body text-xs font-bold tracking-widest uppercase hover:shadow-gold transition-all"
        >
          <Download className="w-4 h-4" /> Download PDF
        </a>
      </div>

      {/* Search */}
      <div className="relative mb-6 max-w-xl">
        <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search the manual…"
          className="w-full bg-input border border-border text-foreground pl-9 pr-3 py-2.5 font-body text-sm focus:outline-none focus:border-primary"
        />
      </div>

      <div className="grid lg:grid-cols-[280px_1fr] gap-6">
        {/* Section list */}
        <aside className="border border-border bg-card lg:max-h-[calc(100vh-220px)] lg:overflow-auto">
          {filtered.length === 0 ? (
            <p className="p-4 font-body text-sm text-muted-foreground">No sections match "{query}".</p>
          ) : (
            filtered.map((s) => {
              const isActive = s.id === active;
              const Icon = s.icon;
              return (
                <button
                  key={s.id}
                  onClick={() => setActive(s.id)}
                  className={`w-full text-left flex items-start gap-3 px-4 py-3 border-b border-border/60 last:border-0 transition-colors ${
                    isActive ? "bg-primary/10 border-l-2 border-l-primary" : "hover:bg-muted/40"
                  }`}
                >
                  <Icon className={`w-4 h-4 mt-0.5 shrink-0 ${isActive ? "text-primary" : "text-muted-foreground"}`} />
                  <div className="min-w-0 flex-1">
                    <p className={`font-body text-[10px] font-bold tracking-widest uppercase ${isActive ? "text-primary" : "text-muted-foreground"}`}>
                      {s.num}
                    </p>
                    <p className={`font-display text-sm font-semibold ${isActive ? "text-foreground" : "text-foreground/80"}`}>
                      {s.title}
                    </p>
                  </div>
                  <ChevronRight className={`w-4 h-4 mt-0.5 shrink-0 ${isActive ? "text-primary" : "text-muted-foreground/50"}`} />
                </button>
              );
            })
          )}
        </aside>

        {/* Active section */}
        <article className="border border-border bg-card p-6 md:p-8">
          <div className="flex items-baseline gap-4 pb-4 border-b border-border mb-6">
            <span className="font-display text-4xl font-bold text-primary leading-none">{activeSection.num}</span>
            <h2 className="font-display text-2xl font-bold text-foreground">{activeSection.title}</h2>
          </div>
          <div className="max-w-3xl">{activeSection.body}</div>

          <div className="mt-10 pt-6 border-t border-border flex items-center justify-between gap-4 flex-wrap">
            <div className="flex items-center gap-2 text-muted-foreground">
              <FileText className="w-4 h-4" />
              <p className="font-body text-xs">Prefer a printable version? Download the full PDF manual.</p>
            </div>
            <a
              href={PDF_PATH}
              download
              className="inline-flex items-center gap-2 border border-primary/40 text-primary px-4 py-2 font-body text-xs font-bold tracking-widest uppercase hover:bg-primary/5 transition-colors"
            >
              <Download className="w-3.5 h-3.5" /> Download PDF
            </a>
          </div>
        </article>
      </div>

      {/* Credit footer */}
      <div className="mt-10 pt-6 border-t border-border text-center">
        <p className="font-body text-xs text-muted-foreground tracking-wider uppercase">
          Created by <span className="text-primary font-semibold">Advant Flow AI</span>
        </p>
      </div>
    </div>
  );
};

export default Help;
