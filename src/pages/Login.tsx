import { useState, useEffect } from "react";
import { useAuth } from "@/hooks/useAuth";
import { lovable } from "@/integrations/lovable/index";
import { supabase } from "@/integrations/supabase/client";
import { useNavigate } from "react-router-dom";
import { Mail, Loader2, UserPlus, Bug, X } from "lucide-react";
import { readAuthDiag, clearAuthDiag, type AuthDiagEntry } from "@/lib/authDiag";

const Login = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [isSignUp, setIsSignUp] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [diagOpen, setDiagOpen] = useState(false);
  const [diag, setDiag] = useState<AuthDiagEntry[]>([]);

  useEffect(() => {
    setDiag(readAuthDiag());
    const id = setInterval(() => setDiag(readAuthDiag()), 1500);
    return () => clearInterval(id);
  }, []);

  // Redirect if already logged in
  if (user) {
    navigate("/dashboard");
    return null;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setMessage("");
    setLoading(true);

    if (isSignUp) {
      const { error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          emailRedirectTo: `${window.location.origin}/dashboard`,
          data: { full_name: fullName },
        },
      });
      if (error) setError(error.message);
      else setMessage("Check your email to confirm your account!");
    } else {
      const { error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });
      if (error) setError(error.message);
    }
    setLoading(false);
  };

  const handleGoogleSignIn = async () => {
    setError("");
    setGoogleLoading(true);
    const { error } = await lovable.auth.signInWithOAuth("google", {
      redirect_uri: window.location.origin,
      extraParams: { prompt: "select_account" },
    });
    if (error) {
      setError(error instanceof Error ? error.message : String(error));
      setGoogleLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center px-4">
      <div className="max-w-md w-full">
        <div className="text-center mb-8">
          <div className="w-16 h-16 mx-auto bg-gradient-gold rounded-xl flex items-center justify-center mb-4">
            <span className="font-display text-2xl font-bold text-primary-foreground">BS</span>
          </div>
          <h1 className="font-display text-3xl font-bold text-foreground">{isSignUp ? "Create Account" : "Dashboard Login"}</h1>
          <p className="font-body text-muted-foreground mt-2">{isSignUp ? "Sign up to get started" : "Sign in to manage your business"}</p>
        </div>

        <div className="bg-card border border-border p-8 space-y-6">
          {/* Google Sign In */}
          <button
            onClick={handleGoogleSignIn}
            disabled={googleLoading}
            className="w-full flex items-center justify-center gap-3 bg-background border border-border py-3 px-4 font-body text-sm font-medium text-foreground hover:bg-muted/50 transition-all disabled:opacity-50"
          >
            {googleLoading ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : (
              <svg className="w-5 h-5" viewBox="0 0 24 24">
                <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z" />
                <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
                <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
              </svg>
            )}
            Continue with Google
          </button>

          <div className="relative">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-border" />
            </div>
            <div className="relative flex justify-center text-xs uppercase">
              <span className="bg-card px-2 text-muted-foreground font-body">or</span>
            </div>
          </div>

          {/* Email/Password Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            {isSignUp && (
              <div>
                <label className="font-body text-sm text-foreground block mb-1.5">Full Name</label>
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  required
                  className="w-full bg-input border border-border text-foreground px-4 py-3 font-body text-sm focus:outline-none focus:border-primary transition-colors"
                  placeholder="Your name"
                />
              </div>
            )}
            <div>
              <label className="font-body text-sm text-foreground block mb-1.5">Email</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="w-full bg-input border border-border text-foreground px-4 py-3 font-body text-sm focus:outline-none focus:border-primary transition-colors"
                placeholder="you@example.com"
              />
            </div>
            <div>
              <label className="font-body text-sm text-foreground block mb-1.5">Password</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                minLength={6}
                className="w-full bg-input border border-border text-foreground px-4 py-3 font-body text-sm focus:outline-none focus:border-primary transition-colors"
                placeholder="••••••••"
              />
            </div>

            {error && <p className="text-destructive text-sm font-body">{error}</p>}
            {message && <p className="text-primary text-sm font-body">{message}</p>}

            <button
              type="submit"
              disabled={loading}
              className="w-full flex items-center justify-center gap-2 bg-gradient-gold text-primary-foreground py-3 font-body text-sm font-bold tracking-widest uppercase hover:shadow-gold transition-all disabled:opacity-50"
            >
              {loading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : isSignUp ? (
                <UserPlus className="w-4 h-4" />
              ) : (
                <Mail className="w-4 h-4" />
              )}
              {loading ? "Please wait..." : isSignUp ? "Create Account" : "Sign In"}
            </button>
          </form>

          <p className="text-center font-body text-sm text-muted-foreground">
            {isSignUp ? "Already have an account?" : "Don't have an account?"}{" "}
            <button
              onClick={() => { setIsSignUp(!isSignUp); setError(""); setMessage(""); }}
              className="text-primary hover:underline underline-offset-4 font-medium"
            >
              {isSignUp ? "Sign In" : "Sign Up"}
            </button>
          </p>
        </div>

        <div className="text-center mt-6">
          <a href="/" className="font-body text-sm text-muted-foreground hover:text-primary transition-colors underline underline-offset-4">
            Back to website
          </a>
        </div>
      </div>

      {/* Auth diagnostic panel */}
      <button
        type="button"
        onClick={() => setDiagOpen((v) => !v)}
        className="fixed bottom-4 left-4 z-50 flex items-center gap-2 bg-card border border-border px-3 py-2 text-xs font-body text-muted-foreground hover:text-foreground shadow-sm"
        aria-label="Toggle auth diagnostics"
      >
        <Bug className="w-3.5 h-3.5" />
        Auth diagnostics {diag.length > 0 && <span className="text-primary">({diag.length})</span>}
      </button>
      {diagOpen && (
        <div className="fixed bottom-16 left-4 z-50 w-[min(92vw,420px)] max-h-[60vh] overflow-auto bg-card border border-border shadow-lg p-3 text-xs font-body">
          <div className="flex items-center justify-between mb-2">
            <span className="font-semibold text-foreground">Auth diagnostics</span>
            <div className="flex items-center gap-2">
              <button onClick={() => { clearAuthDiag(); setDiag([]); }} className="text-muted-foreground hover:text-destructive">Clear</button>
              <button onClick={() => setDiagOpen(false)} aria-label="Close"><X className="w-3.5 h-3.5" /></button>
            </div>
          </div>
          {diag.length === 0 ? (
            <p className="text-muted-foreground">No events recorded yet. Try signing in.</p>
          ) : (
            <ul className="space-y-2">
              {diag.map((e, i) => {
                const bad = e.event.includes("signout") || e.event.includes("fail") || (e.event === "role_check" && (e.details as any).found === false);
                return (
                  <li key={i} className="border-l-2 pl-2" style={{ borderColor: bad ? "hsl(var(--destructive))" : "hsl(var(--primary))" }}>
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-foreground">{e.event}</span>
                      <span className="text-muted-foreground">{new Date(e.ts).toLocaleTimeString()}</span>
                    </div>
                    <pre className="whitespace-pre-wrap break-all text-muted-foreground">{JSON.stringify(e.details, null, 0)}</pre>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}
    </div>
  );
};

export default Login;
