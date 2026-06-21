import { useEffect, useState, useMemo } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { Search, Mail, Phone, Globe, Briefcase, CheckCircle2, Trash2, Eye, Loader2, Sparkles, Download, X } from "lucide-react";

interface RecruitingApplication {
  id: string;
  role: string;
  name: string;
  email: string;
  phone: string;
  city: string | null;
  country: string | null;
  timezone: string | null;
  travel_availability: string | null;
  experience_years: number;
  specialties: string | null;
  portfolio: string | null;
  bio: string | null;
  status: string;
  reviewed: boolean;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

const STATUS_OPTIONS = ["new", "shortlisted", "interview", "hired", "rejected"];

const statusVariant = (s: string): "default" | "secondary" | "destructive" | "outline" => {
  switch (s) {
    case "new": return "default";
    case "shortlisted": return "secondary";
    case "interview": return "outline";
    case "hired": return "default";
    case "rejected": return "destructive";
    default: return "outline";
  }
};

const FILTERS_KEY = "recruiting_admin_filters_v1";

interface SavedFilters {
  query: string;
  statusFilter: string;
  roleFilter: string;
  travelFilter: string;
  countryFilter: string;
  cityFilter: string;
  timezoneFilter: string;
}

const DEFAULT_FILTERS: SavedFilters = {
  query: "", statusFilter: "all", roleFilter: "all", travelFilter: "all",
  countryFilter: "", cityFilter: "", timezoneFilter: "",
};

const loadFilters = (): SavedFilters => {
  try {
    const raw = localStorage.getItem(FILTERS_KEY);
    if (raw) return { ...DEFAULT_FILTERS, ...JSON.parse(raw) };
  } catch {}
  return DEFAULT_FILTERS;
};

const RecruitingAdmin = () => {
  const [apps, setApps] = useState<RecruitingApplication[]>([]);
  const [loading, setLoading] = useState(true);
  const initial = loadFilters();
  const [query, setQuery] = useState(initial.query);
  const [statusFilter, setStatusFilter] = useState<string>(initial.statusFilter);
  const [roleFilter, setRoleFilter] = useState<string>(initial.roleFilter);
  const [travelFilter, setTravelFilter] = useState<string>(initial.travelFilter);
  const [countryFilter, setCountryFilter] = useState<string>(initial.countryFilter);
  const [cityFilter, setCityFilter] = useState<string>(initial.cityFilter);
  const [timezoneFilter, setTimezoneFilter] = useState<string>(initial.timezoneFilter);
  const [selected, setSelected] = useState<RecruitingApplication | null>(null);
  const [savingNotes, setSavingNotes] = useState(false);

  // Persist filter selections
  useEffect(() => {
    const f: SavedFilters = { query, statusFilter, roleFilter, travelFilter, countryFilter, cityFilter, timezoneFilter };
    try { localStorage.setItem(FILTERS_KEY, JSON.stringify(f)); } catch {}
  }, [query, statusFilter, roleFilter, travelFilter, countryFilter, cityFilter, timezoneFilter]);

  const resetFilters = () => {
    setQuery(""); setStatusFilter("all"); setRoleFilter("all"); setTravelFilter("all");
    setCountryFilter(""); setCityFilter(""); setTimezoneFilter("");
  };

  const load = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from("recruiting_applications")
      .select("*")
      .order("created_at", { ascending: false });
    if (error) {
      toast.error(error.message);
    } else {
      setApps((data || []) as RecruitingApplication[]);
    }
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  // Realtime updates
  useEffect(() => {
    const channel = supabase
      .channel("recruiting_applications_admin")
      .on("postgres_changes", { event: "*", schema: "public", table: "recruiting_applications" }, () => {
        load();
      })
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const country = countryFilter.trim().toLowerCase();
    const city = cityFilter.trim().toLowerCase();
    const tz = timezoneFilter.trim().toLowerCase();
    return apps.filter((a) => {
      if (statusFilter !== "all" && a.status !== statusFilter) return false;
      if (roleFilter !== "all" && (a.role || "barber") !== roleFilter) return false;
      if (travelFilter !== "all" && (a.travel_availability || "") !== travelFilter) return false;
      if (country && !(a.country || "").toLowerCase().includes(country)) return false;
      if (city && !(a.city || "").toLowerCase().includes(city)) return false;
      if (tz && !(a.timezone || "").toLowerCase().includes(tz)) return false;
      if (!q) return true;
      return [a.name, a.email, a.phone, a.city, a.country, a.timezone, a.travel_availability, a.specialties, a.bio]
        .filter(Boolean)
        .some((v) => (v as string).toLowerCase().includes(q));
    });
  }, [apps, query, statusFilter, roleFilter, travelFilter, countryFilter, cityFilter, timezoneFilter]);

  const counts = useMemo(() => ({
    total: apps.length,
    new: apps.filter((a) => a.status === "new").length,
    shortlisted: apps.filter((a) => a.status === "shortlisted").length,
    hired: apps.filter((a) => a.status === "hired").length,
  }), [apps]);

  const updateApp = async (id: string, patch: Partial<RecruitingApplication>) => {
    const { error } = await supabase.from("recruiting_applications").update(patch).eq("id", id);
    if (error) { toast.error(error.message); return false; }
    setApps((arr) => arr.map((a) => (a.id === id ? { ...a, ...patch } as RecruitingApplication : a)));
    if (selected?.id === id) setSelected((s) => (s ? { ...s, ...patch } as RecruitingApplication : s));
    return true;
  };

  const remove = async (id: string) => {
    if (!confirm("Delete this application? This cannot be undone.")) return;
    const { error } = await supabase.from("recruiting_applications").delete().eq("id", id);
    if (error) { toast.error(error.message); return; }
    setApps((arr) => arr.filter((a) => a.id !== id));
    if (selected?.id === id) setSelected(null);
    toast.success("Application deleted");
  };

  const saveNotes = async () => {
    if (!selected) return;
    setSavingNotes(true);
    const ok = await updateApp(selected.id, { notes: selected.notes ?? "" });
    setSavingNotes(false);
    if (ok) toast.success("Notes saved");
  };

  const exportCsv = () => {
    if (filtered.length === 0) { toast.error("Nothing to export"); return; }
    const headers = [
      "Name","Role","Email","Phone","Country","City","Timezone","Travel Availability",
      "Experience (years)","Specialties","Portfolio","Bio","Status","Reviewed","Notes","Created At",
    ];
    const esc = (v: unknown) => {
      const s = v == null ? "" : String(v);
      return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
    };
    const rows = filtered.map((a) => [
      a.name, a.role || "barber", a.email, a.phone, a.country || "", a.city || "",
      a.timezone || "", a.travel_availability || "", a.experience_years,
      a.specialties || "", a.portfolio || "", a.bio || "", a.status,
      a.reviewed ? "yes" : "no", a.notes || "", new Date(a.created_at).toISOString(),
    ].map(esc).join(","));
    const csv = "\ufeff" + [headers.join(","), ...rows].join("\r\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `recruiting-candidates-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a); a.click(); a.remove();
    URL.revokeObjectURL(url);
    toast.success(`Exported ${filtered.length} candidate${filtered.length === 1 ? "" : "s"}`);
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-6 max-w-7xl mx-auto">
      <header className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 text-primary mb-2">
            <Sparkles className="w-5 h-5" />
            <span className="text-xs uppercase tracking-[0.2em]">Recruiting</span>
          </div>
          <h1 className="font-display text-3xl sm:text-4xl">Barber applications</h1>
          <p className="text-muted-foreground text-sm mt-1">
            Review submissions from the Recruiting page and manage their status.
          </p>
        </div>
        <Button onClick={exportCsv} variant="outline" size="sm" className="self-start sm:self-auto">
          <Download className="w-4 h-4 mr-2" /> Export CSV ({filtered.length})
        </Button>
      </header>

      {/* Stat cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: "Total", value: counts.total },
          { label: "New", value: counts.new },
          { label: "Shortlisted", value: counts.shortlisted },
          { label: "Hired", value: counts.hired },
        ].map((s) => (
          <Card key={s.label}>
            <CardContent className="p-4">
              <p className="text-xs text-muted-foreground uppercase tracking-wider">{s.label}</p>
              <p className="font-display text-2xl text-primary mt-1">{s.value}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="Search name, email, phone, city…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="pl-9"
            aria-label="Search applications"
          />
        </div>
        <div className="flex flex-wrap gap-2">
          {["all", ...STATUS_OPTIONS].map((s) => (
            <Button
              key={s}
              type="button"
              variant={statusFilter === s ? "default" : "outline"}
              size="sm"
              onClick={() => setStatusFilter(s)}
              className="capitalize"
            >
              {s}
            </Button>
          ))}
        </div>
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="flex flex-wrap gap-2 items-center">
          <span className="text-xs uppercase tracking-wider text-muted-foreground mr-1">Role</span>
          {["all", "barber", "driver"].map((r) => (
            <Button key={r} type="button" size="sm" variant={roleFilter === r ? "default" : "outline"}
              onClick={() => setRoleFilter(r)} className="capitalize">{r}</Button>
          ))}
        </div>
        <div className="flex flex-wrap gap-2 items-center">
          <span className="text-xs uppercase tracking-wider text-muted-foreground mr-1">Travel</span>
          {["all", "local", "regional", "national", "international", "relocate"].map((t) => (
            <Button key={t} type="button" size="sm" variant={travelFilter === t ? "default" : "outline"}
              onClick={() => setTravelFilter(t)} className="capitalize">{t}</Button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <Input placeholder="Filter by country (partial)…" value={countryFilter}
          onChange={(e) => setCountryFilter(e.target.value)} aria-label="Filter by country" />
        <Input placeholder="Filter by city (partial)…" value={cityFilter}
          onChange={(e) => setCityFilter(e.target.value)} aria-label="Filter by city" />
        <Input placeholder="Filter by timezone (partial)…" value={timezoneFilter}
          onChange={(e) => setTimezoneFilter(e.target.value)} aria-label="Filter by timezone" />
      </div>

      <div className="flex items-center justify-between text-xs text-muted-foreground">
        <span>Showing {filtered.length} of {apps.length} candidates · filters saved automatically</span>
        <Button type="button" variant="ghost" size="sm" onClick={resetFilters} className="h-7 text-xs">
          <X className="w-3 h-3 mr-1" /> Reset filters
        </Button>
      </div>

      {/* List */}
      {loading ? (
        <div className="flex items-center justify-center py-20 text-muted-foreground">
          <Loader2 className="w-5 h-5 animate-spin mr-2" /> Loading applications…
        </div>
      ) : filtered.length === 0 ? (
        <Card>
          <CardContent className="p-10 text-center text-muted-foreground">
            <Briefcase className="w-10 h-10 mx-auto mb-3 opacity-60" />
            <p>No applications match the current filters yet.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map((app) => (
            <Card key={app.id} className="hover:border-primary/40 transition-colors">
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <CardTitle className="text-base truncate">{app.name}</CardTitle>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {new Date(app.created_at).toLocaleString("en-GB", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" })}
                    </p>
                  </div>
                  <div className="flex flex-col items-end gap-1 shrink-0">
                    <Badge variant={statusVariant(app.status)} className="capitalize">{app.status}</Badge>
                    <Badge variant="outline" className="capitalize text-[10px]">{app.role || "barber"}</Badge>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-2 text-sm">
                <p className="flex items-center gap-2 text-muted-foreground truncate">
                  <Mail className="w-3.5 h-3.5 shrink-0" />
                  <a href={`mailto:${app.email}`} className="hover:text-primary truncate">{app.email}</a>
                </p>
                <p className="flex items-center gap-2 text-muted-foreground">
                  <Phone className="w-3.5 h-3.5 shrink-0" />
                  <span>{app.phone}</span>
                </p>
                <p className="flex items-center gap-2 text-muted-foreground">
                  <Globe className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">{[app.city, app.country].filter(Boolean).join(", ") || "—"}</span>
                </p>
                {(app.timezone || app.travel_availability) && (
                  <div className="flex flex-wrap gap-1.5 pt-0.5">
                    {app.timezone && <Badge variant="outline" className="text-[10px]">{app.timezone}</Badge>}
                    {app.travel_availability && <Badge variant="outline" className="text-[10px] capitalize">Travel: {app.travel_availability}</Badge>}
                  </div>
                )}
                <p className="flex items-center gap-2 text-muted-foreground">
                  <Briefcase className="w-3.5 h-3.5 shrink-0" />
                  {app.experience_years} {app.experience_years === 1 ? "year" : "years"} experience
                </p>
                <div className="flex flex-wrap gap-2 pt-3">
                  <Button size="sm" variant="outline" onClick={() => setSelected(app)} className="flex-1">
                    <Eye className="w-3.5 h-3.5 mr-1.5" /> Review
                  </Button>
                  {!app.reviewed && (
                    <Button size="sm" variant="secondary"
                      onClick={() => updateApp(app.id, { reviewed: true })}>
                      <CheckCircle2 className="w-3.5 h-3.5 mr-1.5" /> Mark seen
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Detail dialog */}
      <Dialog open={!!selected} onOpenChange={(open) => !open && setSelected(null)}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          {selected && (
            <>
              <DialogHeader>
                <DialogTitle className="flex items-center gap-3">
                  {selected.name}
                  <Badge variant={statusVariant(selected.status)} className="capitalize">{selected.status}</Badge>
                </DialogTitle>
              </DialogHeader>

              <div className="space-y-4 mt-2 text-sm">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div><span className="text-muted-foreground">Email:</span><br />
                    <a href={`mailto:${selected.email}`} className="text-primary hover:underline">{selected.email}</a></div>
                  <div><span className="text-muted-foreground">Phone:</span><br />
                    <span className="text-foreground">{selected.phone}</span></div>
                  <div><span className="text-muted-foreground">Location:</span><br />
                    {[selected.city, selected.country].filter(Boolean).join(", ") || "—"}</div>
                  <div><span className="text-muted-foreground">Experience:</span><br />
                    {selected.experience_years} years</div>
                  <div><span className="text-muted-foreground">Role:</span><br />
                    <span className="capitalize">{selected.role || "barber"}</span></div>
                  <div><span className="text-muted-foreground">Timezone:</span><br />
                    {selected.timezone || "—"}</div>
                  <div><span className="text-muted-foreground">Travel:</span><br />
                    <span className="capitalize">{selected.travel_availability || "—"}</span></div>
                </div>

                {selected.specialties && (
                  <div>
                    <p className="text-muted-foreground mb-1">Specialties</p>
                    <p>{selected.specialties}</p>
                  </div>
                )}

                {selected.portfolio && (
                  <div>
                    <p className="text-muted-foreground mb-1">Portfolio</p>
                    <a href={selected.portfolio.startsWith("http") ? selected.portfolio : `https://${selected.portfolio}`}
                       target="_blank" rel="noreferrer noopener" className="text-primary hover:underline break-all">
                      {selected.portfolio}
                    </a>
                  </div>
                )}

                {selected.bio && (
                  <div>
                    <p className="text-muted-foreground mb-1">About</p>
                    <p className="whitespace-pre-wrap leading-relaxed">{selected.bio}</p>
                  </div>
                )}

                <div>
                  <Label htmlFor="status-select" className="text-muted-foreground">Status</Label>
                  <div className="flex flex-wrap gap-2 mt-1.5">
                    {STATUS_OPTIONS.map((s) => (
                      <Button key={s} size="sm" variant={selected.status === s ? "default" : "outline"}
                        onClick={() => updateApp(selected.id, { status: s })} className="capitalize">
                        {s}
                      </Button>
                    ))}
                  </div>
                </div>

                <div>
                  <Label htmlFor="admin-notes" className="text-muted-foreground">Internal notes</Label>
                  <Textarea id="admin-notes" rows={3} value={selected.notes ?? ""}
                    onChange={(e) => setSelected({ ...selected, notes: e.target.value })}
                    placeholder="Private notes for the team…" className="mt-1.5" />
                  <Button size="sm" className="mt-2" onClick={saveNotes} disabled={savingNotes}>
                    {savingNotes ? <Loader2 className="w-3.5 h-3.5 animate-spin mr-1.5" /> : null}
                    Save notes
                  </Button>
                </div>

                <div className="flex justify-between pt-4 border-t border-border">
                  <Button variant="destructive" size="sm" onClick={() => remove(selected.id)}>
                    <Trash2 className="w-3.5 h-3.5 mr-1.5" /> Delete
                  </Button>
                  <Button variant="outline" size="sm" onClick={() => setSelected(null)}>Close</Button>
                </div>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default RecruitingAdmin;
