import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, Plus, ShieldCheck, CheckCircle2, Upload } from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { SERVICES } from "@/data/cutrunDrivers";
import { toast } from "sonner";

const CutRunBecomeDriver = () => {
  const [step, setStep] = useState(1);
  const [submitted, setSubmitted] = useState(false);

  // Step 1
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("+44 ");
  const [email, setEmail] = useState("");
  const [city, setCity] = useState("");

  // Step 2
  const [selected, setSelected] = useState<Record<string, boolean>>({});
  const [prices, setPrices] = useState<Record<string, string>>({});

  // Step 4
  const [dbsNum, setDbsNum] = useState("");

  const toggle = (s: string) => setSelected(p => ({ ...p, [s]: !p[s] }));

  const next = () => {
    if (step === 1 && (!name || !phone || !email || !city)) return toast.error("Please fill in all fields");
    if (step === 2 && !Object.values(selected).some(Boolean)) return toast.error("Choose at least one service");
    setStep(step + 1);
  };

  const submit = () => {
    if (!dbsNum) return toast.error("DBS certificate number is required");
    setSubmitted(true);
  };

  if (submitted) {
    return (
      <div className="min-h-screen bg-background flex flex-col">
        <Navbar />
        <main className="flex-1 pt-[calc(var(--nav-h)+1rem)] pb-24">
          <div className="container mx-auto px-4 max-w-md text-center pt-12">
            <div className="w-16 h-16 rounded-full bg-green-500/15 border border-green-500/30 mx-auto flex items-center justify-center">
              <CheckCircle2 className="w-8 h-8 text-green-400" />
            </div>
            <h1 className="font-display text-3xl mt-5">Application received</h1>
            <p className="text-muted-foreground mt-3">
              We'll review your DBS certificate and get back to you within 2–3 working days.
            </p>
            <Link to="/cutrun"><Button className="mt-6">Back to CutRun</Button></Link>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Navbar />
      <main className="flex-1 pt-[calc(var(--nav-h)+1rem)] pb-24">
        <div className="container mx-auto px-4 sm:px-6 max-w-2xl">
          <Link to="/cutrun" className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-primary mb-6">
            <ArrowLeft className="w-4 h-4" /> Back to CutRun
          </Link>
          <h1 className="font-display text-3xl sm:text-4xl">Become a CutRun Driver</h1>
          <p className="text-muted-foreground mt-2">Apply in 4 steps. We'll verify your details and onboard you within 2–3 working days.</p>

          <div className="flex gap-1.5 mt-6 mb-6">
            {[1, 2, 3, 4].map(s => (
              <div key={s} className={`flex-1 h-1 rounded-full ${s <= step ? "bg-primary" : "bg-muted"}`} />
            ))}
          </div>

          <div className="bg-card border border-border rounded-2xl p-6 sm:p-8">
            {step === 1 && (
              <div className="space-y-4">
                <h2 className="font-display text-xl">Personal Details</h2>
                <div>
                  <Label htmlFor="n">Full name</Label>
                  <Input id="n" value={name} onChange={e => setName(e.target.value)} placeholder="John Smith" />
                </div>
                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="p">Phone (+44)</Label>
                    <Input id="p" value={phone} onChange={e => setPhone(e.target.value)} placeholder="+44 7700 900123" />
                  </div>
                  <div>
                    <Label htmlFor="e">Email</Label>
                    <Input id="e" type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="you@example.com" />
                  </div>
                </div>
                <div>
                  <Label htmlFor="c">City / region</Label>
                  <Input id="c" value={city} onChange={e => setCity(e.target.value)} placeholder="Manchester" />
                </div>
                <Button className="w-full" onClick={next}>Continue</Button>
              </div>
            )}

            {step === 2 && (
              <div className="space-y-4">
                <h2 className="font-display text-xl">Services & Pricing</h2>
                <p className="text-sm text-muted-foreground">Select what you offer and set a price (GBP).</p>
                <div className="space-y-2">
                  {SERVICES.map(s => (
                    <div key={s} className="flex items-center gap-3 p-3 rounded-lg border border-border bg-secondary/40">
                      <Checkbox id={s} checked={!!selected[s]} onCheckedChange={() => toggle(s)} />
                      <Label htmlFor={s} className="flex-1 cursor-pointer">{s}</Label>
                      <div className="flex items-center gap-1">
                        <span className="text-muted-foreground text-sm">£</span>
                        <Input
                          type="number"
                          value={prices[s] || ""}
                          onChange={e => setPrices(p => ({ ...p, [s]: e.target.value }))}
                          disabled={!selected[s]}
                          className="w-20 h-9"
                          placeholder="0"
                        />
                      </div>
                    </div>
                  ))}
                </div>
                <div className="flex gap-2">
                  <Button variant="outline" className="flex-1" onClick={() => setStep(1)}>Back</Button>
                  <Button className="flex-1" onClick={next}>Continue</Button>
                </div>
              </div>
            )}

            {step === 3 && (
              <div className="space-y-4">
                <h2 className="font-display text-xl">Portfolio Upload</h2>
                <p className="text-sm text-muted-foreground">Add up to 6 photos of your best work.</p>
                <div className="grid grid-cols-3 gap-3">
                  {Array.from({ length: 6 }).map((_, i) => (
                    <button
                      key={i}
                      type="button"
                      className="aspect-square rounded-xl border-2 border-dashed border-border hover:border-primary/50 flex flex-col items-center justify-center text-muted-foreground hover:text-primary transition-colors"
                    >
                      <Plus className="w-6 h-6" />
                      <span className="text-[10px] mt-1 uppercase tracking-wider">Add photo</span>
                    </button>
                  ))}
                </div>
                <div className="flex gap-2">
                  <Button variant="outline" className="flex-1" onClick={() => setStep(2)}>Back</Button>
                  <Button className="flex-1" onClick={() => setStep(4)}>Continue</Button>
                </div>
              </div>
            )}

            {step === 4 && (
              <div className="space-y-4">
                <h2 className="font-display text-xl flex items-center gap-2"><ShieldCheck className="w-5 h-5 text-primary" /> DBS Check</h2>
                <div className="p-4 rounded-lg bg-primary/5 border border-primary/20 text-sm text-muted-foreground">
                  A DBS (Disclosure & Barring Service) check verifies you have no criminal record that would prevent
                  you from working in clients' homes. It's required for every CutRun driver to keep our customers safe.
                </div>
                <div>
                  <Label htmlFor="dbs">DBS certificate number</Label>
                  <Input id="dbs" value={dbsNum} onChange={e => setDbsNum(e.target.value)} placeholder="001234567890" />
                </div>
                <div>
                  <Label>Upload DBS certificate</Label>
                  <button type="button" className="mt-2 w-full p-6 rounded-xl border-2 border-dashed border-border hover:border-primary/50 flex flex-col items-center justify-center text-muted-foreground hover:text-primary transition-colors">
                    <Upload className="w-6 h-6" />
                    <span className="text-xs mt-2 uppercase tracking-wider">Upload document</span>
                  </button>
                </div>
                <div className="flex gap-2">
                  <Button variant="outline" className="flex-1" onClick={() => setStep(3)}>Back</Button>
                  <Button className="flex-1" onClick={submit}>Submit Application</Button>
                </div>
              </div>
            )}
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default CutRunBecomeDriver;
