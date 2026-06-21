const KEY = "os-notifications-enabled";
const LOOP_KEY = "pending-loop-interval-seconds";

export const getOsNotificationsEnabled = (): boolean => {
  if (typeof window === "undefined") return true;
  const v = localStorage.getItem(KEY);
  return v === null ? true : v === "true";
};

export const setOsNotificationsEnabled = (enabled: boolean): void => {
  if (typeof window === "undefined") return;
  localStorage.setItem(KEY, String(enabled));
};

export type LoopInterval = 15 | 30 | 60 | 120;

export const LOOP_INTERVAL_OPTIONS: { value: LoopInterval; label: string }[] = [
  { value: 15, label: "Every 15 seconds" },
  { value: 30, label: "Every 30 seconds" },
  { value: 60, label: "Every 1 minute" },
  { value: 120, label: "Every 2 minutes" },
];

export const getLoopIntervalSeconds = (): LoopInterval => {
  if (typeof window === "undefined") return 30;
  const v = Number(localStorage.getItem(LOOP_KEY));
  return ([15, 30, 60, 120] as LoopInterval[]).includes(v as LoopInterval) ? (v as LoopInterval) : 30;
};

export const setLoopIntervalSeconds = (seconds: LoopInterval): void => {
  if (typeof window === "undefined") return;
  localStorage.setItem(LOOP_KEY, String(seconds));
  // Notify same-tab listeners (storage event only fires across tabs)
  window.dispatchEvent(new CustomEvent("pending-loop-interval-changed", { detail: seconds }));
};

const SNOOZE_KEY = "pending-loop-snooze-until";

export const getSnoozeUntil = (): number => {
  if (typeof window === "undefined") return 0;
  const v = Number(localStorage.getItem(SNOOZE_KEY));
  return Number.isFinite(v) ? v : 0;
};

export const snoozeLoopFor = (minutes: number): number => {
  const until = Date.now() + minutes * 60 * 1000;
  if (typeof window !== "undefined") {
    localStorage.setItem(SNOOZE_KEY, String(until));
    window.dispatchEvent(new CustomEvent("pending-loop-snooze-changed", { detail: until }));
  }
  return until;
};

export const clearSnooze = (): void => {
  if (typeof window === "undefined") return;
  localStorage.removeItem(SNOOZE_KEY);
  window.dispatchEvent(new CustomEvent("pending-loop-snooze-changed", { detail: 0 }));
};

