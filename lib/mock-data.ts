import type { TattooDesign } from "@/lib/products";

// All storefront imagery is served by this site. Never depend on raw GitHub URLs:
// the repository may be made private and originals must not be exposed by GitHub.
const asset = (path: string) => `/assets/${path}`;
const source = (filename: string) => {
  const previews: Record<string, string> = {
    "Bublinová zrzka v akvarelu.png": "mrs-beer.jpg",
    "Vodní portrét a tetovací variace.png": "mrs-beer.jpg",
    "Snímek obrazovky 2026-10-15 092238.png": "goodbye-london.jpg",
    "Čtyřpanelová přehlídka akvarelových tetování (1).png": "goodbye-london.jpg",
    "Tanková koruna_ portrét v inkoustu.png": "war-inside.jpg",
    "Tattooový kolážový panel s tankem a inkoustem.png": "war-inside.jpg",
    "Výrazný portrét v proudu barev.png": "brain-heart.jpg",
    "Abstraktní portréty v tetování.png": "brain-heart.jpg",
    "Srdce ženy a lva_ tattoo portfolio (1).png": "faces-within.jpg",
    "Válečný portrét s tanky a rohy.png": "war-mask-preview.webp",
    "Komiksový portrét v inkoustových tetováních (1).png": "war-mask-preview.webp",
  };
  return asset(previews[filename] ?? "grid-archive.jpg");
};

const sharedSizes = {
  mini: { price: 9, label: "Mini — 1,200 px", details: "Digital PNG export with a 1,200 px longest edge. Approx. 10.2 cm at 300 DPI; the other edge follows the artwork's original proportions." },
  small: { price: 19, label: "Small — 2,000 px", details: "Digital PNG export with a 2,000 px longest edge. Approx. 16.9 cm at 300 DPI; the other edge follows the artwork's original proportions." },
  detailed: { price: 39, label: "Detailed — 3,200 px", details: "Digital PNG export with a 3,200 px longest edge. Approx. 27.1 cm at 300 DPI; the other edge follows the artwork's original proportions." },
  premium: { price: 79, label: "Premium — 4,000 px", details: "Digital PNG export with a 4,000 px longest edge. Approx. 33.9 cm at 300 DPI; the other edge follows the artwork's original proportions." },
  collection: { price: 149, label: "Complete Size Collection — 1,200 / 2,000 / 3,200 / 4,000 px", details: "Intended package: all four PNG size exports (1,200, 2,000, 3,200 and 4,000 px longest edge), each preserving the artwork's original proportions." },
};

export const tattooDesigns: TattooDesign[] = [
  {
    id: "sea-dragons", title: "Assimilation — Seahorses", slug: "assimilation-seahorses",
    category: "Original Tattoo Artwork",
    description: "The linked seahorse artwork from the public ART TO INK gallery.",
    gridImage: asset("assimilation-model.webp"),
    checkoutImage: asset("assimilation-original-lotus.webp"),
    media: {
      colour: asset("assimilation-original-lotus.webp"),
      blackAndWhite: asset("seahorses-black-white-presentation.jpg"),
      onSkin: asset("assimilation-model.webp"),
    }, sizes: sharedSizes,
  },
  {
    id: "mrs-beer", title: "MRS Beer", slug: "mrs-beer",
    category: "Original Tattoo Artwork",
    description: "A flowing copper-red portrait with a bright, expressive finish.",
    gridImage: source("Bublinová zrzka v akvarelu.png"),
    checkoutImage: source("Bublinová zrzka v akvarelu.png"),
    media: {
      colour: source("Bublinová zrzka v akvarelu.png"),
      blackAndWhite: source("Vodní portrét a tetovací variace.png"),
      onSkin: source("Bublinová zrzka v akvarelu.png"),
    }, sizes: sharedSizes,
  },
  {
    id: "goodbye-london", title: "Good Bye, London", slug: "good-bye-london",
    category: "Original Tattoo Artwork",
    description: "A red-coated figure set against the expressive London-inspired background.",
    gridImage: source("Snímek obrazovky 2026-10-15 092238.png"),
    checkoutImage: source("Snímek obrazovky 2026-10-15 092238.png"),
    media: {
      colour: source("Snímek obrazovky 2026-10-15 092238.png"),
      blackAndWhite: source("Čtyřpanelová přehlídka akvarelových tetování (1).png"),
      onSkin: source("Snímek obrazovky 2026-10-15 092238.png"),
    }, sizes: sharedSizes,
  },
  {
    id: "war-inside", title: "War Inside", slug: "war-inside",
    category: "Original Tattoo Artwork",
    description: "A dramatic portrait built around the helmet and inner-conflict motif.",
    gridImage: source("Tanková koruna_ portrét v inkoustu.png"),
    checkoutImage: source("Tanková koruna_ portrét v inkoustu.png"),
    media: {
      colour: source("Tanková koruna_ portrét v inkoustu.png"),
      blackAndWhite: source("Tattooový kolážový panel s tankem a inkoustem.png"),
      onSkin: source("Tanková koruna_ portrét v inkoustu.png"),
    }, sizes: sharedSizes,
  },
  {
    id: "brain-heart", title: "Brain Heart", slug: "brain-heart",
    category: "Original Tattoo Artwork",
    description: "A vivid female portrait with blue eyes and energetic colour.",
    gridImage: source("Výrazný portrét v proudu barev.png"),
    checkoutImage: source("Výrazný portrét v proudu barev.png"),
    media: {
      colour: source("Výrazný portrét v proudu barev.png"),
      blackAndWhite: source("Abstraktní portréty v tetování.png"),
      onSkin: source("Výrazný portrét v proudu barev.png"),
    }, sizes: sharedSizes,
  },
  {
    id: "lion-heart", title: "Lion Heart", slug: "lion-heart",
    category: "Original Tattoo Artwork",
    description: "A layered lion-and-woman portrait in warm, expressive tones.",
    gridImage: asset("lion-heart-1.png"),
    checkoutImage: asset("lion-heart-1.png"),
    media: {
      colour: asset("lion-heart-1.png"),
      blackAndWhite: asset("lion-heart-2.png"),
      onSkin: asset("lion-heart-1.png"),
    }, sizes: sharedSizes,
  },
  {
    id: "faces-within", title: "Aura of Pete", slug: "aura-of-pete",
    category: "Original Tattoo Artwork",
    description: "The original golden woman-and-lion artwork, prepared for tattoo artists.",
    gridImage: asset("faces-within.jpg"),
    checkoutImage: asset("faces-within.jpg"),
    media: {
      colour: asset("faces-within.jpg"),
      blackAndWhite: asset("faces-within.jpg"),
      onSkin: asset("faces-within.jpg"),
    }, sizes: sharedSizes,
  },
  {
    id: "war-mask", title: "War Mask", slug: "war-mask",
    category: "Original Tattoo Artwork",
    description: "A comic-style helmet portrait. Choose a file version and size to order the original digital artwork.",
    gridImage: source("Válečný portrét s tanky a rohy.png"),
    checkoutImage: source("Válečný portrét s tanky a rohy.png"),
    media: {
      colour: source("Válečný portrét s tanky a rohy.png"),
      blackAndWhite: source("Komiksový portrét v inkoustových tetováních (1).png"),
      onSkin: source("Válečný portrét s tanky a rohy.png"),
    }, sizes: sharedSizes,
  },
];
