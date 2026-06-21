import { useRef, useState, useCallback, useEffect } from "react";
import { MoveHorizontal } from "lucide-react";

interface BeforeAfterSliderProps {
  beforeSrc: string;
  afterSrc: string;
  beforeLabel?: string;
  afterLabel?: string;
  caption?: string;
}

const BeforeAfterSlider = ({
  beforeSrc,
  afterSrc,
  beforeLabel = "Before",
  afterLabel = "After",
  caption,
}: BeforeAfterSliderProps) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [position, setPosition] = useState(50);
  const [dragging, setDragging] = useState(false);

  const updateFromClientX = useCallback((clientX: number) => {
    const el = containerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const pct = ((clientX - rect.left) / rect.width) * 100;
    setPosition(Math.max(0, Math.min(100, pct)));
  }, []);

  useEffect(() => {
    if (!dragging) return;
    const onMove = (e: MouseEvent | TouchEvent) => {
      const clientX = "touches" in e ? e.touches[0].clientX : (e as MouseEvent).clientX;
      updateFromClientX(clientX);
    };
    const stop = () => setDragging(false);
    window.addEventListener("mousemove", onMove);
    window.addEventListener("touchmove", onMove, { passive: true });
    window.addEventListener("mouseup", stop);
    window.addEventListener("touchend", stop);
    return () => {
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("touchmove", onMove);
      window.removeEventListener("mouseup", stop);
      window.removeEventListener("touchend", stop);
    };
  }, [dragging, updateFromClientX]);

  return (
    <div className="space-y-3">
      <div
        ref={containerRef}
        className="relative w-full aspect-[4/3] sm:aspect-[16/10] overflow-hidden rounded-xl border border-border select-none cursor-ew-resize bg-card"
        onMouseDown={(e) => { setDragging(true); updateFromClientX(e.clientX); }}
        onTouchStart={(e) => { setDragging(true); updateFromClientX(e.touches[0].clientX); }}
      >
        {/* After image (full) */}
        <img
          src={afterSrc}
          alt={afterLabel}
          className="absolute inset-0 w-full h-full object-cover pointer-events-none"
          draggable={false}
        />
        {/* Before image (clipped) */}
        <div
          className="absolute inset-0 overflow-hidden pointer-events-none"
          style={{ width: `${position}%` }}
        >
          <img
            src={beforeSrc}
            alt={beforeLabel}
            className="absolute inset-0 h-full w-auto max-w-none object-cover"
            style={{ width: containerRef.current?.clientWidth ? `${containerRef.current.clientWidth}px` : "100%" }}
            draggable={false}
          />
        </div>

        {/* Labels */}
        <span className="absolute top-3 left-3 font-body text-[10px] tracking-[0.2em] uppercase bg-background/70 backdrop-blur-sm text-foreground px-2.5 py-1 rounded-full border border-border">
          {beforeLabel}
        </span>
        <span className="absolute top-3 right-3 font-body text-[10px] tracking-[0.2em] uppercase bg-background/70 backdrop-blur-sm text-foreground px-2.5 py-1 rounded-full border border-border">
          {afterLabel}
        </span>

        {/* Handle */}
        <div
          className="absolute top-0 bottom-0 w-0.5 bg-primary shadow-[0_0_20px_hsl(var(--primary)/0.6)] pointer-events-none"
          style={{ left: `${position}%`, transform: "translateX(-50%)" }}
        >
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-primary text-primary-foreground flex items-center justify-center shadow-lg">
            <MoveHorizontal className="w-5 h-5" />
          </div>
        </div>
      </div>
      {caption && (
        <p className="font-body text-xs text-muted-foreground text-center">{caption}</p>
      )}
    </div>
  );
};

export default BeforeAfterSlider;
