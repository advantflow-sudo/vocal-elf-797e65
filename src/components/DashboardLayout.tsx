import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useNavigate, Outlet, NavLink, useLocation } from "react-router-dom";
import { LayoutDashboard, Calendar, CalendarDays, Users, Award, Crown, Settings, LogOut, ArrowLeft, TrendingUp, BookOpen, History, Shield, Briefcase, MessageSquare } from "lucide-react";
import NewBookingAlert, { BookingAlertBanner, useBookingAlerts } from "@/components/NewBookingAlert";
import NotificationBell from "@/components/NotificationBell";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { setFaviconBadge } from "@/lib/faviconBadge";
import { usePendingLoop } from "@/hooks/usePendingLoop";
import { logAuthDiag } from "@/lib/authDiag";

const navItems = [
  { label: "Overview", to: "/dashboard", icon: LayoutDashboard, showPendingBadge: true },
  { label: "Calendar", to: "/dashboard/calendar", icon: CalendarDays },
  { label: "Appointments", to: "/dashboard/appointments", icon: Calendar, showPendingBadge: true },
  { label: "Clients", to: "/dashboard/clients", icon: Users },
  { label: "Revenue", to: "/dashboard/revenue", icon: TrendingUp },
  { label: "Subscriptions", to: "/dashboard/subscriptions", icon: Crown },
  { label: "Loyalty", to: "/dashboard/loyalty", icon: Award },
  
  { label: "Recruiting", to: "/dashboard/recruiting", icon: Briefcase },
  { label: "Messages", to: "/dashboard/messages", icon: MessageSquare },
  { label: "Audit Log", to: "/dashboard/audit", icon: History },
  { label: "Admins", to: "/dashboard/admins", icon: Shield },
  { label: "Settings", to: "/dashboard/settings", icon: Settings },
  { label: "Help", to: "/dashboard/help", icon: BookOpen },
];

/** Inner layout — has access to BookingAlert context (sidebar badge + tab title badge) */
const DashboardInner = () => {
  const { signOut } = useAuth();
  const { pendingBookings } = useBookingAlerts();
  const pendingCount = pendingBookings.length;

  // Update browser tab title with pending count
  useEffect(() => {
    const baseTitle = "Barber Smart Dashboard";
    document.title = pendingCount > 0 ? `(${pendingCount}) ${baseTitle} — Action Required` : baseTitle;
    return () => { document.title = baseTitle; };
  }, [pendingCount]);

  // Update favicon with pending badge
  useEffect(() => {
    setFaviconBadge(pendingCount);
    return () => { setFaviconBadge(0); };
  }, [pendingCount]);

  // Desktop-only: replay alert tone every 30s while pending bookings exist
  usePendingLoop(pendingCount);

  const renderBadge = () =>
    pendingCount > 0 ? (
      <span className="ml-auto inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full bg-destructive text-destructive-foreground font-body text-[10px] font-bold animate-pulse">
        {pendingCount}
      </span>
    ) : null;

  return (
    <div className="min-h-screen bg-background flex">
      {/* Sidebar */}
      <aside className="w-64 bg-card border-r border-border flex flex-col shrink-0 hidden md:flex">
        <div className="p-6 border-b border-border">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-gradient-gold rounded-lg flex items-center justify-center">
              <span className="font-display text-sm font-bold text-primary-foreground">BS</span>
            </div>
            <div>
              <p className="font-display text-sm font-semibold text-foreground">Barber Smart</p>
              <p className="font-body text-xs text-muted-foreground">Dashboard</p>
            </div>
          </div>
        </div>

        <nav className="flex-1 p-4 space-y-1">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === "/dashboard"}
              className={({ isActive }) =>
                `flex items-center gap-3 px-4 py-3 font-body text-sm transition-colors ${
                  isActive
                    ? "bg-primary/10 text-primary font-semibold border-l-2 border-primary"
                    : "text-muted-foreground hover:text-foreground hover:bg-muted/50"
                }`
              }
            >
              <item.icon className="w-4 h-4" />
              <span>{item.label}</span>
              {item.showPendingBadge && renderBadge()}
            </NavLink>
          ))}
        </nav>

        <div className="p-4 border-t border-border space-y-2">
          <a
            href="/"
            className="flex items-center gap-3 px-4 py-2 font-body text-sm text-muted-foreground hover:text-foreground transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Site
          </a>
          <button
            onClick={() => signOut()}
            className="flex items-center gap-3 px-4 py-2 font-body text-sm text-muted-foreground hover:text-destructive transition-colors w-full"
          >
            <LogOut className="w-4 h-4" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Mobile nav */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 bg-card border-t border-border z-50 flex">
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.to === "/dashboard"}
            className={({ isActive }) =>
              `flex-1 flex flex-col items-center gap-1 py-3 font-body text-xs transition-colors relative ${
                isActive ? "text-primary" : "text-muted-foreground"
              }`
            }
          >
            <div className="relative">
              <item.icon className="w-5 h-5" />
              {item.showPendingBadge && pendingCount > 0 && (
                <span className="absolute -top-1.5 -right-2 inline-flex items-center justify-center min-w-[16px] h-4 px-1 rounded-full bg-destructive text-destructive-foreground font-body text-[9px] font-bold animate-pulse">
                  {pendingCount}
                </span>
              )}
            </div>
            {item.label}
          </NavLink>
        ))}
      </div>

      {/* Main content */}
      <main className="flex-1 overflow-auto pb-20 md:pb-0">
        <div className="flex items-center justify-end px-6 py-3 border-b border-border bg-card/50">
          <NotificationBell />
        </div>
        <BookingAlertBanner />
        <Outlet />
      </main>

      <Sonner />
    </div>
  );
};

