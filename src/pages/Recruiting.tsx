import { useState } from "react";
import { Globe, Sparkles, ArrowRight, Scissors, Star, Trophy, Users, MapPin, Phone, Mail, CheckCircle2, Loader2, Car } from "lucide-react";
import { z } from "zod";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import BarberMembershipPanel from "@/components/BarberMembershipPanel";

const benefits = [
  { icon: Trophy, title: "Elite clientele", desc: "Serve footballers, musicians, and high-profile professionals worldwide." },
  { icon: Globe, title: "Global network", desc: "Join a recognised brand expanding across the UK and internationally." },
  { icon: Star, title: "Premium rates", desc: "Top-tier pay per appointment or job, with flexible hours." },
  { icon: Users, title: "Full support", desc: "Built-in booking platform, profile spotlight, and steady referrals." },
];

const barberRequirements = [
  "Minimum 3 years professional barbering experience",
  "Mastery of African, Caribbean & European hair textures",
  "Skin fades, line-ups, scissor work, and beard sculpting",
  "Own quality tooling and PPE",
  "Punctual, presentable, and discreet around high-profile clients",
  "Right to work in your country of operation",
];

const driverRequirements = [
  "Valid full driving licence (clean preferred)",
  "Minimum 2 years professional or private-hire driving experience",
  "Smart, well-presented vehicle (or willingness to use ours)",
  "Excellent local route knowledge & punctuality",
  "Discreet, professional manner with VIP clients",
  "Right to work in your country of operation",
];

