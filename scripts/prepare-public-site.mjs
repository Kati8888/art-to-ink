import { mkdirSync, readdirSync, copyFileSync, readFileSync, writeFileSync } from "node:fs";
import { join, extname } from "node:path";
import { statSync } from "node:fs";
import sharp from "sharp";

const root = process.cwd();
const publicDir = join(root, "public");
const publicAssets = join(publicDir, "assets");
const sourceAssets = join(root, "assets");
mkdirSync(publicAssets, { recursive: true });
for (const entry of readdirSync(sourceAssets, { withFileTypes: true })) {
  if (!entry.isFile() || !/\.(png|jpe?g|webp|gif|svg|avif)$/i.test(extname(entry.name))) continue;
  if (/(original|master|print|300dpi)/i.test(entry.name) || statSync(join(sourceAssets, entry.name)).size > 1_200_000) continue;
  copyFileSync(join(sourceAssets, entry.name), join(publicAssets, entry.name));
}

// Build public, low-resolution previews from the exact original gallery artwork.
// Full-resolution downloadable files remain in the private ARTWORK_FILES KV binding.
const productPreviews = [
  ["Asimilace_morsti_konici_pouze_oriznuto.png", "product-seahorses.webp"],
  ["assimilation-seahorses-no-text.png", "product-seahorses-no-text.webp"],
  ["assimilation-seahorses-no-text.png", "product-seahorses-no-text.webp"],
  ["assets/02-seahorses-black-white-transparent-original.png", "product-seahorses-bw.webp"],
  ["assets/lion-heart-1.png", "product-lion-heart.webp"],
  ["assets/lion-heart-2.png", "product-lion-heart-bw.webp"],
  ["images/Bublinová zrzka v akvarelu.png", "product-mrs-beer.webp"],
  ["images/Vodní portrét a tetovací variace.png", "product-mrs-beer-bw.webp"],
  ["images/Snímek obrazovky 2026-10-15 092238.png", "product-goodbye-london.webp"],
  ["images/Čtyřpanelová přehlídka akvarelových tetování (1).png", "product-goodbye-london-bw.webp"],
  ["images/Tanková koruna_ portrét v inkoustu.png", "product-war-inside.webp"],
  ["images/Tattooový kolážový panel s tankem a inkoustem.png", "product-war-inside-bw.webp"],
  ["images/Výrazný portrét v proudu barev.png", "product-brain-heart.webp"],
  ["images/Abstraktní portréty v tetování.png", "product-brain-heart-bw.webp"],
  ["Zlaté srdce ženy a lva (1).png", "product-aura-of-pete.webp"],
  ["Srdce ženy a lva_ tattoo portfolio (1).png", "product-aura-of-pete-bw.webp"],
  ["images/Válečný portrét s tanky a rohy.png", "product-war-mask.webp"],
  ["images/Komiksový portrét v inkoustových tetováních (1).png", "product-war-mask-bw.webp"],
];
// Publish the four matching secondary detail previews used beneath each On Skin image.
const detailPreviews = [
  ["prepared-artwork/seahorses/detail.webp", "assimilation-seahorses-detail.webp"],
  ["prepared-artwork/tank-portrait/detail.webp", "war-inside-detail.webp"],
  ["prepared-artwork/lion-portrait/detail.webp", "lion-heart-detail.webp"],
  ["prepared-artwork/war-portrait/detail.webp", "war-mask-detail.webp"],
];
for (const [source, output] of detailPreviews) {
  copyFileSync(join(root, source), join(publicAssets, output));
}

for (const [source, output] of productPreviews) {
  const inputPath = join(root, source);
  await sharp(inputPath)
    .rotate()
    .resize({ width: 900, withoutEnlargement: true })
    .webp({ quality: 82, effort: 5 })
    .toFile(join(publicAssets, output));
}
copyFileSync(join(root, "Muj_stanek_25MB (2).mp4"), join(publicDir, "Muj_stanek_25MB (2).mp4"));
writeFileSync(join(publicDir, "legacy.html"), readFileSync(join(root, "index.html"), "utf8"), "utf8");
console.log("Prepared storefront and optimized 900px WebP previews from original product artwork.");
