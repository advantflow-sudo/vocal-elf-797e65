import { useState } from "react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import FloatingActions from "@/components/FloatingActions";
import ScrollReveal from "@/components/ScrollReveal";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { CalendarIcon } from "lucide-react";

import g13 from "@/assets/gallery-13.jpg";
import g9 from "@/assets/gallery-9.jpg";
import g10 from "@/assets/gallery-10.jpg";
import g11 from "@/assets/gallery-11.jpg";
import g12 from "@/assets/gallery-12.jpg";
import g15 from "@/assets/gallery-15.jpg";

type Item = { src: string; alt: string; category: string; culture: string };

const items: Item[] = [
  { src: g13, alt: "Precision Skin Fade", category: "Skin Fade", culture: "Afro-Caribbean" },
  { src: g11, alt: "360 Waves & Shape Up", category: "Waves", culture: "Afro-Caribbean" },
  { src: g15, alt: "Freeform Locs Taper", category: "Locs", culture: "Afro-Caribbean" },
  { src: g9, alt: "High Fade with Hard Part", category: "Skin Fade", culture: "Middle Eastern" },
  { src: g10, alt: "Spiked Fringe Taper", category: "Textured Crop", culture: "East Asian" },
  { src: g12, alt: "Pompadour & Beard Sculpt", category: "Pompadour", culture: "South Asian" },
];

const cultures = ["All", "Afro-Caribbean", "Middle Eastern", "East Asian", "South Asian"];

const GalleryPage = () => {
  const [filter, setFilter] = useState("All");
  const [lightbox, setLightbox] = useState<Item | null>(null);

  const filtered = filter === "All" ? items : items.filter((i) => i.culture === filter);

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <main className="pt-nav pb-20">
        <div className="container mx-auto px-6">
          <ScrollReveal>
            <div className="text-center mb-12">
              <p className="font-body text-primary tracking-[0.35em] uppercase text-xs font-medium mb-4">
                Worldwide Portfolio
              </p>
              <h1 className="font-display text-4xl md:text-5xl lg:text-6xl font-bold text-foreground mb-6">
                Multicultural Haircut Gallery
              </h1>
              <div className="section-divider mb-6" />
              <p className="font-body text-muted-foreground max-w-2xl mx-auto text-sm md:text-base leading-relaxed">
                Skin fades, waves, locs, pompadours, textured crops, beard sculpts and kids cuts — every hair type,
                every culture, every standard mastered.
              </p>
            </div>
          </ScrollReveal>

          <Tabs value={filter} onValueChange={setFilter} className="mb-10">
            <TabsList className="flex flex-wrap h-auto justify-center gap-2 bg-transparent p-0">
              {cultures.map((c) => (
                <TabsTrigger
                  key={c}
                  value={c}
                  className="rounded-full border border-border bg-card px-4 py-2 text-xs tracking-[0.15em] uppercase data-[state=active]:bg-primary data-[state=active]:text-primary-foreground data-[state=active]:border-primary"
                >
                  {c}
                </TabsTrigger>
              ))}
            </TabsList>
            <TabsContent value={filter} className="mt-8">
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 md:gap-4">
                {filtered.map((image, i) => (
                  <ScrollReveal key={image.alt} delay={Math.min(i * 0.04, 0.3)}>
                    <button
                      onClick={() => setLightbox(image)}
                      className="group relative aspect-[3/4] overflow-hidden rounded-xl w-full block focus:outline-none focus:ring-2 focus:ring-primary"
                    >
                      <img
                        src={image.src}
                        alt={`${image.alt} — ${image.culture} barbering`}
                        loading="lazy"
                        width={1024}
                        height={1024}
                        className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-background/95 via-background/30 to-transparent opacity-80 group-hover:opacity-100 transition-opacity duration-500" />
                      <div className="absolute bottom-0 left-0 right-0 p-4 text-left">
                        <span className="inline-block font-body text-primary text-[10px] tracking-[0.2em] uppercase mb-1 font-medium bg-background/40 backdrop-blur-sm px-2 py-0.5 rounded-full">
                          {image.culture}
                        </span>
                        <h3 className="font-display text-base md:text-lg text-foreground font-semibold leading-tight">
                          {image.alt}
                        </h3>
                        <p className="font-body text-muted-foreground text-[11px] mt-0.5">{image.category}</p>
                      </div>
                    </button>
                  </ScrollReveal>
                ))}
              </div>
            </TabsContent>
          </Tabs>

          <ScrollReveal delay={0.2}>
            <div className="text-center mt-16">
              <a href="/booking" className="btn-primary !px-10 !py-4">
                <CalendarIcon className="w-5 h-5" />
                Book Your Cut
              </a>
              <p className="font-body text-muted-foreground/70 text-xs max-w-md mx-auto mt-4">
                Bring a reference photo — we cut every culture, every texture, to celebrity standard.
              </p>
            </div>
          </ScrollReveal>
        </div>
      </main>

      <Dialog open={!!lightbox} onOpenChange={(o) => !o && setLightbox(null)}>
        <DialogContent className="max-w-3xl p-0 bg-background border-border overflow-hidden">
          {lightbox && (
            <div>
              <img src={lightbox.src} alt={lightbox.alt} className="w-full h-auto object-contain max-h-[80vh]" />
              <div className="p-5">
                <span className="font-body text-primary text-[10px] tracking-[0.2em] uppercase font-medium">
                  {lightbox.culture} · {lightbox.category}
                </span>
                <h2 className="font-display text-2xl text-foreground font-semibold mt-1">{lightbox.alt}</h2>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      <Footer />
      <FloatingActions />
    </div>
  );
};

export default GalleryPage;
