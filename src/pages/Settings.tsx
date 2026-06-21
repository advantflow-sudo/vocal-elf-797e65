import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Plus, Trash2, GripVertical, Save, Volume2, Check, Bell, BellOff, Repeat } from "lucide-react";
import { toast } from "sonner";
import { ALERT_TONES, getAlertTone, setAlertTone, playTonePreview, type AlertTone } from "@/hooks/useAlertTone";
import {
  getOsNotificationsEnabled,
  setOsNotificationsEnabled,
  getLoopIntervalSeconds,
  setLoopIntervalSeconds,
  LOOP_INTERVAL_OPTIONS,
  type LoopInterval,
} from "@/lib/notificationPrefs";
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";

type Template = {
  id: string;
  label: string;
  message: string;
  sort_order: number;
};

const DEFAULT_TEMPLATES = [
  { label: "✅ Confirmação", message: "Olá! Seu agendamento está confirmado. Nos vemos em breve! 💈" },
  { label: "❌ Cancelamento", message: "Seu agendamento foi cancelado com sucesso. Caso queira reagendar, é só nos avisar! 😊" },
  { label: "📅 Reagendamento", message: "Claro! Podemos reagendar. Qual nova data e horário você prefere?" },
  { label: "⏰ Lembrete", message: "Olá! Passando para lembrar do seu horário amanhã na BarberSmart. Nos vemos lá! 💈" },
  { label: "💰 Preços", message: "Nossos serviços:\n✂️ Corte — R$45\n🪒 Barba — R$30\n✂️🪒 Corte + Barba — R$65\n👁️ Sobrancelha — R$15\n🎨 Pigmentação — R$80" },
  { label: "🕐 Horários", message: "Funcionamos de Segunda a Sábado, das 9:00 às 17:00. Domingos estamos fechados." },
];

const SortableItem = ({
  template,
  onUpdate,
  onSave,
  onDelete,
}: {
  template: Template;
  onUpdate: (id: string, field: "label" | "message", value: string) => void;
  onSave: (t: Template) => void;
  onDelete: (id: string) => void;
}) => {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: template.id,
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };

  return (
    <div ref={setNodeRef} style={style} className="bg-card border border-border p-4 space-y-3">
      <div className="flex items-start gap-3">
        <button
          {...attributes}
          {...listeners}
          className="cursor-grab active:cursor-grabbing p-1 mt-1.5 text-muted-foreground hover:text-foreground transition-colors touch-none"
        >
          <GripVertical className="w-4 h-4" />
        </button>
        <div className="flex-1 space-y-2">
          <input
            value={template.label}
            onChange={(e) => onUpdate(template.id, "label", e.target.value)}
            className="w-full bg-input border border-border text-foreground px-3 py-2 font-body text-sm focus:outline-none focus:border-primary"
            placeholder="Button label (e.g. ✅ Confirmação)"
          />
          <textarea
            value={template.message}
            onChange={(e) => onUpdate(template.id, "message", e.target.value)}
            rows={3}
            className="w-full bg-input border border-border text-foreground px-3 py-2 font-body text-sm focus:outline-none focus:border-primary resize-y"
            placeholder="Message text..."
          />
        </div>
        <div className="flex flex-col gap-1 shrink-0">
          <button
            onClick={() => onSave(template)}
            className="p-1.5 hover:bg-primary/10 text-muted-foreground hover:text-primary transition-colors"
            title="Save"
          >
            <Save className="w-4 h-4" />
          </button>
          <button
            onClick={() => onDelete(template.id)}
            className="p-1.5 hover:bg-destructive/10 text-muted-foreground hover:text-destructive transition-colors"
            title="Delete"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};

