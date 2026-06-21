import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Plus, X, Phone, Mail, Pencil, Trash2, ChevronDown, ChevronUp, ShieldBan, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { format } from "date-fns";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";

const Clients = () => {
  const { user } = useAuth();
  const [clients, setClients] = useState<any[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [expandedClient, setExpandedClient] = useState<string | null>(null);
  const [visitHistory, setVisitHistory] = useState<Record<string, any[]>>({});
  const [filter, setFilter] = useState<"all" | "blocked">("all");

  // Block dialog state
  const [blockDialogOpen, setBlockDialogOpen] = useState(false);
  const [blockTargetId, setBlockTargetId] = useState<string | null>(null);
  const [blockReason, setBlockReason] = useState("");

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [notes, setNotes] = useState("");

  const fetchClients = async () => {
    if (!user) return;
    const { data } = await supabase.from("clients").select("*").order("name");
    setClients(data || []);
    setLoading(false);
  };

  useEffect(() => { fetchClients(); }, [user]);

  const toggleHistory = async (clientId: string) => {
    if (expandedClient === clientId) {
      setExpandedClient(null);
      return;
    }
    setExpandedClient(clientId);
    if (!visitHistory[clientId]) {
      const { data } = await supabase
        .from("appointments")
        .select("*")
        .eq("client_id", clientId)
        .order("date", { ascending: false })
        .limit(20);
      setVisitHistory((prev) => ({ ...prev, [clientId]: data || [] }));
    }
  };

  const resetForm = () => {
    setName(""); setPhone(""); setEmail(""); setNotes("");
    setEditingId(null); setShowForm(false);
  };

  const startEdit = (c: any) => {
    setEditingId(c.id);
    setName(c.name);
    setPhone(c.phone || "");
    setEmail(c.email || "");
    setNotes(c.notes || "");
    setShowForm(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    const payload = { name, phone: phone || null, email: email || null, notes: notes || null };

    if (editingId) {
      await supabase.from("clients").update(payload).eq("id", editingId);
    } else {
      await supabase.from("clients").insert({ ...payload, user_id: user.id });
    }

    resetForm();
    fetchClients();
  };

  const deleteClient = async (id: string) => {
    if (!confirm("Delete this client? This will also remove them from any linked appointments.")) return;
    await supabase.from("clients").delete().eq("id", id);
    fetchClients();
  };

  const openBlockDialog = (id: string) => {
    setBlockTargetId(id);
    setBlockReason("");
    setBlockDialogOpen(true);
  };

  const confirmBlock = async () => {
    if (!blockTargetId) return;
    await supabase.from("clients").update({ is_blocked: true, block_reason: blockReason || null } as any).eq("id", blockTargetId);
    toast.success("Client blocked — they can no longer book online");
    setBlockDialogOpen(false);
    setBlockTargetId(null);
    setBlockReason("");
    fetchClients();
  };

  const unblockClient = async (id: string) => {
    if (!confirm("Are you sure you want to unblock this client?")) return;
    await supabase.from("clients").update({ is_blocked: false, block_reason: null } as any).eq("id", id);
    toast.success("Client unblocked");
    fetchClients();
  };

  const filtered = clients
    .filter((c) => filter === "blocked" ? c.is_blocked : true)
    .filter((c) =>
      c.name.toLowerCase().includes(search.toLowerCase()) ||
      (c.phone && c.phone.includes(search)) ||
      (c.email && c.email.toLowerCase().includes(search.toLowerCase()))
    );

  const blockedCount = clients.filter((c) => c.is_blocked).length;

  const statusColors: Record<string, string> = {
    scheduled: "text-primary", completed: "text-green-500", cancelled: "text-destructive", no_show: "text-muted-foreground",
  };

  return (
    <div className="p-6 md:p-8 space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <h1 className="font-display text-3xl font-bold text-foreground">Clients</h1>
        <button
          onClick={() => { if (showForm) resetForm(); else setShowForm(true); }}
          className="inline-flex items-center gap-2 bg-gradient-gold text-primary-foreground px-5 py-2.5 font-body text-xs font-bold tracking-widest uppercase hover:shadow-gold transition-all"
        >
          {showForm ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
          {showForm ? "Cancel" : "Add Client"}
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleSubmit} className="bg-card border border-border p-6 grid md:grid-cols-2 gap-4">
          <div>
            <label className="font-body text-sm text-foreground block mb-1">Name *</label>
            <input value={name} onChange={(e) => setName(e.target.value)} required className="w-full bg-input border border-border text-foreground px-4 py-2.5 font-body text-sm focus:outline-none focus:border-primary" />
          </div>
          <div>
            <label className="font-body text-sm text-foreground block mb-1">Phone</label>
            <input value={phone} onChange={(e) => setPhone(e.target.value)} className="w-full bg-input border border-border text-foreground px-4 py-2.5 font-body text-sm focus:outline-none focus:border-primary" />
          </div>
          <div>
            <label className="font-body text-sm text-foreground block mb-1">Email</label>
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="w-full bg-input border border-border text-foreground px-4 py-2.5 font-body text-sm focus:outline-none focus:border-primary" />
          </div>
          <div>
            <label className="font-body text-sm text-foreground block mb-1">Notes</label>
            <input value={notes} onChange={(e) => setNotes(e.target.value)} className="w-full bg-input border border-border text-foreground px-4 py-2.5 font-body text-sm focus:outline-none focus:border-primary" placeholder="Preferences, allergies, etc." />
          </div>
          <div className="md:col-span-2">
            <button type="submit" className="bg-gradient-gold text-primary-foreground px-8 py-2.5 font-body text-xs font-bold tracking-widest uppercase hover:shadow-gold transition-all">
              {editingId ? "Update Client" : "Save Client"}
            </button>
          </div>
        </form>
      )}

      <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
        <Tabs value={filter} onValueChange={(v) => setFilter(v as "all" | "blocked")}>
          <TabsList>
            <TabsTrigger value="all">All ({clients.length})</TabsTrigger>
            <TabsTrigger value="blocked" className="gap-1.5">
              <ShieldBan className="w-3.5 h-3.5" />
              Blocked ({blockedCount})
            </TabsTrigger>
          </TabsList>
        </Tabs>
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search clients..."
          className="w-full max-w-sm bg-input border border-border text-foreground px-4 py-2.5 font-body text-sm focus:outline-none focus:border-primary"
        />
      </div>

      {loading ? (
        <p className="font-body text-muted-foreground">Loading...</p>
      ) : filtered.length === 0 ? (
        <div className="bg-card border border-border p-8 text-center">
          <p className="font-body text-muted-foreground">
            {filter === "blocked" ? "No blocked clients." : search ? "No clients found." : "No clients yet. Add your first client!"}
          </p>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((c) => (
            <div key={c.id} className={`bg-card border p-5 space-y-3 ${c.is_blocked ? "border-destructive/50 opacity-75" : "border-border"}`}>
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-2">
                  <p className="font-display text-lg font-semibold text-foreground">{c.name}</p>
                  {c.is_blocked && (
                    <span className="inline-flex items-center gap-1 bg-destructive/10 text-destructive px-2 py-0.5 rounded font-body text-[10px] font-bold uppercase tracking-wider">
                      <ShieldBan className="w-3 h-3" /> Blocked
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => c.is_blocked ? unblockClient(c.id) : openBlockDialog(c.id)}
                    className={`p-1.5 transition-colors ${c.is_blocked ? "text-green-500 hover:text-green-400" : "text-muted-foreground hover:text-destructive"}`}
                    title={c.is_blocked ? "Unblock client" : "Block client"}
                  >
                    {c.is_blocked ? <ShieldCheck className="w-3.5 h-3.5" /> : <ShieldBan className="w-3.5 h-3.5" />}
                  </button>
                  <button onClick={() => startEdit(c)} className="p-1.5 text-muted-foreground hover:text-primary transition-colors" title="Edit"><Pencil className="w-3.5 h-3.5" /></button>
                  <button onClick={() => deleteClient(c.id)} className="p-1.5 text-muted-foreground hover:text-destructive transition-colors" title="Delete"><Trash2 className="w-3.5 h-3.5" /></button>
                </div>
              </div>
              {c.is_blocked && c.block_reason && (
                <p className="font-body text-xs text-destructive/80 italic">Reason: {c.block_reason}</p>
              )}
              {c.notes && <p className="font-body text-xs text-muted-foreground">{c.notes}</p>}
              <div className="flex items-center gap-4 text-xs font-body">
                <span className="text-muted-foreground">
                  <span className="text-foreground font-semibold">{c.visit_count || 0}</span> visits
                </span>
                <span className="text-muted-foreground">
                  <span className="text-foreground font-semibold">{c.loyalty_points || 0}</span> pts
                </span>
              </div>
              <div className="flex items-center gap-3">
                {c.phone && (
                  <span className="text-muted-foreground flex items-center gap-1 text-xs"><Phone className="w-4 h-4" />{c.phone}</span>
                )}
                {c.email && (
                  <a href={`mailto:${c.email}`} className="text-muted-foreground hover:text-primary transition-colors"><Mail className="w-4 h-4" /></a>
                )}
              </div>
              <button
                onClick={() => toggleHistory(c.id)}
                className="flex items-center gap-1 font-body text-xs text-primary hover:underline"
              >
                {expandedClient === c.id ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                Visit History
              </button>
              {expandedClient === c.id && (
                <div className="border-t border-border pt-3 space-y-2">
                  {!visitHistory[c.id] ? (
                    <p className="font-body text-xs text-muted-foreground">Loading...</p>
                  ) : visitHistory[c.id].length === 0 ? (
                    <p className="font-body text-xs text-muted-foreground">No visits yet.</p>
                  ) : (
                    visitHistory[c.id].map((v) => (
                      <div key={v.id} className="flex items-center justify-between text-xs font-body">
                        <div>
                          <span className="text-foreground font-medium">{format(new Date(v.date), "d MMM yyyy")}</span>
                          <span className="text-muted-foreground ml-2">{v.service}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-foreground">£{Number(v.price).toFixed(0)}</span>
                          <span className={`uppercase tracking-wider font-semibold ${statusColors[v.status] || ""}`}>{v.status}</span>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Block reason dialog */}
      <Dialog open={blockDialogOpen} onOpenChange={setBlockDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <ShieldBan className="w-5 h-5 text-destructive" />
              Block Client
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <p className="font-body text-sm text-muted-foreground">
              This client will no longer be able to book online. You can unblock them at any time.
            </p>
            <div>
              <label className="font-body text-sm text-foreground block mb-1">Reason (optional)</label>
              <Textarea
                value={blockReason}
                onChange={(e) => setBlockReason(e.target.value)}
                placeholder="e.g. No-showed 3 times, abusive behaviour..."
                className="resize-none"
                rows={3}
              />
            </div>
          </div>
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setBlockDialogOpen(false)}>Cancel</Button>
            <Button variant="destructive" onClick={confirmBlock}>Block Client</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default Clients;
