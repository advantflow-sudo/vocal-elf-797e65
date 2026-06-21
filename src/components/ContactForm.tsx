import { useEffect, useRef, useState } from "react";
import { z } from "zod";
import { Send, Loader2 } from "lucide-react";
import { toast } from "sonner";
import ScrollReveal from "./ScrollReveal";

const SERVICES = [
  "Full Trim (£50)",
  "Shape Up (£25)",
  "Kids Cut Under 13 (£25)",
  "Kids Cut 13+ (£30)",
  "Celebrity Package (£200)",
  "Other / General Enquiry",
];

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL as string;

const schema = z.object({
  name: z.string().trim().min(1, "Name is required").max(100, "Name too long"),
  phone: z
    .string()
    .trim()
    .min(5, "Phone is required")
    .max(30, "Phone too long")
    .regex(/^[+\d\s()-]+$/, "Invalid phone number"),
  email: z.string().trim().email("Invalid email").max(255, "Email too long"),
  service: z.string().max(100).optional(),
  message: z
    .string()
    .trim()
    .min(1, "Message is required")
    .max(2000, "Message too long"),
});

declare global {
  interface Window {
    hcaptcha?: {
      render: (
        el: HTMLElement,
        opts: {
          sitekey: string;
          callback: (t: string) => void;
          "expired-callback"?: () => void;
          "error-callback"?: () => void;
          theme?: string;
        },
      ) => string;
      reset: (id?: string) => void;
    };
    onHCaptchaLoad?: () => void;
  }
}

