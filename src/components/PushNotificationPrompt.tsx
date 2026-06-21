import { useState, useEffect } from "react";
import { Bell, BellOff, Loader2, Check } from "lucide-react";

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;

interface Props {
  phone?: string;
  clientName?: string;
  compact?: boolean;
}

const PushNotificationPrompt = ({ phone, clientName, compact = false }: Props) => {
  const [permission, setPermission] = useState<NotificationPermission>("default");
  const [subscribed, setSubscribed] = useState(false);
  const [loading, setLoading] = useState(false);
  const [supported, setSupported] = useState(true);

  useEffect(() => {
    if (!("Notification" in window) || !("serviceWorker" in navigator) || !("PushManager" in window)) {
      setSupported(false);
      return;
    }
    setPermission(Notification.permission);

    // Check if already subscribed
    navigator.serviceWorker.ready.then((reg) => {
      reg.pushManager.getSubscription().then((sub) => {
        if (sub) setSubscribed(true);
      });
    });
  }, []);

  const subscribe = async () => {
    setLoading(true);
    try {
      // Get VAPID public key
      const res = await fetch(`${SUPABASE_URL}/functions/v1/push-subscribe`);
      const { public_key } = await res.json();

      if (!public_key) {
        console.error("No VAPID public key available");
        return;
      }

      // Request permission
      const perm = await Notification.requestPermission();
      setPermission(perm);
      if (perm !== "granted") return;

      // Subscribe via PushManager
      const reg = await navigator.serviceWorker.ready;
      const applicationServerKey = urlBase64ToUint8Array(public_key);
      const subscription = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: applicationServerKey.buffer as ArrayBuffer,
      });

      // Save to backend
      await fetch(`${SUPABASE_URL}/functions/v1/push-subscribe`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          subscription: subscription.toJSON(),
          phone: phone || null,
          client_name: clientName || null,
        }),
      });

      setSubscribed(true);
    } catch (err) {
      console.error("Push subscribe error:", err);
    } finally {
      setLoading(false);
    }
  };

  if (!supported) return null;
  if (permission === "denied") return null;

  if (subscribed) {
    if (compact) return null;
    return (
      <div className="flex items-center gap-2 bg-primary/10 border border-primary/20 p-3 text-sm">
        <Check className="w-4 h-4 text-primary flex-shrink-0" />
        <span className="font-body text-primary font-medium">
          Notifications enabled — we'll remind you before your appointment!
        </span>
      </div>
    );
  }

  if (compact) {
    return (
      <button
        onClick={subscribe}
        disabled={loading}
        className="inline-flex items-center gap-2 bg-card border border-border px-4 py-2.5 font-body text-xs font-bold tracking-widest uppercase hover:border-primary hover:text-primary transition-all disabled:opacity-50"
      >
        {loading ? (
          <Loader2 className="w-4 h-4 animate-spin" />
        ) : (
          <Bell className="w-4 h-4" />
        )}
        Enable Reminders
      </button>
    );
  }

  return (
    <div className="bg-card border border-border p-5 space-y-3">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 bg-primary/10 rounded-full flex items-center justify-center flex-shrink-0">
          <Bell className="w-5 h-5 text-primary" />
        </div>
        <div>
          <p className="font-body font-semibold text-foreground text-sm">
            Get Appointment Reminders
          </p>
          <p className="font-body text-xs text-muted-foreground">
            Receive a push notification the day before your appointment
          </p>
        </div>
      </div>
      <button
        onClick={subscribe}
        disabled={loading}
        className="w-full bg-gradient-gold text-primary-foreground px-6 py-2.5 font-body text-xs font-bold tracking-widest uppercase hover:shadow-gold transition-all disabled:opacity-50 flex items-center justify-center gap-2"
      >
        {loading ? (
          <Loader2 className="w-4 h-4 animate-spin" />
        ) : (
          <Bell className="w-4 h-4" />
        )}
        Enable Notifications
      </button>
    </div>
  );
};

function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; i++) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

export default PushNotificationPrompt;
