import { useEffect } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, Clock, ArrowRight } from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { journalPosts } from "@/data/journalPosts";

const Journal = () => {
  useEffect(() => {
    document.title = "Journal | Barber Smart Official";
    const desc = "Hair care, technique and behind-the-scenes notes from the celebrity barber to UK footballers and stars.";
    let meta = document.querySelector('meta[name="description"]');
    const original = meta?.getAttribute("content") || "";
    if (meta) meta.setAttribute("content", desc);
    return () => {
      if (meta && original) meta.setAttribute("content", original);
    };
  }, []);

  return (
    <div className="min-h-screen bg-background text-foreground">
      <Navbar />

      <header className="border-b border-border bg-card/50 pt-nav">
        <div className="max-w-5xl mx-auto px-4 py-12 md:py-20">
          <Link
            to="/"
            className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-primary transition-colors mb-6"
          >
            <ArrowLeft className="w-4 h-4" /> Back home
          </Link>
          <p className="font-display text-xs uppercase tracking-[0.3em] text-primary mb-3">
            Journal
          </p>
          <h1 className="font-display text-4xl md:text-5xl font-bold mb-4">
            Notes from the chair
          </h1>
          <p className="font-body text-base md:text-lg text-muted-foreground max-w-2xl">
            Hair care, technique and behind-the-scenes stories from the celebrity barber
            trusted by UK footballers and recording artists.
          </p>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 py-12 md:py-20">
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {journalPosts.map((p) => (
            <Link
              key={p.slug}
              to={`/journal/${p.slug}`}
              className="bg-card border border-border p-6 flex flex-col group hover:border-primary transition-colors"
            >
              <span className="font-body text-[10px] uppercase tracking-widest text-primary font-bold mb-3">
                {p.category}
              </span>
              <h2 className="font-display text-xl font-bold mb-2 group-hover:text-primary transition-colors">
                {p.title}
              </h2>
              <p className="font-body text-sm text-muted-foreground mb-5 flex-1">
                {p.excerpt}
              </p>
              <div className="flex items-center justify-between pt-4 border-t border-border">
                <span className="font-body text-xs text-muted-foreground flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5" />
                  {p.readMinutes} min read
                </span>
                <ArrowRight className="w-4 h-4 text-primary group-hover:translate-x-1 transition-transform" />
              </div>
            </Link>
          ))}
        </div>
      </main>

      <Footer />
    </div>
  );
};

export default Journal;
