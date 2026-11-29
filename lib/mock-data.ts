import type { TattooDesign } from "@/lib/products";

// All storefront imagery is served by this site. Never depend on raw GitHub URLs:
// the repository may be made private and originals must not be exposed by GitHub.
const asset = (path: string) => `/assets/${path}`;
const preview = (filename: string) => asset(filename);

const sharedSizes = {
  mini: { price: 9, label: "Mini — 1,200 px", details: "Digital PNG export with a 1,200 px longest edge. Approx. 10.2 cm at 300 DPI; the other edge follows the artwork's original proportions." },
  small: { price: 19, label: "Small — 2,000 px", details: "Digital PNG export with a 2,000 px longest edge. Approx. 16.9 cm at 300 DPI; the other edge follows the artwork's original proportions." },
  detailed: { price: 39, label: "Detailed — 3,200 px", details: "Digital PNG export with a 3,200 px longest edge. Approx. 27.1 cm at 300 DPI; the other edge follows the artwork's original proportions." },
  premium: { price: 79, label: "Premium — 4,000 px", details: "Digital PNG export with a 4,000 px longest edge. Approx. 33.9 cm at 300 DPI; the other edge follows the artwork's original proportions." },
  collection: { price: 149, label: "Complete Size Collection — 1,200 / 2,000 / 3,200 / 4,000 px", details: "Intended package: all four PNG size exports (1,200, 2,000, 3,200 and 4,000 px longest edge), each preserving the artwork's original proportions." },
};