const Settings = () => {
  const { user } = useAuth();
  const [templates, setTemplates] = useState<Template[]>([]);
  const [loading, setLoading] = useState(true);
  const [newLabel, setNewLabel] = useState("");
  const [newMessage, setNewMessage] = useState("");
  const [selectedTone, setSelectedTone] = useState<AlertTone>(getAlertTone());
  const [osNotifs, setOsNotifs] = useState<boolean>(getOsNotificationsEnabled());
  const [loopInterval, setLoopInterval] = useState<LoopInterval>(getLoopIntervalSeconds());
  const [permission, setPermission] = useState<NotificationPermission | "unsupported">(
    typeof window !== "undefined" && "Notification" in window ? Notification.permission : "unsupported"
  );

  const toggleOsNotifs = async () => {
    const next = !osNotifs;
    if (next && "Notification" in window && Notification.permission === "default") {
      const result = await Notification.requestPermission();
      setPermission(result);
      if (result !== "granted") {
        toast.error("Browser blocked notification permission");
        return;
      }
    }
    setOsNotifs(next);
    setOsNotificationsEnabled(next);
    toast.success(next ? "OS notifications enabled" : "OS notifications disabled");
  };

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  useEffect(() => {
    if (!user) return;
    fetchTemplates();
  }, [user]);

  const fetchTemplates = async () => {
    const { data } = await supabase
      .from("quick_reply_templates")
      .select("*")
      .order("sort_order");

    if (data && data.length === 0 && user) {
      const seeded = DEFAULT_TEMPLATES.map((t, i) => ({
        user_id: user.id,
        label: t.label,
        message: t.message,
        sort_order: i,
      }));
      const { data: inserted } = await supabase
        .from("quick_reply_templates")
        .insert(seeded as any)
        .select();
      setTemplates((inserted as Template[]) || []);
    } else {
      setTemplates((data as Template[]) || []);
    }
    setLoading(false);
  };

  const handleDragEnd = async (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;

    const oldIndex = templates.findIndex((t) => t.id === active.id);
    const newIndex = templates.findIndex((t) => t.id === over.id);
    const reordered = arrayMove(templates, oldIndex, newIndex);

    setTemplates(reordered);

    // Persist new order
    await Promise.all(
      reordered.map((t, i) =>
        supabase.from("quick_reply_templates").update({ sort_order: i } as any).eq("id", t.id)
      )
    );
    toast.success("Order saved!");
  };

  const addTemplate = async () => {
    if (!newLabel.trim() || !newMessage.trim() || !user) return;
    const { data, error } = await supabase
      .from("quick_reply_templates")
      .insert({
        user_id: user.id,
        label: newLabel.trim(),
        message: newMessage.trim(),
        sort_order: templates.length,
      } as any)
      .select()
      .single();

    if (error) { toast.error("Failed to add template"); return; }
    setTemplates([...templates, data as Template]);
    setNewLabel("");
    setNewMessage("");
    toast.success("Template added!");
  };

  const updateTemplate = (id: string, field: "label" | "message", value: string) => {
    setTemplates((prev) => prev.map((t) => (t.id === id ? { ...t, [field]: value } : t)));
  };

  const saveTemplate = async (t: Template) => {
    const { error } = await supabase
      .from("quick_reply_templates")
      .update({ label: t.label, message: t.message } as any)
      .eq("id", t.id);
    if (error) toast.error("Failed to save");
    else toast.success("Saved!");
  };

  const deleteTemplate = async (id: string) => {
    if (!confirm("Delete this template?")) return;
    await supabase.from("quick_reply_templates").delete().eq("id", id);
    setTemplates((prev) => prev.filter((t) => t.id !== id));
    toast.success("Template deleted");
  };

  return (
    <div className="p-6 md:p-8 space-y-8">
      <div>
        <h1 className="font-display text-3xl font-bold text-foreground">Settings</h1>
        <p className="font-body text-muted-foreground mt-1">Manage alerts & quick reply templates</p>
      </div>

      {/* OS Browser Notifications Toggle */}
      <div>
        <h2 className="font-display text-xl font-semibold text-foreground mb-4 flex items-center gap-2">
          {osNotifs ? <Bell className="w-5 h-5 text-primary" /> : <BellOff className="w-5 h-5 text-muted-foreground" />}
          OS Browser Notifications
        </h2>
        <p className="font-body text-sm text-muted-foreground mb-4">
          Get a system-level notification on your device when a new booking arrives — even if the dashboard tab isn't focused.
        </p>
        <div className="bg-card border border-border p-4 flex items-center justify-between gap-4 flex-wrap">
          <div className="min-w-0">
            <p className="font-body text-sm font-semibold text-foreground">
              {osNotifs ? "Enabled" : "Disabled"}
            </p>
            <p className="font-body text-xs text-muted-foreground mt-0.5">
              {permission === "unsupported"
                ? "Your browser doesn't support notifications"
                : permission === "denied"
                ? "Browser permission denied — enable it in your browser settings"
                : permission === "granted"
                ? "Permission granted by browser"
                : "Permission not yet requested"}
            </p>
          </div>
          <button
            onClick={toggleOsNotifs}
            disabled={permission === "unsupported" || permission === "denied"}
            className={`relative inline-flex h-7 w-12 items-center rounded-full transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${
              osNotifs ? "bg-primary" : "bg-muted"
            }`}
            aria-label="Toggle OS notifications"
          >
            <span
              className={`inline-block h-5 w-5 transform rounded-full bg-background transition-transform ${
                osNotifs ? "translate-x-6" : "translate-x-1"
              }`}
            />
          </button>
        </div>
      </div>

      <div className="h-px bg-border" />

      {/* Alert Tone Picker */}
      <div>
        <h2 className="font-display text-xl font-semibold text-foreground mb-4 flex items-center gap-2">
          <Volume2 className="w-5 h-5 text-primary" />
          Booking Alert Tone
        </h2>
        <p className="font-body text-sm text-muted-foreground mb-4">
          Choose the sound that plays when a new booking comes in. Tap to preview.
        </p>
        <div className="grid sm:grid-cols-2 gap-3">
          {ALERT_TONES.map((tone) => (
            <button
              key={tone.id}
              onClick={() => {
                setSelectedTone(tone.id);
                setAlertTone(tone.id);
                playTonePreview(tone.id);
                toast.success(`Alert tone set to "${tone.label}"`);
              }}
              className={`relative text-left p-4 border transition-all ${
                selectedTone === tone.id
                  ? "bg-primary/10 border-primary"
                  : "bg-card border-border hover:border-primary/30"
              }`}
            >
              {selectedTone === tone.id && (
                <div className="absolute top-3 right-3 w-5 h-5 rounded-full bg-primary flex items-center justify-center">
                  <Check className="w-3 h-3 text-primary-foreground" />
                </div>
              )}
              <p className="font-body text-sm font-semibold text-foreground">{tone.label}</p>
              <p className="font-body text-xs text-muted-foreground mt-0.5">{tone.description}</p>
            </button>
          ))}
        </div>
      </div>

      <div className="h-px bg-border" />

      <div>
        <h2 className="font-display text-xl font-semibold text-foreground mb-4">Quick Reply Templates</h2>
        <p className="font-body text-sm text-muted-foreground mb-6">
          Drag to reorder. These templates appear in chat for quick responses.
        </p>

        {loading ? (
          <p className="font-body text-muted-foreground">Loading...</p>
        ) : (
          <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
            <SortableContext items={templates.map((t) => t.id)} strategy={verticalListSortingStrategy}>
              <div className="space-y-3">
                {templates.map((t) => (
                  <SortableItem
                    key={t.id}
                    template={t}
                    onUpdate={updateTemplate}
                    onSave={saveTemplate}
                    onDelete={deleteTemplate}
                  />
                ))}
              </div>
            </SortableContext>
          </DndContext>
        )}

        {/* Add new template */}
        <div className="mt-6 bg-card border border-border p-4 space-y-3">
          <p className="font-body text-sm font-semibold text-foreground">Add New Template</p>
          <input
            value={newLabel}
            onChange={(e) => setNewLabel(e.target.value)}
            className="w-full bg-input border border-border text-foreground px-3 py-2 font-body text-sm focus:outline-none focus:border-primary"
            placeholder="Button label (e.g. 🎉 Promoção)"
          />
          <textarea
            value={newMessage}
            onChange={(e) => setNewMessage(e.target.value)}
            rows={3}
            className="w-full bg-input border border-border text-foreground px-3 py-2 font-body text-sm focus:outline-none focus:border-primary resize-y"
            placeholder="Message text..."
          />
          <button
            onClick={addTemplate}
            disabled={!newLabel.trim() || !newMessage.trim()}
            className="inline-flex items-center gap-2 bg-gradient-gold text-primary-foreground px-5 py-2.5 font-body text-xs font-bold tracking-widest uppercase hover:shadow-gold transition-all disabled:opacity-50"
          >
            <Plus className="w-4 h-4" /> Add Template
          </button>
        </div>
      </div>
    </div>
  );
};

export default Settings;
