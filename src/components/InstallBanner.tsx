import { useState, useEffect } from "react";
import { Download, X } from "lucide-react";
import { Link } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";

const InstallBanner = () => {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const isStandalone = window.matchMedia("(display-mode: standalone)").matches;
    if (!isStandalone) {
      const timer = setTimeout(() => setVisible(true), 3000);
      return () => clearTimeout(timer);
    }
  }, []);

  const dismiss = () => {
    setVisible(false);
  };

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ y: 100, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 100, opacity: 0 }}
          transition={{ type: "spring", damping: 25, stiffness: 300 }}
          data-testid="install-banner"
          className="fixed bottom-24 left-4 right-4 z-50 md:bottom-6 md:left-auto md:right-6 md:max-w-sm"
        >
          <div className="bg-card border border-border rounded-xl p-4 shadow-[var(--shadow-lg)] relative overflow-hidden">
            {/* Gold accent bar */}
            <div className="absolute top-0 left-0 right-0 h-1 bg-[image:var(--gradient-gold)]" />

            <button
              onClick={dismiss}
              className="absolute top-3 right-3 text-muted-foreground hover:text-foreground transition-colors"
              aria-label="Dismiss"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-[image:var(--gradient-gold)] rounded-xl flex items-center justify-center shrink-0">
                <Download className="w-6 h-6 text-primary-foreground" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-display text-sm font-semibold text-foreground">
                  Get the App
                </p>
                <p className="font-body text-xs text-muted-foreground mt-0.5">
                  Install Barber Smart for quick booking access
                </p>
              </div>
            </div>

            <Link
              to="/install"
              onClick={dismiss}
              className="mt-3 w-full inline-flex items-center justify-center gap-2 bg-[image:var(--gradient-gold)] text-primary-foreground px-4 py-2.5 font-body text-xs font-bold tracking-widest uppercase rounded-lg hover:opacity-90 transition-opacity"
            >
              <Download className="w-4 h-4" />
              Install Now
            </Link>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default InstallBanner;
