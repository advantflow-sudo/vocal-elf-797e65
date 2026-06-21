// Draws a red badge with a count over the existing favicon.
// Falls back gracefully if anything fails.

let originalHref: string | null = null;
let baseImage: HTMLImageElement | null = null;
let baseLoaded = false;

const getFaviconLink = (): HTMLLinkElement => {
  let link = document.querySelector<HTMLLinkElement>("link[rel~='icon']");
  if (!link) {
    link = document.createElement("link");
    link.rel = "icon";
    document.head.appendChild(link);
  }
  if (originalHref === null) {
    originalHref = link.href || "/favicon.ico";
  }
  return link;
};

const loadBase = (): Promise<HTMLImageElement | null> =>
  new Promise((resolve) => {
    if (baseLoaded && baseImage) return resolve(baseImage);
    const link = getFaviconLink();
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      baseImage = img;
      baseLoaded = true;
      resolve(img);
    };
    img.onerror = () => resolve(null);
    img.src = originalHref || link.href;
  });

export const setFaviconBadge = async (count: number) => {
  try {
    const link = getFaviconLink();
    if (count <= 0) {
      if (originalHref) link.href = originalHref;
      return;
    }
    const size = 64;
    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const base = await loadBase();
    if (base) {
      try {
        ctx.drawImage(base, 0, 0, size, size);
      } catch {
        ctx.fillStyle = "#0a0a0a";
        ctx.fillRect(0, 0, size, size);
      }
    } else {
      ctx.fillStyle = "#0a0a0a";
      ctx.fillRect(0, 0, size, size);
    }

    // Badge circle (bottom-right)
    const r = 22;
    const cx = size - r;
    const cy = size - r;
    ctx.fillStyle = "#ef4444";
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 3;
    ctx.stroke();

    // Count text
    const text = count > 9 ? "9+" : String(count);
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 30px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text, cx, cy + 1);

    link.href = canvas.toDataURL("image/png");
  } catch (e) {
    console.warn("Favicon badge failed:", e);
  }
};

export const clearFaviconBadge = () => setFaviconBadge(0);