const ContactForm = () => {
  const [form, setForm] = useState({
    name: "",
    phone: "",
    email: "",
    service: "",
    message: "",
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [siteKey, setSiteKey] = useState<string>("");
  const [captchaToken, setCaptchaToken] = useState<string>("");
  const [captchaError, setCaptchaError] = useState<string>("");
  const [success, setSuccess] = useState(false);
  const captchaContainerRef = useRef<HTMLDivElement>(null);
  const widgetIdRef = useRef<string | null>(null);

  // Load site key
  useEffect(() => {
    fetch(`${SUPABASE_URL}/functions/v1/public-config`)
      .then((r) => r.json())
      .then((d) => {
        if (d.hcaptchaSiteKey) {
          setSiteKey(d.hcaptchaSiteKey);
          console.info("[hCaptcha] site key loaded");
        } else {
          setCaptchaError("Captcha is not configured. Please use phone/email to reach us.");
        }
      })
      .catch((e) => {
        console.error("[hCaptcha] failed to fetch site key", e);
        setCaptchaError("Couldn't load captcha. Check your connection and refresh.");
      });
  }, []);

  // Load hCaptcha script (explicit mode) and render widget when siteKey is ready
  useEffect(() => {
    if (!siteKey) return;

    let cancelled = false;

    const renderWidget = () => {
      if (
        !cancelled &&
        window.hcaptcha &&
        typeof window.hcaptcha.render === "function" &&
        captchaContainerRef.current &&
        widgetIdRef.current === null &&
        captchaContainerRef.current.childElementCount === 0
      ) {
        try {
          widgetIdRef.current = window.hcaptcha.render(captchaContainerRef.current, {
            sitekey: siteKey,
            callback: (token: string) => {
              console.info("[hCaptcha] solved");
              setCaptchaToken(token);
              setCaptchaError("");
            },
            "expired-callback": () => {
              console.info("[hCaptcha] token expired");
              setCaptchaToken("");
            },
            "error-callback": () => {
              console.error("[hCaptcha] widget error");
              setCaptchaError("Captcha failed to load. Please refresh the page.");
            },
            theme: "dark",
          });
          console.info("[hCaptcha] widget rendered");
        } catch (err) {
          console.error("[hCaptcha] render failed", err);
          setCaptchaError("Captcha failed to start. Please refresh the page.");
        }
      }
    };

    // Global onload callback used by the explicit-mode script
    window.onHCaptchaLoad = renderWidget;

    // Timeout fallback: if the widget hasn't rendered in 8s, show a user-friendly error
    const timeout = window.setTimeout(() => {
      if (!cancelled && widgetIdRef.current === null) {
        console.error("[hCaptcha] script load timed out");
        setCaptchaError(
          "Captcha is taking too long to load. Check your connection or disable any ad/tracker blockers, then refresh.",
        );
      }
    }, 8000);

    const existing = document.getElementById("hcaptcha-script");
    if (existing) {
      if (window.hcaptcha && typeof window.hcaptcha.render === "function") {
        renderWidget();
      }
      return () => {
        cancelled = true;
        window.clearTimeout(timeout);
      };
    }

    const script = document.createElement("script");
    script.id = "hcaptcha-script";
    script.src = "https://js.hcaptcha.com/1/api.js?render=explicit&onload=onHCaptchaLoad";
    script.async = true;
    script.defer = true;
    script.onerror = () => {
      console.error("[hCaptcha] script failed to load");
      setCaptchaError(
        "Couldn't reach hCaptcha. Disable ad/tracker blockers or try a different network, then refresh.",
      );
    };
    document.head.appendChild(script);

    return () => {
      cancelled = true;
      window.clearTimeout(timeout);
    };
  }, [siteKey]);

  const update = (key: keyof typeof form) => (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>,
  ) => {
    setForm((f) => ({ ...f, [key]: e.target.value }));
    if (errors[key]) setErrors((er) => ({ ...er, [key]: "" }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = schema.safeParse(form);
    if (!parsed.success) {
      const fieldErrors: Record<string, string> = {};
      parsed.error.errors.forEach((err) => {
        if (err.path[0]) fieldErrors[err.path[0] as string] = err.message;
      });
      setErrors(fieldErrors);
      toast.error("Please fix the errors and try again.");
      return;
    }

    if (!captchaToken) {
      toast.error("Please complete the captcha.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch(`${SUPABASE_URL}/functions/v1/submit-contact-message`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...parsed.data, captchaToken }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(typeof data.error === "string" ? data.error : "Could not send message. Please try again.");
        return;
      }
      toast.success("Message sent! We'll be in touch shortly.");
      setSuccess(true);
      setForm({ name: "", phone: "", email: "", service: "", message: "" });
      setCaptchaToken("");
      if (window.hcaptcha && widgetIdRef.current !== null) {
        window.hcaptcha.reset(widgetIdRef.current);
      }
    } catch {
      toast.error("Connection error. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const inputBase =
    "w-full bg-input/60 border border-border rounded-xl px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground/60 focus:outline-none focus:border-primary/60 focus:ring-2 focus:ring-primary/20 transition-all";

  if (success) {
    return (
      <ScrollReveal>
        <div className="card-premium p-8 sm:p-12 text-center space-y-5">
          <div className="w-16 h-16 mx-auto bg-primary/10 rounded-full flex items-center justify-center">
            <Send className="w-7 h-7 text-primary" />
          </div>
          <h3 className="font-display text-2xl sm:text-3xl text-foreground">
            Message Received
          </h3>
          <p className="font-body text-sm text-muted-foreground max-w-md mx-auto">
            Thank you — your enquiry has been sent. For the fastest response, please complete your booking in the app below.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
            <a href="/booking" className="btn-primary">
              Book in the App
            </a>
            <button
              type="button"
              onClick={() => setSuccess(false)}
              className="btn-secondary"
            >
              Send another message
            </button>
          </div>
        </div>
      </ScrollReveal>
    );
  }

  return (
    <ScrollReveal>
      <form
        onSubmit={handleSubmit}
        className="card-premium p-6 sm:p-8 md:p-10 space-y-5"
        noValidate
      >
        <div className="text-center mb-2">
          <p className="font-body text-primary tracking-[0.3em] uppercase text-[10px] sm:text-xs font-medium mb-2">
            Send a Message
          </p>
          <h3 className="font-display text-2xl sm:text-3xl text-foreground">
            Quick Booking & Enquiry
          </h3>
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="block font-body text-xs uppercase tracking-wider text-muted-foreground mb-2">
              Name
            </label>
            <input
              type="text"
              value={form.name}
              onChange={update("name")}
              placeholder="Your full name"
              maxLength={100}
              className={inputBase}
              aria-invalid={!!errors.name}
            />
            {errors.name && <p className="text-destructive text-xs mt-1.5">{errors.name}</p>}
          </div>

          <div>
            <label className="block font-body text-xs uppercase tracking-wider text-muted-foreground mb-2">
              Phone
            </label>
            <input
              type="tel"
              value={form.phone}
              onChange={update("phone")}
              placeholder="Your contact number"
              maxLength={30}
              className={inputBase}
              aria-invalid={!!errors.phone}
            />
            {errors.phone && <p className="text-destructive text-xs mt-1.5">{errors.phone}</p>}
          </div>
        </div>

        <div>
          <label className="block font-body text-xs uppercase tracking-wider text-muted-foreground mb-2">
            Email
          </label>
          <input
            type="email"
            value={form.email}
            onChange={update("email")}
            placeholder="you@example.com"
            maxLength={255}
            className={inputBase}
            aria-invalid={!!errors.email}
          />
          {errors.email && <p className="text-destructive text-xs mt-1.5">{errors.email}</p>}
        </div>

        <div>
          <label className="block font-body text-xs uppercase tracking-wider text-muted-foreground mb-2">
            Service
          </label>
          <select value={form.service} onChange={update("service")} className={inputBase}>
            <option value="">Select a service (optional)</option>
            {SERVICES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block font-body text-xs uppercase tracking-wider text-muted-foreground mb-2">
            Message
          </label>
          <textarea
            value={form.message}
            onChange={update("message")}
            placeholder="Tell us what you need — preferred date, style, special requests…"
            rows={5}
            maxLength={2000}
            className={`${inputBase} resize-none`}
            aria-invalid={!!errors.message}
          />
          {errors.message && <p className="text-destructive text-xs mt-1.5">{errors.message}</p>}
        </div>

        {/* hCaptcha */}
        <div className="flex flex-col items-center gap-2">
          <div ref={captchaContainerRef} />
          {captchaError && (
            <p
              role="alert"
              className="text-destructive text-xs text-center max-w-sm leading-relaxed"
            >
              {captchaError}
            </p>
          )}
        </div>

        <button
          type="submit"
          disabled={submitting || !captchaToken}
          className="btn-primary w-full disabled:opacity-60 disabled:cursor-not-allowed"
        >
          {submitting ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" /> Sending…
            </>
          ) : (
            <>
              <Send className="w-4 h-4" /> Send Message
            </>
          )}
        </button>

        <p className="text-center text-[11px] text-muted-foreground/70 leading-relaxed">
          Protected by hCaptcha. We typically reply within a few hours during opening times.
        </p>
      </form>
    </ScrollReveal>
  );
};

export default ContactForm;
