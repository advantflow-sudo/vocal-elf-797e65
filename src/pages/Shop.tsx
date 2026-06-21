import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, ShoppingBag, Truck, Shield } from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { CheckoutDialog } from "@/components/CheckoutDialog";
import { PaymentTestModeBanner } from "@/components/PaymentTestModeBanner";

type Product = {
  id: string;
  priceId: string;
  name: string;
  tagline: string;
  description: string;
  price: number;
  badge?: string;
};

const products: Product[] = [
  {
    id: "pomade",
    priceId: "bs_pomade_one",
    name: "Signature Pomade",
    tagline: "Used in every premium cut",
    description: "Premium hold, low-shine finish. Water-based, washes out clean. 100ml.",
    price: 18,
    badge: "Bestseller",
  },
  {
    id: "beard_oil",
    priceId: "bs_beard_oil_one",
    name: "Beard Oil",
    tagline: "Lightweight conditioning blend",
    description: "Argan, jojoba and sandalwood. Softens beards, calms skin. 30ml.",
    price: 15,
  },
  {
    id: "edge_control",
    priceId: "bs_edge_one",
    name: "Edge Control",
    tagline: "Sharp lines, all day",
    description: "Long-lasting hold for crisp line-ups and edges. 60ml.",
    price: 12,
  },
];

const Shop = () => {
  const [checkoutPriceId, setCheckoutPriceId] = useState<string | null>(null);

  return (
    <div className="min-h-screen bg-background text-foreground">
      <PaymentTestModeBanner />
      <Navbar />

      <header className="border-b border-border bg-card/50 pt-nav">
        <div className="max-w-6xl mx-auto px-4 py-12 md:py-20">
          <Link
            to="/"
            className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-primary transition-colors mb-6"
          >
            <ArrowLeft className="w-4 h-4" /> Back home
          </Link>
          <p className="font-display text-xs uppercase tracking-[0.3em] text-primary mb-3">
            Signature Products
          </p>
          <h1 className="font-display text-4xl md:text-5xl font-bold mb-4">
            The tools the pros trust
          </h1>
          <p className="font-body text-base md:text-lg text-muted-foreground max-w-2xl">
            The same products used on every premium chair, now available to take home.
            Designed for African, Caribbean and European hair textures.
          </p>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 py-12 md:py-20">
        <div className="grid md:grid-cols-3 gap-6">
          {products.map((p) => (
            <article
              key={p.id}
              className="bg-card border border-border p-6 flex flex-col"
            >
              <div className="aspect-square bg-gradient-to-br from-primary/20 to-primary/5 flex items-center justify-center mb-5 border border-border">
                <ShoppingBag className="w-16 h-16 text-primary/60" />
              </div>
              {p.badge && (
                <span className="font-body text-[10px] uppercase tracking-widest text-primary font-bold mb-2">
                  {p.badge}
                </span>
              )}
              <h2 className="font-display text-xl font-bold mb-1">{p.name}</h2>
              <p className="font-body text-xs uppercase tracking-wider text-muted-foreground mb-3">
                {p.tagline}
              </p>
              <p className="font-body text-sm text-muted-foreground mb-5 flex-1">
                {p.description}
              </p>
              <div className="flex items-center justify-between gap-3 pt-4 border-t border-border">
                <span className="font-display text-2xl font-bold text-primary">
                  £{p.price}
                </span>
                <button
                  onClick={() => setCheckoutPriceId(p.priceId)}
                  className="bg-primary text-primary-foreground px-5 py-2.5 font-body text-xs font-bold uppercase tracking-widest hover:bg-primary/90 transition-colors"
                >
                  Add & Checkout
                </button>
              </div>
            </article>
          ))}
        </div>

        <div className="grid sm:grid-cols-2 gap-4 mt-12 pt-12 border-t border-border">
          <div className="flex items-start gap-3 p-5 bg-card border border-border">
            <Truck className="w-5 h-5 text-primary mt-0.5 flex-shrink-0" />
            <div>
              <p className="font-display font-bold text-sm mb-1">UK delivery, tracked</p>
              <p className="font-body text-xs text-muted-foreground">
                2–4 working days. Free over £40.
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3 p-5 bg-card border border-border">
            <Shield className="w-5 h-5 text-primary mt-0.5 flex-shrink-0" />
            <div>
              <p className="font-display font-bold text-sm mb-1">Secure checkout</p>
              <p className="font-body text-xs text-muted-foreground">
                Encrypted card processing via Stripe.
              </p>
            </div>
          </div>
        </div>
      </main>

      <Footer />

      <CheckoutDialog
        open={!!checkoutPriceId}
        onOpenChange={(o) => !o && setCheckoutPriceId(null)}
        priceId={checkoutPriceId || ""}
        title="Signature Products — Checkout"
        returnUrl={`${window.location.origin}/checkout/return?session_id={CHECKOUT_SESSION_ID}`}
      />
    </div>
  );
};

export default Shop;
