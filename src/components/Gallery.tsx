import gallery1 from "@/assets/gallery-1.jpg";
import gallery2 from "@/assets/gallery-2.jpg";
import gallery3 from "@/assets/gallery-3.jpg";
import gallery4 from "@/assets/gallery-8.jpg";
import gallery5 from "@/assets/gallery-5.jpg";
import gallery6 from "@/assets/gallery-6.jpg";
import gallery7 from "@/assets/gallery-14.jpg";
import gallery8 from "@/assets/gallery-17.jpg";
import ScrollReveal from "./ScrollReveal";


const galleryImages = [
  { src: gallery1, alt: "Precision Skin Fade", category: "Afro-Caribbean", caption: "Razor-sharp skin fade with a textured top — finished in 30 minutes." },
  { src: gallery2, alt: "Textured Crop", category: "European", caption: "Soft textured crop, scissor-cut for a natural finish." },
  { src: gallery3, alt: "Beard Sculpt", category: "Beard Work", caption: "Full beard line-up with a hot-towel finish." },
  { src: gallery4, alt: "Celebrity Package Finish", category: "Premium", caption: "Full celebrity package — cut, beard sculpt, hot towel, styling." },
  { src: gallery5, alt: "Classic Tapered Cut", category: "European", caption: "Timeless taper — clean on the sides, length on top." },
  { src: gallery6, alt: "Sharp Line-Up", category: "Detail Work", caption: "Precision line-up redefining the hairline." },
  { src: gallery7, alt: "Kids Cut", category: "Family", caption: "Calm, friendly kids cuts at home — no waiting room stress." },
  { src: gallery8, alt: "Hot Towel Shave", category: "Grooming", caption: "Steaming hot-towel shave — the ultimate finishing ritual." },
];

const Gallery = () => {
  return (
    <section id="gallery" className="py-24 sm:py-28 bg-background">
      <div className="container mx-auto px-6">
        <ScrollReveal>
          <div className="text-center mb-14 sm:mb-16">
            <p className="font-body text-primary tracking-[0.35em] uppercase text-xs font-medium mb-4">
              Celebrity Hair Work
            </p>
            <h2 className="font-display text-4xl md:text-5xl lg:text-6xl font-bold text-foreground mb-6">
              Portfolio
            </h2>
            <div className="section-divider mb-6" />
            <p className="font-body text-muted-foreground max-w-lg mx-auto text-sm leading-relaxed">
              Trusted by footballers and household names. Every cut documented, every transformation earned.
            </p>
          </div>
        </ScrollReveal>


        {/* Captioned gallery */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4">
          {galleryImages.map((image, index) => (
            <ScrollReveal key={index} delay={index * 0.05}>
              <figure className="group relative aspect-[3/4] overflow-hidden rounded-xl cursor-pointer">
                <img
                  src={image.src}
                  alt={image.alt}
                  loading="lazy"
                  className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-background/95 via-background/30 to-transparent opacity-90 group-hover:opacity-100 transition-opacity duration-500" />
                <figcaption className="absolute bottom-0 left-0 right-0 p-4 sm:p-5">
                  <span className="inline-block font-body text-primary/90 text-[10px] tracking-[0.2em] uppercase mb-1.5 font-medium bg-background/40 backdrop-blur-sm px-2 py-0.5 rounded-full">
                    {image.category}
                  </span>
                  <h3 className="font-display text-base sm:text-lg text-foreground font-semibold leading-tight mb-1">
                    {image.alt}
                  </h3>
                  <p className="font-body text-[11px] sm:text-xs text-muted-foreground/90 leading-snug line-clamp-2">
                    {image.caption}
                  </p>
                </figcaption>
              </figure>
            </ScrollReveal>
          ))}
        </div>

        <ScrollReveal delay={0.2}>
          <div className="text-center mt-14">
            <a
              href="/gallery"
              className="inline-block text-primary font-body font-semibold tracking-[0.15em] uppercase text-sm hover:underline underline-offset-4 decoration-primary/30"
            >
              View Full Gallery →
            </a>
          </div>
        </ScrollReveal>
      </div>
    </section>
  );
};

export default Gallery;
