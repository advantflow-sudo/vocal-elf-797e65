import { useEffect } from "react";
import { Link, useParams, Navigate } from "react-router-dom";
import { ArrowLeft, Clock, Calendar } from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { findPost } from "@/data/journalPosts";

const SITE = "https://barbersmartofficial.lovable.app";

const JournalPost = () => {
  const { slug } = useParams<{ slug: string }>();
  const post = slug ? findPost(slug) : undefined;

  useEffect(() => {
    if (!post) return;
    const fullTitle = `${post.title} | Barber Smart Journal`;
    const prevTitle = document.title;
    document.title = fullTitle;

    const meta = document.querySelector('meta[name="description"]');
    const prevDesc = meta?.getAttribute("content") || "";
    meta?.setAttribute("content", post.excerpt);

    // Inject Article JSON-LD
    const url = `${SITE}/journal/${post.slug}`;
    const ld = document.createElement("script");
    ld.type = "application/ld+json";
    ld.dataset.journalPost = post.slug;
    ld.textContent = JSON.stringify({
      "@context": "https://schema.org",
      "@type": "Article",
      headline: post.title,
      description: post.excerpt,
      datePublished: post.date,
      dateModified: post.date,
      author: { "@type": "Person", name: "Barber Smart" },
      publisher: {
        "@type": "Organization",
        name: "Barber Smart Official",
      },
      mainEntityOfPage: url,
      articleSection: post.category,
    });
    document.head.appendChild(ld);

    return () => {
      document.title = prevTitle;
      if (meta && prevDesc) meta.setAttribute("content", prevDesc);
      ld.remove();
    };
  }, [post]);

  if (!post) return <Navigate to="/journal" replace />;

  const dateDisplay = new Date(post.date).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  return (
    <div className="min-h-screen bg-background text-foreground">
      <Navbar />

      <article className="max-w-3xl mx-auto px-4 pt-nav pb-12 md:pb-20">
        <Link
          to="/journal"
          className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-primary transition-colors mb-8"
        >
          <ArrowLeft className="w-4 h-4" /> All articles
        </Link>

        <p className="font-display text-xs uppercase tracking-[0.3em] text-primary mb-4">
          {post.category}
        </p>
        <h1 className="font-display text-3xl md:text-5xl font-bold mb-6 leading-tight">
          {post.title}
        </h1>
        <div className="flex items-center gap-5 text-muted-foreground font-body text-sm pb-8 mb-8 border-b border-border">
          <span className="flex items-center gap-1.5">
            <Calendar className="w-3.5 h-3.5" /> {dateDisplay}
          </span>
          <span className="flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5" /> {post.readMinutes} min read
          </span>
        </div>

        <div className="space-y-5 font-body text-base md:text-lg leading-relaxed text-foreground/90">
          {post.body.map((para, i) => (
            <p key={i}>{para}</p>
          ))}
        </div>

        <div className="mt-12 pt-8 border-t border-border">
          <p className="font-display text-lg font-bold mb-3">
            Want the same finish at home?
          </p>
          <p className="font-body text-sm text-muted-foreground mb-4">
            Our signature products are the same ones used at the chair.
          </p>
          <div className="flex flex-wrap gap-3">
            <Link
              to="/shop"
              className="bg-primary text-primary-foreground px-5 py-2.5 font-body text-xs font-bold uppercase tracking-widest hover:bg-primary/90 transition-colors"
            >
              Shop Products
            </Link>
            <Link
              to="/booking"
              className="border border-primary text-primary px-5 py-2.5 font-body text-xs font-bold uppercase tracking-widest hover:bg-primary hover:text-primary-foreground transition-colors"
            >
              Book Appointment
            </Link>
          </div>
        </div>
      </article>

      <Footer />
    </div>
  );
};

export default JournalPost;
