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
    id: "sea-dragons", title: "Assimilation — Seahorses", slug: "assimilation-seahorses",
    category: "Original Tattoo Artwork",
    description: "The linked seahorse artwork from the public ART TO INK gallery.",
    gridImage: preview("product-seahorses-no-text.webp"),
    checkoutImage: preview("product-seahorses-no-text.webp"),
    media: {
      colour: preview("product-seahorses-no-text.webp"),
      blackAndWhite: preview("product-seahorses-bw.webp"),
      onSkin: asset("assimilation-seahorses-on-skin.webp"),
      detailPreview: asset("assimilation-seahorses-detail.webp"),
    }, sizes: sharedSizes,
  },
  {
    id: "mrs-beer", title: "MRS Beer", slug: "mrs-beer",
    category: "Original Tattoo Artwork",
    description: "A flowing copper-red portrait with a bright, expressive finish.",
    gridImage: preview("product-mrs-beer.webp"),
    checkoutImage: preview("product-mrs-beer.webp"),
    media: {
      colour: preview("product-mrs-beer.webp"),
      blackAndWhite: preview("product-mrs-beer-bw.webp"),
      onSkin: asset("mrs-beer-on-skin.webp"),
    }, sizes: sharedSizes,
  },
  {
    id: "goodbye-london", title: "Good Bye, London", slug: "good-bye-london",
    category: "Original Tattoo Artwork",
    description: "A red-coated figure set against the expressive London-inspired background.",
    gridImage: preview("product-goodbye-london.webp"),
    checkoutImage: preview("product-goodbye-london.webp"),
    media: {
      colour: preview("product-goodbye-london.webp"),
      blackAndWhite: preview("product-goodbye-london-bw.webp"),
      onSkin: asset("goodbye-london-on-skin.webp"),
    }, sizes: sharedSizes,
  },
  {
    id: "war-inside", title: "War Inside", slug: "war-inside",
    category: "Original Tattoo Artwork",
    description: "A dramatic portrait built around the helmet and inner-conflict motif.",
    gridImage: preview("product-war-inside.webp"),
    checkoutImage: preview("product-war-inside.webp"),
    media: {
      colour: preview("product-war-inside.webp"),
      blackAndWhite: preview("product-war-inside-bw.webp"),
      onSkin: asset("war-inside-on-skin.webp"),
      detailPreview: asset("war-inside-detail.webp"),
    }, sizes: sharedSizes,
  },
  {
    id: "brain-heart", title: "Brain Heart", slug: "brain-heart",
    category: "Original Tattoo Artwork",
    description: "A vivid female portrait with blue eyes and energetic colour.",
    gridImage: preview("product-brain-heart.webp"),
    checkoutImage: preview("product-brain-heart.webp"),
    media: {
      colour: preview("product-brain-heart.webp"),
      blackAndWhite: preview("product-brain-heart-bw.webp"),
      onSkin: asset("brain-heart-on-skin.webp"),
    }, sizes: sharedSizes,
  },
  {
    id: "lion-heart", title: "Lion Heart", slug: "lion-heart",
    category: "Original Tattoo Artwork",
    description: "A layered lion-and-woman portrait in warm, expressive tones.",
    gridImage: preview("product-lion-heart.webp"),
    checkoutImage: preview("product-lion-heart.webp"),
    media: {
      colour: preview("product-lion-heart.webp"),
      blackAndWhite: preview("product-lion-heart-bw.webp"),
      onSkin: asset("lion-heart-on-skin.webp"),
      detailPreview: asset("lion-heart-detail.webp"),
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
      onSkin: asset("aura-of-pete-on-skin.webp"),
    }, sizes: sharedSizes,
  },
  {
    id: "war-mask", title: "War Mask", slug: "war-mask",
    category: "Original Tattoo Artwork",
    description: "A comic-style helmet portrait. Choose a file version and size to order the original digital artwork.",
    gridImage: preview("product-war-mask.webp"),
    checkoutImage: preview("product-war-mask.webp"),
    media: {
      colour: preview("product-war-mask.webp"),
      blackAndWhite: preview("product-war-mask-bw.webp"),
      onSkin: asset("war-mask-on-skin.webp"),
      detailPreview: asset("war-mask-detail.webp"),
    }, sizes: sharedSizes,
  },
];