// Allow either +44 international or 07 UK mobile; allow spaces/dashes
const phoneRegex = /^(?:\+?\d[\d\s\-()]{6,30}\d)$/;
const urlOrHandleRegex = /^(?:https?:\/\/|@|www\.)?[a-zA-Z0-9._\-/:?=&#%@]{2,500}$/;

type Role = "barber" | "driver";

const applicationSchema = z.object({
  role: z.enum(["barber", "driver"], { required_error: "Please choose a role" }),
  name: z.string().trim().min(2, "Please enter your full name").max(120, "Name is too long"),
  email: z.string().trim().email("Enter a valid email address").max(255, "Email is too long"),
  phone: z
    .string()
    .trim()
    .min(7, "Enter a valid phone number")
    .max(32, "Phone number is too long")
    .regex(phoneRegex, "Use digits, spaces and +, e.g. +44 7852 180017"),
  city: z.string().trim().max(100, "City is too long").optional().or(z.literal("")),
  country: z.string().trim().max(100, "Country is too long").optional().or(z.literal("")),
  timezone: z.string().trim().max(60, "Keep timezone under 60 characters").optional().or(z.literal("")),
  travelAvailability: z.enum(["local", "regional", "national", "international", "relocate"]).optional(),
  experience: z
    .string()
    .min(1, "Years of experience is required")
    .refine((v) => /^\d+$/.test(v), "Enter a whole number")
    .refine((v) => Number(v) >= 0 && Number(v) <= 80, "Must be between 0 and 80"),
  specialties: z.string().trim().max(500, "Keep under 500 characters").optional().or(z.literal("")),
  portfolio: z
    .string()
    .trim()
    .max(500, "Link is too long")
    .optional()
    .or(z.literal(""))
    .refine((v) => !v || urlOrHandleRegex.test(v), "Enter a valid URL or @handle"),
  bio: z
    .string()
    .trim()
    .min(40, "Tell us a little more about your work (40+ characters)")
    .max(4000, "Keep your bio under 4000 characters"),
});

type FormState = z.input<typeof applicationSchema>;
type FormErrors = Partial<Record<keyof FormState, string>>;

const initialForm: FormState = {
  role: "barber",
  name: "",
  email: "",
  phone: "",
  city: "",
  country: "United Kingdom",
  timezone: "",
  travelAvailability: undefined,
  experience: "",
  specialties: "",
  portfolio: "",
  bio: "",
};

const Recruiting = () => {
  const [form, setForm] = useState<FormState>(initialForm);
  const [errors, setErrors] = useState<FormErrors>({});
  const [touched, setTouched] = useState<Partial<Record<keyof FormState, boolean>>>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [submittedName, setSubmittedName] = useState("");

  const validateField = (key: keyof FormState, value: string) => {
    const next = { ...form, [key]: value };
    const result = applicationSchema.safeParse(next);
    setErrors((prev) => {
      const updated = { ...prev };
      if (result.success) {
        delete updated[key];
      } else {
        const fieldIssue = result.error.issues.find((i) => i.path[0] === key);
        if (fieldIssue) updated[key] = fieldIssue.message;
        else delete updated[key];
      }
      return updated;
    });
  };

  const update = (k: keyof FormState) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const value = e.target.value;
    setForm((f) => ({ ...f, [k]: value }));
    if (touched[k]) validateField(k, value);
  };

  const handleBlur = (k: keyof FormState) => () => {
    setTouched((t) => ({ ...t, [k]: true }));
    validateField(k, (form[k] as string) || "");
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const result = applicationSchema.safeParse(form);
    if (!result.success) {
      const fieldErrors: FormErrors = {};
      result.error.issues.forEach((issue) => {
        const key = issue.path[0] as keyof FormState;
        if (key && !fieldErrors[key]) fieldErrors[key] = issue.message;
      });
      setErrors(fieldErrors);
      setTouched({
        name: true, email: true, phone: true, city: true, country: true,
        experience: true, specialties: true, portfolio: true, bio: true,
      });
      toast.error("Please fix the highlighted fields and try again.");
      // Scroll to first error
      const firstKey = Object.keys(fieldErrors)[0];
      if (firstKey) {
        const el = document.getElementById(`r-${firstKey}`);
        el?.scrollIntoView({ behavior: "smooth", block: "center" });
        el?.focus({ preventScroll: true });
      }
      return;
    }

    const data = result.data;
    setSubmitting(true);
    try {
      const { data: inserted, error } = await supabase
        .from("recruiting_applications")
        .insert({
          role: data.role,
          name: data.name,
          email: data.email,
          phone: data.phone,
          city: data.city || null,
          country: data.country || null,
          timezone: data.timezone || null,
          travel_availability: data.travelAvailability || null,
          experience_years: Number(data.experience),
          specialties: data.specialties || null,
          portfolio: data.portfolio || null,
          bio: data.bio,
        } as any)
        .select("id")
        .single();

      if (error) throw error;

      // Fire-and-forget email notification (works once email infra is set up)
      supabase.functions
        .invoke("notify-recruiting-application", {
          body: { applicationId: inserted?.id, ...data, experience_years: Number(data.experience) },
        })
        .catch(() => { /* non-blocking */ });

      setSubmittedName(data.name.split(" ")[0] || "barber");
      setSubmitted(true);
      setForm(initialForm);
      setErrors({});
      setTouched({});
      toast.success("Application received — our team will be in touch.");
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err: any) {
      console.error("Recruiting submit failed", err);
      toast.error(err?.message || "Could not submit. Please try again or call us.");
    } finally {
      setSubmitting(false);
    }
  };

  const fieldError = (k: keyof FormState) => (touched[k] || errors[k]) ? errors[k] : undefined;

  const inputClass = (k: keyof FormState) =>
    `mt-1.5 ${fieldError(k) ? "border-destructive focus-visible:ring-destructive" : ""}`;

  const ErrorText = ({ k }: { k: keyof FormState }) => {
    const msg = fieldError(k);
    if (!msg) return null;
    return (
      <p id={`r-${k}-error`} className="mt-1.5 text-xs text-destructive flex items-start gap-1">
        <span aria-hidden>•</span> {msg}
      </p>
    );
  };

  return (
    <div className="min-h-[100svh] bg-background">
      <Navbar />

      {/* Hero */}
      <section className="relative pt-nav pb-16 sm:pb-20 px-5 sm:px-6 overflow-hidden">
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute top-0 left-1/4 w-72 sm:w-96 h-72 sm:h-96 rounded-full bg-primary/10 blur-3xl" />
          <div className="absolute bottom-0 right-1/4 w-72 sm:w-96 h-72 sm:h-96 rounded-full bg-primary/5 blur-3xl" />
        </div>

        <div className="container mx-auto max-w-5xl relative text-center">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-primary/10 border border-primary/20 text-primary text-[10px] sm:text-xs uppercase tracking-[0.25em] mb-6">
            <Globe className="w-3.5 h-3.5" /> Worldwide recruitment open
          </div>

          <h1 className="font-display font-bold mb-5 sm:mb-6 leading-[1.05] text-[clamp(2.25rem,7vw,5rem)]">
            We're recruiting <span className="text-gradient-gold italic">world-class</span> barbers & drivers
          </h1>

          <p className="text-foreground/75 max-w-2xl mx-auto mb-8 sm:mb-10 leading-relaxed text-[clamp(0.95rem,2vw,1.125rem)]">
            Barber Smart Official is hand-picking celebrity barbers and elite chauffeurs to join our worldwide network — serving footballers, artists, and the world's most discerning gentlemen.
          </p>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3 sm:gap-4 max-w-md sm:max-w-none mx-auto">
            <a href="#apply" className="btn-primary inline-flex items-center justify-center gap-2 min-h-11">
              <Sparkles className="w-4 h-4" />
              Apply now
              <ArrowRight className="w-4 h-4" />
            </a>
            <a href="#apply" className="btn-outline inline-flex items-center justify-center gap-2 min-h-11">
              <Phone className="w-4 h-4" />
              Message recruiting in-app
            </a>
          </div>
        </div>
      </section>

      {/* Benefits */}
      <section className="py-14 sm:py-20 px-5 sm:px-6 bg-card/30 border-y border-border">
        <div className="container mx-auto max-w-6xl">
          <div className="text-center mb-10 sm:mb-14">
            <h2 className="font-display font-bold mb-3 text-[clamp(1.75rem,4.5vw,2.75rem)]">Why join Barber Smart</h2>
            <p className="text-muted-foreground max-w-2xl mx-auto text-[clamp(0.9rem,1.8vw,1rem)]">
              A premium platform built around the craft, the clients, and your career.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
            {benefits.map((b) => (
              <div key={b.title} className="card-premium p-6 text-center">
                <div className="w-12 h-12 rounded-xl bg-primary/10 text-primary inline-flex items-center justify-center mb-4">
                  <b.icon className="w-6 h-6" />
                </div>
                <h3 className="font-display text-xl mb-2">{b.title}</h3>
                <p className="text-muted-foreground text-sm leading-relaxed">{b.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Requirements */}
      <section className="py-14 sm:py-20 px-5 sm:px-6">
        <div className="container mx-auto max-w-5xl">
          <div className="text-center mb-10">
            <h2 className="font-display font-bold mb-3 text-[clamp(1.75rem,4.5vw,2.75rem)]">What we look for</h2>
            <p className="text-muted-foreground text-[clamp(0.9rem,1.8vw,1rem)]">
              We only onboard people who consistently deliver elite-level service.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="card-premium p-6">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 rounded-lg bg-primary/10 text-primary inline-flex items-center justify-center">
                  <Scissors className="w-5 h-5" />
                </div>
                <h3 className="font-display text-xl">Smarter Barber</h3>
              </div>
              <ul className="space-y-2.5">
                {barberRequirements.map((r) => (
                  <li key={r} className="flex items-start gap-3">
                    <CheckCircle2 className="w-5 h-5 text-primary shrink-0 mt-0.5" />
                    <span className="text-sm sm:text-base leading-snug">{r}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="card-premium p-6">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 rounded-lg bg-primary/10 text-primary inline-flex items-center justify-center">
                  <Car className="w-5 h-5" />
                </div>
                <h3 className="font-display text-xl">Drivers</h3>
              </div>
              <ul className="space-y-2.5">
                {driverRequirements.map((r) => (
                  <li key={r} className="flex items-start gap-3">
                    <CheckCircle2 className="w-5 h-5 text-primary shrink-0 mt-0.5" />
                    <span className="text-sm sm:text-base leading-snug">{r}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* Barber Subscription Fee */}
      <section id="membership" className="py-14 sm:py-20 px-5 sm:px-6 scroll-mt-24">
        <div className="container mx-auto max-w-5xl">
          <div className="text-center mb-8 sm:mb-10">
            <h2 className="font-display font-bold mb-3 text-[clamp(1.75rem,4.5vw,2.75rem)]">Barber Subscription Fee</h2>
            <p className="text-muted-foreground text-[clamp(0.9rem,1.8vw,1rem)] max-w-2xl mx-auto">
              Lock in your spot on the network. Subscribe now and apply below — we'll match approved barbers to elite clients.
            </p>
          </div>
          <BarberMembershipPanel />
        </div>
      </section>

      {/* Application form */}
      <section id="apply" className="py-14 sm:py-20 px-5 sm:px-6 bg-card/30 border-t border-border scroll-mt-24">
        <div className="container mx-auto max-w-3xl">
          <div className="text-center mb-8 sm:mb-10">
            <h2 className="font-display font-bold mb-3 text-[clamp(1.75rem,4.5vw,2.75rem)]">Apply to join</h2>
            <p className="text-muted-foreground text-[clamp(0.9rem,1.8vw,1rem)]">
              Tell us about your craft. Successful applicants are contacted within 7 days.
            </p>
          </div>

          {submitted ? (
            <div className="card-premium p-8 text-center">
              <CheckCircle2 className="w-12 h-12 text-primary mx-auto mb-4" />
              <h3 className="font-display text-2xl mb-2">Application received</h3>
              <p className="text-muted-foreground mb-6">
                Thanks {submittedName} — our recruiting team will review your details and be in touch shortly.
              </p>
              <Button onClick={() => setSubmitted(false)} variant="outline">
                Submit another application
              </Button>
            </div>
          ) : (
            <form onSubmit={submit} noValidate className="card-premium p-5 sm:p-8 space-y-5">
              <div>
                <Label>I'm applying as <span className="text-destructive">*</span></Label>
                <div className="grid grid-cols-2 gap-3 mt-1.5">
                  {([
                    { value: "barber", label: "Barber", Icon: Scissors },
                    { value: "driver", label: "Driver", Icon: Car },
                  ] as const).map(({ value, label, Icon }) => {
                    const active = form.role === value;
                    return (
                      <button
                        key={value}
                        type="button"
                        onClick={() => setForm((f) => ({ ...f, role: value }))}
                        className={`flex items-center justify-center gap-2 min-h-11 rounded-lg border transition ${
                          active
                            ? "border-primary bg-primary/10 text-primary"
                            : "border-border bg-card hover:border-primary/40"
                        }`}
                        aria-pressed={active}
                      >
                        <Icon className="w-4 h-4" /> {label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="r-name">Full name <span className="text-destructive">*</span></Label>
                  <Input id="r-name" value={form.name} onChange={update("name")} onBlur={handleBlur("name")}
                    aria-invalid={!!fieldError("name")} aria-describedby={fieldError("name") ? "r-name-error" : undefined}
                    className={inputClass("name")} autoComplete="name" />
                  <ErrorText k="name" />
                </div>
                <div>
                  <Label htmlFor="r-email">Email <span className="text-destructive">*</span></Label>
                  <Input id="r-email" type="email" value={form.email} onChange={update("email")} onBlur={handleBlur("email")}
                    aria-invalid={!!fieldError("email")} aria-describedby={fieldError("email") ? "r-email-error" : undefined}
                    className={inputClass("email")} autoComplete="email" />
                  <ErrorText k="email" />
                </div>
                <div>
                  <Label htmlFor="r-phone">Phone <span className="text-destructive">*</span></Label>
                  <Input id="r-phone" type="tel" placeholder="+44 7852 180017" value={form.phone} onChange={update("phone")} onBlur={handleBlur("phone")}
                    aria-invalid={!!fieldError("phone")} aria-describedby={fieldError("phone") ? "r-phone-error" : undefined}
                    className={inputClass("phone")} autoComplete="tel" />
                  <ErrorText k="phone" />
                </div>
                <div>
                  <Label htmlFor="r-city">City</Label>
                  <Input id="r-city" value={form.city} onChange={update("city")} onBlur={handleBlur("city")}
                    aria-invalid={!!fieldError("city")} className={inputClass("city")} autoComplete="address-level2" />
                  <ErrorText k="city" />
                </div>
                <div>
                  <Label htmlFor="r-country">Country</Label>
                  <Input id="r-country" value={form.country} onChange={update("country")} onBlur={handleBlur("country")}
                    aria-invalid={!!fieldError("country")} className={inputClass("country")} autoComplete="country-name" />
                  <ErrorText k="country" />
                </div>
                <div>
                  <Label htmlFor="r-experience">Years of experience <span className="text-destructive">*</span></Label>
                  <Input id="r-experience" type="number" min={0} max={80} inputMode="numeric"
                    value={form.experience} onChange={update("experience")} onBlur={handleBlur("experience")}
                    aria-invalid={!!fieldError("experience")} aria-describedby={fieldError("experience") ? "r-experience-error" : undefined}
                    className={inputClass("experience")} />
                  <ErrorText k="experience" />
                </div>
                <div>
                  <Label htmlFor="r-timezone">Timezone</Label>
                  <Input id="r-timezone" placeholder="e.g. GMT, EST, GMT+4"
                    value={form.timezone} onChange={update("timezone")} onBlur={handleBlur("timezone")}
                    aria-invalid={!!fieldError("timezone")} className={inputClass("timezone")} />
                  <ErrorText k="timezone" />
                </div>
                <div>
                  <Label htmlFor="r-travel">Travel availability</Label>
                  <select
                    id="r-travel"
                    value={form.travelAvailability ?? ""}
                    onChange={(e) => {
                      const v = e.target.value as FormState["travelAvailability"] | "";
                      setForm((f) => ({ ...f, travelAvailability: v || undefined }));
                    }}
                    className="mt-1.5 w-full h-10 rounded-md border border-input bg-background px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <option value="">Select…</option>
                    <option value="local">Local only</option>
                    <option value="regional">Regional (in-country)</option>
                    <option value="national">Nationwide</option>
                    <option value="international">International</option>
                    <option value="relocate">Willing to relocate</option>
                  </select>
                </div>
              </div>


              <div>
                <Label htmlFor="r-specialties">Specialties</Label>
                <Input id="r-specialties" placeholder="Skin fades, line-ups, braids, beard sculpting…"
                  value={form.specialties} onChange={update("specialties")} onBlur={handleBlur("specialties")}
                  aria-invalid={!!fieldError("specialties")} className={inputClass("specialties")} />
                <ErrorText k="specialties" />
              </div>

              <div>
                <Label htmlFor="r-portfolio">Portfolio link (Instagram / website)</Label>
                <Input id="r-portfolio" placeholder="https://instagram.com/…"
                  value={form.portfolio} onChange={update("portfolio")} onBlur={handleBlur("portfolio")}
                  aria-invalid={!!fieldError("portfolio")} className={inputClass("portfolio")} autoComplete="url" />
                <ErrorText k="portfolio" />
              </div>

              <div>
                <Label htmlFor="r-bio">Tell us about your work <span className="text-destructive">*</span></Label>
                <Textarea id="r-bio" rows={5} value={form.bio} onChange={update("bio")} onBlur={handleBlur("bio")}
                  aria-invalid={!!fieldError("bio")} aria-describedby={fieldError("bio") ? "r-bio-error" : undefined}
                  className={inputClass("bio")}
                  placeholder="Notable clients, awards, what makes your work elite…" />
                <div className="flex items-center justify-between mt-1.5">
                  <ErrorText k="bio" />
                  <span className={`text-xs ml-auto ${form.bio.length > 4000 ? "text-destructive" : "text-muted-foreground"}`}>
                    {form.bio.length}/4000
                  </span>
                </div>
              </div>

              <Button type="submit" disabled={submitting}
                className="w-full min-h-11 bg-gradient-gold text-primary-foreground hover:opacity-90 disabled:opacity-70">
                {submitting ? (<><Loader2 className="w-4 h-4 animate-spin mr-2" /> Submitting…</>) : "Submit application"}
              </Button>

              <p className="text-xs text-muted-foreground text-center flex items-center justify-center gap-2">
                <Mail className="w-3.5 h-3.5" /> Prefer email? Send your CV to <a href="mailto:bsmarter931@gmail.com" className="underline hover:text-primary">bsmarter931@gmail.com</a>
              </p>
            </form>
          )}
        </div>
      </section>

      {/* Contact strip */}
      <section className="py-12 px-5 sm:px-6">
        <div className="container mx-auto max-w-4xl text-center">
          <div className="inline-flex flex-wrap items-center justify-center gap-3 text-muted-foreground text-sm">
            <span className="inline-flex items-center gap-2"><MapPin className="w-4 h-4 text-primary" /> Recruiting UK-wide & worldwide</span>
            <span className="hidden sm:inline">·</span>
            <a href="#apply" className="inline-flex items-center gap-2 hover:text-primary"><Phone className="w-4 h-4" /> Apply in-app</a>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
};

export default Recruiting;
