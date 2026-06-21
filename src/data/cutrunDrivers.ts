export type DriverRegion = "Milton Keynes" | "London" | "Midlands" | "North England" | "Bristol";

export interface DriverReview {
  name: string;
  rating: number;
  comment: string;
}

export interface Driver {
  id: string;
  name: string;
  city: string;
  region: DriverRegion;
  rating: number;
  jobs: number;
  years: number;
  specialisms: string[];
  bio: string;
  gallery: string[]; // gradient placeholder seeds
  reviews: DriverReview[];
}

export const SERVICES = [
  "Skin fade",
  "Taper fade",
  "Fade + line-up",
  "Shape-up",
  "Braids/locs",
  "Beard trim",
  "Full cut",
  "Kids cut",
];

export const SERVICE_PRICES: Record<string, number> = {
  "Skin fade": 35,
  "Taper fade": 35,
  "Fade + line-up": 40,
  "Shape-up": 25,
  "Braids/locs": 55,
  "Beard trim": 25,
  "Full cut": 45,
  "Kids cut": 25,
};

export const REGIONS: (DriverRegion | "All UK")[] = [
  "All UK",
  "Milton Keynes",
  "London",
  "Midlands",
  "North England",
  "Bristol",
];

export const DRIVERS: Driver[] = [
  {
    id: "d1",
    name: "Marcus Bailey",
    city: "Milton Keynes",
    region: "Milton Keynes",
    rating: 4.9,
    jobs: 412,
    years: 8,
    specialisms: ["Skin fade", "Beard trim", "Shape-up"],
    bio: "Premium mobile barber based in MK. Trusted by local footballers and execs. Sharp lines, every time.",
    gallery: ["a", "b", "c", "d"],
    reviews: [
      { name: "Daniel O.", rating: 5, comment: "Cleanest fade I've had in years. On time, professional." },
      { name: "Ade T.", rating: 5, comment: "Came to my hotel before a match — flawless." },
    ],
  },
  {
    id: "d2",
    name: "Jermaine Clarke",
    city: "London",
    region: "London",
    rating: 4.8,
    jobs: 689,
    years: 12,
    specialisms: ["Fade + line-up", "Taper fade", "Full cut"],
    bio: "12 years cutting in the capital. Featured in GQ. Goes anywhere in Greater London.",
    gallery: ["e", "f", "g", "h"],
    reviews: [
      { name: "Chris H.", rating: 5, comment: "Worth every penny. Comes to my studio in Shoreditch." },
      { name: "Femi K.", rating: 4, comment: "Top tier work, great conversation." },
    ],
  },
  {
    id: "d3",
    name: "Reece Anderson",
    city: "Birmingham",
    region: "Midlands",
    rating: 4.7,
    jobs: 256,
    years: 6,
    specialisms: ["Braids/locs", "Skin fade"],
    bio: "Specialising in textured hair and protective styles. Covers Birmingham and Coventry.",
    gallery: ["i", "j", "k", "l"],
    reviews: [
      { name: "Tasha M.", rating: 5, comment: "My locs have never looked better." },
    ],
  },
  {
    id: "d4",
    name: "Kyle Henderson",
    city: "Manchester",
    region: "North England",
    rating: 4.9,
    jobs: 534,
    years: 10,
    specialisms: ["Skin fade", "Beard trim", "Kids cut"],
    bio: "Family-friendly mobile barber covering Manchester, Salford and surrounding areas.",
    gallery: ["m", "n", "o", "p"],
    reviews: [
      { name: "Liam D.", rating: 5, comment: "Brilliant with my two boys. Patient and precise." },
    ],
  },
  {
    id: "d5",
    name: "Tobi Okafor",
    city: "Leeds",
    region: "North England",
    rating: 4.8,
    jobs: 321,
    years: 7,
    specialisms: ["Taper fade", "Shape-up", "Beard trim"],
    bio: "Leeds-based premium barber. Quick, clean, no fuss.",
    gallery: ["q", "r", "s", "t"],
    reviews: [
      { name: "Sam W.", rating: 5, comment: "Knocked it out the park before my wedding." },
    ],
  },
  {
    id: "d6",
    name: "Andre Thomas",
    city: "Bristol",
    region: "Bristol",
    rating: 4.6,
    jobs: 198,
    years: 5,
    specialisms: ["Full cut", "Fade + line-up"],
    bio: "Bristol's go-to mobile barber. Reliable, talented, friendly.",
    gallery: ["u", "v", "w", "x"],
    reviews: [
      { name: "Joe P.", rating: 5, comment: "Saved me before an important meeting." },
    ],
  },
];
