import { useEffect, useRef, useState } from "react";
import { getAlertTone, playFullAlert } from "@/hooks/useAlertTone";
import { getLoopIntervalSeconds, getSnoozeUntil } from "@/lib/notificationPrefs";

/**
 * Plays the alert tone every N seconds while there are pending bookings.
 * - Desktop only (skipped on mobile/touch devices)
 * - Pauses while the dashboard tab is focused & visible — only plays when
 *   the tab is in the background or the window is unfocused.
 * - Interval is configurable via Settings (15s / 30s / 60s / 2min).
 */
export const usePendingLoop = (pendingCount: number) => {
  const audioCtxRef = useRef<AudioContext | null>(null);
  const intervalRef = useRef<number | null>(null);
  const [intervalSec, setIntervalSec] = useState<number>(getLoopIntervalSeconds());

  // React to settings changes (same tab)
  useEffect(() => {
    const onChange = (e: Event) => {
      const detail = (e as CustomEvent<number>).detail;
      if (typeof detail === "number") setIntervalSec(detail);
      else setIntervalSec(getLoopIntervalSeconds());
    };
    const onStorage = () => setIntervalSec(getLoopIntervalSeconds());
    window.addEventListener("pending-loop-interval-changed", onChange);
    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener("pending-loop-interval-changed", onChange);
      window.removeEventListener("storage", onStorage);
    };
  }, []);

  useEffect(() => {
    const isMobile =
      typeof window !== "undefined" &&
      (window.matchMedia("(pointer: coarse)").matches ||
        /Mobi|Android|iPhone|iPad|iPod/i.test(navigator.userAgent));

    const clear = () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    };

    if (isMobile || pendingCount <= 0) {
      clear();
      return;
    }

    const isTabActive = () => document.visibilityState === "visible" && document.hasFocus();

    const playLoop = () => {
      // Only play when tab is in background / unfocused
      if (isTabActive()) return;
      // Respect snooze
      if (Date.now() < getSnoozeUntil()) return;
      try {
        if (!audioCtxRef.current) audioCtxRef.current = new AudioContext();
        if (audioCtxRef.current.state === "suspended") audioCtxRef.current.resume();
        playFullAlert(getAlertTone(), audioCtxRef.current);
      } catch (e) {
        console.warn("Pending loop sound failed:", e);
      }
    };

    intervalRef.current = window.setInterval(playLoop, intervalSec * 1000);

    return clear;
  }, [pendingCount, intervalSec]);
};