export const tattooDesigns: TattooDesign[] = [
  {
    id: "brain-heart", title: "Brain Heart", slug: "brain-heart",
    category: "Original Tattoo Artwork",
    description: "A vivid female portrait with blue eyes and energetic colour.",
    gridImage: preview("brain-heart.jpg"),
    checkoutImage: preview("brain-heart.jpg"),
    media: {
      colour: preview("brain-heart.jpg"),
      blackAndWhite: preview("brain-heart-concept.png"),
      onSkin: asset("aura-of-pete-on-skin.webp"),
    }, sizes: sharedSizes,
  },
  {
    id: "lion-heart", title: "Lion Heart", slug: "lion-heart",
    category: "Original Tattoo Artwork",
    description: "A layered lion-and-woman portrait in warm, expressive tones.",
    gridImage: preview("lion-heart-1.png"),
    checkoutImage: preview("lion-heart-1.png"),
    media: {
      colour: preview("lion-heart-1.png"),
      blackAndWhite: preview("lion-heart-2.png"),
      onSkin: asset("lion-heart-on-skin.webp"),
    }, sizes: sharedSizes,
  },
  {
    id: "faces-within", title: "Aura of Pete", slug: "aura-of-pete",
    category: "Original Tattoo Artwork",
    description: "The original golden woman-and-lion artwork, prepared for tattoo artists.",
    gridImage: preview("product-aura-of-pete.webp"),
    checkoutImage: preview("product-aura-of-pete.webp"),
    media: {
      colour: preview("product-aura-of-pete.webp"),
      blackAndWhite: preview("product-aura-of-pete.webp"),
      onSkin: asset("mrs-beer-on-skin.webp"),
    }, sizes: sharedSizes,
  },
  {
    id: "war-mask", title: "War Mask", slug: "war-mask",
    category: "Original Tattoo Artwork",
    description: "A comic-style helmet portrait. Choose a file version and size to order the original digital artwork.",
    gridImage: preview("war-mask-preview.webp"),
    checkoutImage: preview("war-mask-preview.webp"),
    media: {
      colour: preview("war-mask-preview.webp"),
      blackAndWhite: preview("war-mask-preview.webp"),
      onSkin: asset("war-mask-on-skin.webp"),
    }, sizes: sharedSizes,
  },
  {
    id: "sea-dragons", title: "Assimilation — Seahorses", slug: "assimilation-seahorses",
    category: "Original Tattoo Artwork",
    description: "The linked seahorse artwork from the public ART TO INK gallery.",
    gridImage: preview("assimilation-seahorses-no-text.png"),
    checkoutImage: preview("assimilation-seahorses-no-text.png"),
    media: {
      colour: preview("assimilation-seahorses-no-text.png"),
      blackAndWhite: preview("seahorses-black-white-presentation.jpg"),
      onSkin: asset("assimilation-seahorses-on-skin.webp"),
    }, sizes: sharedSizes,
  },
  {
    id: "mrs-beer", title: "MRS Beer", slug: "mrs-beer",
    category: "Original Tattoo Artwork",
    description: "A flowing copper-red portrait with a bright, expressive finish.",
    gridImage: preview("prepared-mrs-beer.webp"),
    checkoutImage: preview("prepared-mrs-beer.webp"),
    media: {
      colour: preview("prepared-mrs-beer.webp"),
      blackAndWhite: preview("mrs-beer-concept.png"),
      onSkin: asset("brain-heart-on-skin.webp"),
    }, sizes: sharedSizes,
  },
  {
    id: "goodbye-london", title: "Good Bye, London", slug: "good-bye-london",
    category: "Original Tattoo Artwork",
    description: "A red-coated figure set against the expressive London-inspired background.",
    gridImage: preview("goodbye-london-clean.png"),
    checkoutImage: preview("goodbye-london-clean.png"),
    media: {
      colour: preview("goodbye-london-clean.png"),
      blackAndWhite: preview("goodbye-london-concept.png"),
      onSkin: asset("goodbye-london-on-skin.webp"),
    }, sizes: sharedSizes,
  },
  {
    id: "war-inside", title: "War Inside", slug: "war-inside",
    category: "Original Tattoo Artwork",
    description: "A dramatic portrait built around the helmet and inner-conflict motif.",
    gridImage: preview("prepared-war-inside.webp"),
    checkoutImage: preview("prepared-war-inside.webp"),
    media: {
      colour: preview("prepared-war-inside.webp"),
      blackAndWhite: preview("prepared-war-inside.webp"),
      onSkin: asset("war-inside-on-skin.webp"),
    }, sizes: sharedSizes,
  }rt type { TattooDesign } from "@/lib/products";

// All storefront imagery is served by this site. Never depend on raw GitHub URLs:
// the repository may be made private and originals must not be exposed by GitHub.
const asset = (path: string) => `/assets/${path}`;
const preview = (filename: string) => asset(filename);

const sharedSizes = {
  mini: { price: 9, label: "Mini — 1,200 px", details: "Digital PNG export with a 1,200 px longest edge. Approx. 10.2 cm at 300 DPI; the other edge follows the artwork's original proportions." },
  small: { price: 19, label: "Small — 2,000 px", details: "Digital PNG export with a 2,000 px longest edge. Approx. 16.9 cm at 300 DPI; the other edge follows the artwork's original proportions." },
  detailed: { price: 39, label: "Detailed — 3,200 px", details: "Digital PNG export with a 3,200 px longest edge. Approx. 27.1 cm at 300 DPI; the other edge follows the artwork's original proportions." },
  premium: { price: 79, label: "Premium — 4,000 px", details: "Digital PNG export with a 4,000 px longest edge. Approx. 33.9 cm at 300 DPI; the other edge follows the artwork's original proportions." },
  collection: { price: 149, label: "Complete Size Collection — 1,200 / 2,000 / 3,200 / 4,000 px", details: "Intended package: all four PNG size exports (1,200, 2,000, 3,200 and 4,000 px longest edge), each preserving the artwork's original proportions." },
};

export const tattooDesigns: TattooDesign[] = [
  {
    id: "brain-heart", title: "Brain Heart", slug: "brain-heart",
    category: "Original Tattoo Artwork",
    description: "A vivid female portrait with blue eyes and energetic colour.",
    gridImage: preview("brain-heart.jpg"),
    checkoutImage: preview("brain-heart.jpg"),
    media: {
      colour: preview("brain-heart.jpg"),
      blackAndWhite: preview("brain-heart-concept.png"),
      onSkin: asset("aura-of-pete-on-skin.webp"),
    }, sizes: sharedSizes,
  },
  {
    id: "lion-heart", title: "Lion Heart", slug: "lion-heart",
    category: "Original Tattoo Artwork",
    description: "A layered lion-and-woman portrait in warm, expressive tones.",
    gridImage: preview("lion-heart-1.png"),
    checkoutImage: preview("lion-heart-1.png"),
    media: {
      colour: preview("lion-heart-1.png"),
      blackAndWhite: preview("lion-heart-2.png"),
      onSkin: asset("lion-heart-on-skin.webp"),
    }, sizes: sharedSizes,
  },
  {
    id: "faces-within", title: "Aura of Pete", slug: "aura-of-pete",
    category: "Original Tattoo Artwork",
    description: "The original golden woman-and-lion artwork, prepared for tattoo artists.",
    gridImage: preview("product-aura-of-pete.webp"),
    checkoutImage: preview("product-aura-of-pete.webp"),
    media: {
      colour: preview("product-aura-of-pete.webp"),
      blackAndWhite: preview("product-aura-of-pete.webp"),
      onSkin: asset("mrs-beer-on-skin.webp"),
    }, sizes: sharedSizes,
  },
  {
    id: "war-mask", title: "War Mask", slug: "war-mask",
    category: "Original Tattoo Artwork",
    description: "A comic-style helmet portrait. Choose a file version and size to order the original digital artwork.",
    gridImage: preview("war-mask-preview.webp"),
    checkoutImage: preview("war-mask-preview.webp"),
    media: {
      colour: preview("war-mask-preview.webp"),
      blackAndWhite: preview("war-mask-preview.webp"),
      onSkin: asset("war-mask-on-skin.webp"),
    }, sizes: sharedSizes,
  },
  {
    id: "sea-dragons", title: "Assimilation — Seahorses", slug: "assimilation-seahorses",
    category: "Original Tattoo Artwork",
    description: "The linked seahorse artwork from the public ART TO INK gallery.",
    gridImage: preview("assimilation-seahorses-no-text.png"),
    checkoutImage: preview("assimilation-seahorses-no-text.png"),
    media: {
      colour: preview("assimilation-seahorses-no-text.png"),
      blackAndWhite: preview("seahorses-black-white-presentation.jpg"),
      onSkin: asset("assimilation-seahorses-on-skin.webp"),
    }, sizes: sharedSizes,
  },
  {
    id: "mrs-beer", title: "MRS Beer", slug: "mrs-beer",
    category: "Original Tattoo Artwork",
    description: "A flowing copper-red portrait with a bright, expressive finish.",
    gridImage: preview("prepared-mrs-beer.webp"),
    checkoutImage: preview("prepared-mrs-beer.webp"),
    media: {
      colour: preview("prepared-mrs-beer.webp"),
      blackAndWhite: preview("mrs-beer-concept.png"),
      onSkin: asset("brain-heart-on-skin.webp"),
    }, sizes: sharedSizes,
  },
  {
    id: "goodbye-london", title: "Good Bye, London", slug: "good-bye-london",
    category: "Original Tattoo Artwork",
    description: "A red-coated figure set against the expressive London-inspired background.",
    gridImage: preview("goodbye-london-clean.png"),
    checkoutImage: preview("goodbye-london-clean.png"),
    media: {
      colour: preview("goodbye-london-clean.png"),
      blackAndWhite: preview("goodbye-london-concept.png"),
      onSkin: asset("goodbye-london-on-skin.webp"),
    }, sizes: sharedSizes,
  },
  {
    id: "war-inside", title: "War Inside", slug: "war-inside",
    category: "Original Tattoo Artwork",
    description: "A dramatic portrait built around the helmet and inner-conflict motif.",
    gridImage: preview("war-inside.jpg"),
    checkoutImage: preview("war-inside.jpg"),
    media: {
      colour: preview("war-inside.jpg"),
      blackAndWhite: preview("war-inside.jpg"),
      onSkin: asset("war-inside-on-skin.webp"),
    }, sizes: sharedSizes,
  }
];
