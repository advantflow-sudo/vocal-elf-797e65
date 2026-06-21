const ALERT_TONE_KEY = "barber-smart-alert-tone";

export type AlertTone = "urgent" | "chime" | "bell" | "siren";

export const ALERT_TONES: { id: AlertTone; label: string; description: string }[] = [
  { id: "urgent", label: "Urgent Alarm", description: "Loud square-wave alarm — impossible to miss" },
  { id: "chime", label: "Rising Chime", description: "Bright ascending notes, clear but less aggressive" },
  { id: "bell", label: "Shop Bell", description: "Classic ding-dong doorbell tone" },
  { id: "siren", label: "Alert Siren", description: "Pulsing high-pitched siren" },
];

export const getAlertTone = (): AlertTone => {
  return (localStorage.getItem(ALERT_TONE_KEY) as AlertTone) || "urgent";
};

export const setAlertTone = (tone: AlertTone) => {
  localStorage.setItem(ALERT_TONE_KEY, tone);
};

export const playTonePreview = (tone: AlertTone) => {
  const ctx = new AudioContext();
  const master = ctx.createGain();
  master.connect(ctx.destination);
  master.gain.setValueAtTime(0.6, ctx.currentTime);
  master.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 1.5);

  const now = ctx.currentTime;

  switch (tone) {
    case "urgent": {
      const notes = [
        { freq: 880, start: 0, end: 0.2 },
        { freq: 1047, start: 0.12, end: 0.35 },
        { freq: 1319, start: 0.25, end: 0.5 },
        { freq: 1568, start: 0.4, end: 0.7 },
      ];
      notes.forEach(({ freq, start, end }) => {
        const osc = ctx.createOscillator();
        osc.type = "square";
        osc.frequency.setValueAtTime(freq, now + start);
        osc.connect(master);
        osc.start(now + start);
        osc.stop(now + end);
      });
      break;
    }
    case "chime": {
      [784, 988, 1319].forEach((freq, i) => {
        const osc = ctx.createOscillator();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(freq, now + i * 0.2);
        osc.connect(master);
        osc.start(now + i * 0.2);
        osc.stop(now + i * 0.2 + 0.4);
      });
      break;
    }
    case "bell": {
      [0, 0.5].forEach((offset) => {
        const osc = ctx.createOscillator();
        osc.type = "sine";
        osc.frequency.setValueAtTime(1200, now + offset);
        osc.frequency.exponentialRampToValueAtTime(600, now + offset + 0.5);
        osc.connect(master);
        osc.start(now + offset);
        osc.stop(now + offset + 0.6);
      });
      break;
    }
    case "siren": {
      const osc = ctx.createOscillator();
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(800, now);
      osc.frequency.linearRampToValueAtTime(1600, now + 0.5);
      osc.frequency.linearRampToValueAtTime(800, now + 1.0);
      osc.connect(master);
      osc.start(now);
      osc.stop(now + 1.2);
      break;
    }
  }
};

/** Play the full alert for a given tone (used by NewBookingAlert) */
export const playFullAlert = (tone: AlertTone, audioCtx: AudioContext) => {
  const ctx = audioCtx;
  if (ctx.state === "suspended") ctx.resume();

  const now = ctx.currentTime;
  const master = ctx.createGain();
  master.connect(ctx.destination);
  master.gain.setValueAtTime(1.0, now);
  master.gain.linearRampToValueAtTime(1.0, now + 5.0);
  master.gain.exponentialRampToValueAtTime(0.01, now + 5.5);

  switch (tone) {
    case "urgent": {
      const notes = [
        { freq: 880, start: 0, end: 0.25 },
        { freq: 1047, start: 0.15, end: 0.4 },
        { freq: 1319, start: 0.3, end: 0.6 },
        { freq: 1568, start: 0.45, end: 0.8 },
      ];
      [0, 1.0, 2.0, 3.0].forEach((offset) => {
        notes.forEach(({ freq, start, end }) => {
          const osc = ctx.createOscillator();
          osc.type = "square";
          osc.frequency.setValueAtTime(freq, now + offset + start);
          const noteGain = ctx.createGain();
          noteGain.connect(master);
          noteGain.gain.setValueAtTime(0.6, now + offset + start);
          noteGain.gain.exponentialRampToValueAtTime(0.01, now + offset + end);
          osc.connect(noteGain);
          osc.start(now + offset + start);
          osc.stop(now + offset + end + 0.05);
        });
      });
      const beep = ctx.createOscillator();
      beep.type = "sawtooth";
      beep.frequency.setValueAtTime(2000, now);
      const beepGain = ctx.createGain();
      beepGain.connect(master);
      for (let i = 0; i < 10; i++) {
        beepGain.gain.setValueAtTime(0.3, now + i * 0.5);
        beepGain.gain.linearRampToValueAtTime(0, now + i * 0.5 + 0.15);
      }
      beep.connect(beepGain);
      beep.start(now);
      beep.stop(now + 5.0);
      break;
    }
    case "chime": {
      const notes = [
        { freq: 784, start: 0, end: 0.3 },
        { freq: 988, start: 0.2, end: 0.5 },
        { freq: 1319, start: 0.4, end: 0.9 },
      ];
      [0, 1.0, 2.0, 3.0, 4.0].forEach((offset) => {
        notes.forEach(({ freq, start, end }) => {
          const osc = ctx.createOscillator();
          osc.type = "triangle";
          osc.frequency.setValueAtTime(freq, now + offset + start);
          osc.connect(master);
          osc.start(now + offset + start);
          osc.stop(now + offset + end);
        });
      });
      break;
    }
    case "bell": {
      for (let i = 0; i < 8; i++) {
        const offset = i * 0.6;
        const osc = ctx.createOscillator();
        osc.type = "sine";
        osc.frequency.setValueAtTime(1200, now + offset);
        osc.frequency.exponentialRampToValueAtTime(600, now + offset + 0.5);
        const g = ctx.createGain();
        g.connect(master);
        g.gain.setValueAtTime(0.7, now + offset);
        g.gain.exponentialRampToValueAtTime(0.01, now + offset + 0.55);
        osc.connect(g);
        osc.start(now + offset);
        osc.stop(now + offset + 0.6);
      }
      break;
    }
    case "siren": {
      for (let i = 0; i < 5; i++) {
        const offset = i * 1.0;
        const osc = ctx.createOscillator();
        osc.type = "sawtooth";
        osc.frequency.setValueAtTime(800, now + offset);
        osc.frequency.linearRampToValueAtTime(1800, now + offset + 0.5);
        osc.frequency.linearRampToValueAtTime(800, now + offset + 1.0);
        const g = ctx.createGain();
        g.connect(master);
        g.gain.setValueAtTime(0.5, now + offset);
        g.gain.linearRampToValueAtTime(0.5, now + offset + 0.9);
        g.gain.exponentialRampToValueAtTime(0.01, now + offset + 1.0);
        osc.connect(g);
        osc.start(now + offset);
        osc.stop(now + offset + 1.0);
      }
      break;
    }
  }
};
