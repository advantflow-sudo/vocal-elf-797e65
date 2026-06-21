import { useState, useEffect } from "react";
import { Download, CheckCircle, Share, MoreVertical } from "lucide-react";

interface BeforeInstallPromptEvent extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

const Install = () => {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState(false);
  const [isIOS, setIsIOS] = useState(false);

  useEffect(() => {
    const ua = navigator.userAgent;
    setIsIOS(/iPad|iPhone|iPod/.test(ua));

    if (window.matchMedia("(display-mode: standalone)").matches) {
      setIsInstalled(true);
    }

    const handler = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    window.addEventListener("beforeinstallprompt", handler);
    return () => window.removeEventListener("beforeinstallprompt", handler);
  }, []);

  const handleInstall = async () => {
    if (!deferredPrompt) return;
    await deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === "accepted") setIsInstalled(true);
    setDeferredPrompt(null);
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center px-4">
      <div className="max-w-md w-full text-center space-y-8">
        <div className="w-24 h-24 mx-auto bg-gradient-gold rounded-2xl flex items-center justify-center">
          <span className="font-display text-3xl font-bold text-primary-foreground">BS</span>
        </div>

        <div>
          <h1 className="font-display text-3xl font-bold text-foreground mb-3">
            Install Barber Smart
          </h1>
          <p className="font-body text-muted-foreground">
            Get quick access to booking, services & more — right from your home screen.
          </p>
        </div>

        {isInstalled ? (
          <div className="flex flex-col items-center gap-3 text-primary">
            <CheckCircle className="w-12 h-12" />
            <p className="font-body font-semibold">App installed! Open it from your home screen.</p>
          </div>
        ) : deferredPrompt ? (
          <button
            onClick={handleInstall}
            className="w-full inline-flex items-center justify-center gap-3 bg-gradient-gold text-primary-foreground px-8 py-4 font-body text-sm font-bold tracking-widest uppercase hover:opacity-90 transition-opacity"
          >
            <Download className="w-5 h-5" />
            Install App
          </button>
        ) : isIOS ? (
          <div className="bg-card border border-border p-6 text-left space-y-4">
            <p className="font-body text-foreground font-semibold text-center">How to install on iPhone:</p>
            <div className="flex items-start gap-3">
              <Share className="w-5 h-5 text-primary flex-shrink-0 mt-0.5" />
              <p className="font-body text-muted-foreground text-sm">
                Tap the <strong className="text-foreground">Share</strong> button in Safari's toolbar
              </p>
            </div>
            <div className="flex items-start gap-3">
              <Download className="w-5 h-5 text-primary flex-shrink-0 mt-0.5" />
              <p className="font-body text-muted-foreground text-sm">
                Scroll down and tap <strong className="text-foreground">"Add to Home Screen"</strong>
              </p>
            </div>
          </div>
        ) : (
          <div className="bg-card border border-border p-6 text-left space-y-4">
            <p className="font-body text-foreground font-semibold text-center">How to install:</p>
            <div className="flex items-start gap-3">
              <MoreVertical className="w-5 h-5 text-primary flex-shrink-0 mt-0.5" />
              <p className="font-body text-muted-foreground text-sm">
                Tap the <strong className="text-foreground">menu</strong> (⋮) in your browser
              </p>
            </div>
            <div className="flex items-start gap-3">
              <Download className="w-5 h-5 text-primary flex-shrink-0 mt-0.5" />
              <p className="font-body text-muted-foreground text-sm">
                Tap <strong className="text-foreground">"Install app"</strong> or <strong className="text-foreground">"Add to Home Screen"</strong>
              </p>
            </div>
          </div>
        )}

        <a
          href="/"
          className="inline-block font-body text-sm text-muted-foreground hover:text-primary transition-colors underline underline-offset-4"
        >
          Back to website
        </a>
      </div>
    </div>
  );
};

export default Install;
