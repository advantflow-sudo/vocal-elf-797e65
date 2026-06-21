import { useEffect, useRef, useState, useCallback } from "react";
import { Volume2, VolumeX } from "lucide-react";

const BackgroundMusic = () => {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const alreadyStarted = useRef(false);

  const fadeInPlay = useCallback(() => {
    const audio = audioRef.current;
    if (!audio || alreadyStarted.current) return;
    alreadyStarted.current = true;

    audio.volume = 0;
    audio.play()
      .then(() => {
        setPlaying(true);
        const targetVolume = 0.3;
        const steps = 30;
        const stepTime = 2000 / steps;
        let current = 0;
        const fadeInterval = setInterval(() => {
          current++;
          audio.volume = Math.min(targetVolume * (current / steps), targetVolume);
          if (current >= steps) clearInterval(fadeInterval);
        }, stepTime);
      })
      .catch(() => {
        alreadyStarted.current = false;
      });
  }, []);

  useEffect(() => {
    const audio = document.createElement("audio");
    audio.src = "/audio/background-music.mp3";
    audio.loop = false;
    audio.volume = 0.3;
    audio.setAttribute("playsinline", "true");
    audio.preload = "auto";
    audio.style.display = "none";
    document.body.appendChild(audio);
    audioRef.current = audio;

    const handleInteraction = () => {
      if (!alreadyStarted.current) fadeInPlay();
      events.forEach(e => document.removeEventListener(e, handleInteraction));
    };

    const events = ["click", "touchstart", "scroll", "keydown"];
    events.forEach(e => document.addEventListener(e, handleInteraction, { once: true }));

    audio.addEventListener("ended", () => setPlaying(false));

    return () => {
      events.forEach(e => document.removeEventListener(e, handleInteraction));
      audio.pause();
      audio.src = "";
      audio.remove();
    };
  }, [fadeInPlay]);

  const toggleMute = () => {
    const audio = audioRef.current;
    if (!audio) return;
    if (!playing && !alreadyStarted.current) {
      fadeInPlay();
      return;
    }
    const next = !muted;
    audio.muted = next;
    setMuted(next);
  };

  if (!playing && alreadyStarted.current) return null;

  return (
    <button
      data-testid="background-music"
      onClick={toggleMute}
      aria-label={muted ? "Unmute music" : "Mute music"}
      className="fixed bottom-20 left-4 z-50 md:bottom-6 md:left-6 w-10 h-10 rounded-full bg-card/80 backdrop-blur border border-border text-muted-foreground hover:text-primary hover:border-primary/50 flex items-center justify-center transition-all duration-300 shadow-lg"
    >
      {muted || !playing ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
    </button>
  );
};

export default BackgroundMusic;