const DashboardLayout = () => {
  const { user, loading, signOut } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [isAdmin, setIsAdmin] = useState<boolean | null>(null);

  useEffect(() => {
    if (loading) return;
    if (!user) {
      logAuthDiag("no_session_redirect", { path: location.pathname });
      navigate("/login");
      return;
    }
    let cancelled = false;

    const checkRoleOnce = async (attempt: number) => {
      const { data, error } = await supabase
        .from("user_roles")
        .select("role")
        .eq("user_id", user.id)
        .eq("role", "admin")
        .maybeSingle();
      await logAuthDiag("role_check", {
        attempt,
        user_id: user.id,
        email: user.email,
        found: !!data,
        error: error?.message ?? null,
      });
      return { ok: !error && !!data, error };
    };

    const checkRoleFallbackRpc = async () => {
      const { data, error } = await supabase.rpc("has_role", {
        _user_id: user.id,
        _role: "admin",
      });
      await logAuthDiag("role_check_rpc_fallback", {
        user_id: user.id,
        result: data,
        error: error?.message ?? null,
      });
      return { ok: !error && data === true };
    };

    (async () => {
      let result = await checkRoleOnce(1);
      for (let i = 2; i <= 3 && !result.ok && !cancelled; i++) {
        await new Promise((r) => setTimeout(r, 350));
        result = await checkRoleOnce(i);
      }
      if (!result.ok && !cancelled) {
        const rpc = await checkRoleFallbackRpc();
        if (rpc.ok) result = { ok: true, error: null as any };
      }
      if (cancelled) return;
      setIsAdmin(result.ok);
      if (!result.ok) {
        await logAuthDiag("signout_triggered", {
          reason: "no_admin_role_after_retries_and_rpc",
          user_id: user.id,
          email: user.email,
        });
        await signOut();
        navigate("/login");
      } else {
        await logAuthDiag("admin_granted", { user_id: user.id });
      }
    })();
    return () => { cancelled = true; };
  }, [user, loading, navigate, location.pathname, signOut]);

  if (loading || isAdmin === null) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <p className="font-body text-muted-foreground">Loading...</p>
      </div>
    );
  }

  if (!user || !isAdmin) return null;

  return (
    <NewBookingAlert>
      <DashboardInner />
    </NewBookingAlert>
  );
};

export default DashboardLayout;
