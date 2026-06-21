export type JournalPost = {
  slug: string;
  title: string;
  excerpt: string;
  date: string; // ISO
  readMinutes: number;
  category: string;
  body: string[]; // paragraphs
};

export const journalPosts: JournalPost[] = [
  {
    slug: "4c-hair-care-essentials",
    title: "4C Hair Care: The Essentials Every Man Should Know",
    excerpt:
      "Caring for 4C hair isn't complicated — it's about moisture, the right tools, and a routine you'll actually stick to.",
    date: "2026-05-12",
    readMinutes: 4,
    category: "Hair Care",
    body: [
      "If you have 4C hair, your strands are tightly coiled and need consistent moisture to stay healthy. The single biggest mistake we see is washing too often with stripping shampoos — pick a sulphate-free wash and use it once a week at most.",
      "Between washes, water is your friend. A light spritz of water plus a leave-in conditioner each morning keeps coils defined and skin underneath happy. Follow with our Signature Pomade for hold without flake.",
      "Pillowcase matters more than people realise. Switch to satin or silk and you'll wake up with noticeably less breakage and a sharper shape between cuts.",
      "Book in for a re-shape every 2–3 weeks. The cleaner the line, the longer your style holds — and the easier the upkeep at home.",
    ],
  },
  {
    slug: "the-anatomy-of-a-perfect-fade",
    title: "The Anatomy of a Perfect Fade",
    excerpt:
      "A clean fade isn't luck — it's three guard transitions, the right blade tension, and finishing with a steady hand.",
    date: "2026-04-28",
    readMinutes: 5,
    category: "Technique",
    body: [
      "Every great fade starts with a clear baseline. We mark the highest point of the fade based on head shape, not a guard number — the same client can need a different line depending on whether they're growing a beard.",
      "Three guard transitions is our baseline rule: a low, a mid, and a high blend. Each one is finished with a clipper-over-comb pass before moving to the next, so you never see hard lines.",
      "Blade tension is the secret most people miss. A slightly looser blade gives you a softer, blendable taper — too tight and you'll see ladders the moment the client steps into sunlight.",
      "We finish every fade with a hot towel and a fresh edge-up using our Edge Control. That's the difference between 'a fresh cut' and 'a fade that gets noticed on TV'.",
    ],
  },
  {
    slug: "day-in-the-life-celebrity-chair",
    title: "A Day in the Life — Behind the Celebrity Chair",
    excerpt:
      "From a 6 a.m. hotel suite to a footballer's training ground by lunch, here's what a typical day actually looks like.",
    date: "2026-04-10",
    readMinutes: 6,
    category: "Behind the Scenes",
    body: [
      "Most clients picture the chair, the cape, and a quick trim. The reality is far more logistics — a celebrity barber is half stylist, half travel agent, half discreet confidant.",
      "Mornings usually start at a hotel before press obligations. Lighting matters: we travel with portable daylight bulbs so the cut looks the same on camera as it does in the chair.",
      "Afternoons rotate between training grounds, recording studios and the home barbershop. Every visit gets the same standard — hot towel, scalp massage, finish, photograph. No exceptions.",
      "Discretion is the part nobody talks about. What's said in the chair stays in the chair. That's why our highest-profile clients have been with us for years.",
    ],
  },
];

export const findPost = (slug: string) =>
  journalPosts.find((p) => p.slug === slug);
