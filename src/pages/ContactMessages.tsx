import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { format } from "date-fns";
import { Search, Trash2, Mail, Phone, Loader2, MessageSquare, CheckCircle2, Inbox } from "lucide-react";
import { toast } from "sonner";

type ContactMessage = {
  id: string;
  name: string;
  phone: string;
  email: string;
  service: string | null;
  message: string;
  status: string;
  created_at: string;
};

const STATUS_OPTIONS = ["new", "in_progress", "replied", "archived"] as const;

const statusColor = (s: string) => {
  switch (s) {
    case "new":
      return "bg-primary/15 text-primary border-primary/30";
    case "in_progress":
      return "bg-yellow-500/15 text-yellow-500 border-yellow-500/30";
    case "replied":
      return "bg-green-500/15 text-green-500 border-green-500/30";
    case "archived":
      return "bg-muted text-muted-foreground border-border";
    default:
      return "bg-muted text-muted-foreground border-border";
  }
};

const ContactMessages = () => {
  const [messages, setMessages] = useState<ContactMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [expanded, setExpanded] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from("contact_messages")
      .select("*")
      .order("created_at", { ascending: false });
    if (error) {
      toast.error("Failed to load messages.");
    } else {
      setMessages((data || []) as ContactMessage[]);
    }
    setLoading(false);
  };

  useEffect(() => {
    load();
    const channel = supabase
      .channel("contact_messages_changes")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "contact_messages" },
        () => load(),
      )
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return messages.filter((m) => {
      if (statusFilter !== "all" && m.status !== statusFilter) return false;
      if (!q) return true;
      return (
        m.name.toLowerCase().includes(q) ||
        m.email.toLowerCase().includes(q) ||
        m.phone.toLowerCase().includes(q) ||
        m.message.toLowerCase().includes(q) ||
        (m.service || "").toLowerCase().includes(q)
      );
    });
  }, [messages, search, statusFilter]);

  const counts = useMemo(() => {
    const c: Record<string, number> = { all: messages.length, new: 0, in_progress: 0, replied: 0, archived: 0 };
    messages.forEach((m) => {
      c[m.status] = (c[m.status] || 0) + 1;
    });
    return c;
  }, [messages]);

  const updateStatus = async (id: string, status: string) => {
    const { error } = await supabase
      .from("contact_messages")
      .update({ status })
      .eq("id", id);
    if (error) toast.error("Failed to update status");
    else toast.success(`Marked as ${status.replace("_", " ")}`);
  };

  const deleteMessage = async (id: string) => {
    if (!confirm("Delete this message? This cannot be undone.")) return;
    const { error } = await supabase.from("contact_messages").delete().eq("id", id);
    if (error) toast.error("Failed to delete");
    else toast.success("Message deleted");
  };

  return (
    <div className="p-4 sm:p-6 md:p-8 space-y-6">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-foreground">
          Contact Messages
        </h1>
        <p className="font-body text-sm text-muted-foreground mt-1">
          Enquiries submitted from the website contact form.
        </p>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        {[
          { key: "all", label: "Total", icon: Inbox },
          { key: "new", label: "New", icon: MessageSquare },
          { key: "in_progress", label: "In Progress", icon: Loader2 },
          { key: "replied", label: "Replied", icon: CheckCircle2 },
          { key: "archived", label: "Archived", icon: Trash2 },
        ].map((s) => (
          <button
            key={s.key}
            onClick={() => setStatusFilter(s.key)}
            className={`card-premium p-3 sm:p-4 text-left transition-all ${
              statusFilter === s.key ? "ring-2 ring-primary" : "hover:border-primary/40"
            }`}
          >
            <div className="flex items-center gap-2 text-muted-foreground">
              <s.icon className="w-4 h-4" />
              <span className="font-body text-[11px] uppercase tracking-wider">{s.label}</span>
            </div>
            <p className="font-display text-2xl font-bold text-foreground mt-1">
              {counts[s.key] ?? 0}
            </p>
          </button>
        ))}
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
        <input
          type="text"
          placeholder="Search by name, email, phone, or message…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full bg-input/60 border border-border rounded-xl pl-10 pr-4 py-3 text-sm text-foreground placeholder:text-muted-foreground/60 focus:outline-none focus:border-primary/60 focus:ring-2 focus:ring-primary/20"
        />
      </div>

      {/* List */}
      {loading ? (
        <div className="flex justify-center py-12">
          <Loader2 className="w-6 h-6 animate-spin text-primary" />
        </div>
      ) : filtered.length === 0 ? (
        <div className="card-premium p-12 text-center">
          <Inbox className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
          <p className="font-body text-muted-foreground">No messages found.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((m) => (
            <div key={m.id} className="card-premium p-4 sm:p-5">
              <div className="flex items-start justify-between gap-3 flex-wrap">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="font-display text-base font-semibold text-foreground">
                      {m.name}
                    </h3>
                    <span className={`text-[10px] uppercase tracking-wider px-2 py-0.5 rounded-full border ${statusColor(m.status)}`}>
                      {m.status.replace("_", " ")}
                    </span>
                    {m.service && (
                      <span className="text-[10px] uppercase tracking-wider px-2 py-0.5 rounded-full bg-muted text-muted-foreground border border-border">
                        {m.service}
                      </span>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-1.5 text-xs text-muted-foreground">
                    <a href={`mailto:${m.email}`} className="flex items-center gap-1.5 hover:text-primary">
                      <Mail className="w-3 h-3" /> {m.email}
                    </a>
                    <span className="flex items-center gap-1.5">
                      <Phone className="w-3 h-3" /> {m.phone}
                    </span>
                    <span>{format(new Date(m.created_at), "d MMM yyyy, HH:mm")}</span>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <select
                    value={m.status}
                    onChange={(e) => updateStatus(m.id, e.target.value)}
                    className="bg-input/60 border border-border rounded-lg px-2 py-1.5 text-xs text-foreground focus:outline-none focus:border-primary"
                  >
                    {STATUS_OPTIONS.map((s) => (
                      <option key={s} value={s}>
                        {s.replace("_", " ")}
                      </option>
                    ))}
                  </select>
                  <button
                    onClick={() => deleteMessage(m.id)}
                    className="p-2 rounded-lg text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors"
                    title="Delete"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <button
                onClick={() => setExpanded(expanded === m.id ? null : m.id)}
                className="mt-3 text-left w-full"
              >
                <p
                  className={`font-body text-sm text-foreground/90 whitespace-pre-wrap ${
                    expanded === m.id ? "" : "line-clamp-2"
                  }`}
                >
                  {m.message}
                </p>
                {m.message.length > 140 && (
                  <span className="text-xs text-primary mt-1 inline-block">
                    {expanded === m.id ? "Show less" : "Show more"}
                  </span>
                )}
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default ContactMessages;
