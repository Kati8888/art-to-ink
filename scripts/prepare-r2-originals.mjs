import sharp from "sharp";
import { readdir, readFile, mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

const ROOT = process.cwd();
const OUTPUT = path.join(ROOT, "ART-TO-INK-R2-UPLOAD");
const DESIGNS = [
  "brain-heart", "lion-heart", "aura-of-pete", "war-mask",
  "assimilation-seahorses", "mrs-beer", "goodbye-london", "war-inside",
];

// Folder/file-name hints only associate sources; the script refuses ambiguous matches.
const HINTS = {
  "brain-heart": ["brain-heart", "golden-heart"],
  "lion-heart": ["lion-heart", "lion-portrait"],
  "aura-of-pete": ["aura-of-pete", "aura", "pete", "portrait-colour"],
  "war-mask": ["war-mask", "tank-portrait"],
  "assimilation-seahorses": ["assimilation-seahorses", "seahorses"],
  "mrs-beer": ["mrs-beer", "redhead-watercolour"],
  "goodbye-london": ["goodbye-london", "london-bridge"],
  "war-inside": ["war-inside", "war-portrait"],
};
const BW_SEAHORSES = path.join(ROOT, "assets", "02-seahorses-black-white-transparent-original.png");\nconst COLOR_SEAHORSES = path.join(ROOT, "assets", "01-seahorses-colour-transparent-original.png");

async function walk(dir) {
  let entries;
  try { entries = await readdir(dir, { withFileTypes: true }); }
  catch (error) { if (error.code === "ENOENT") return []; throw error; }
  const found = [];
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) found.push(...await walk(full));
    else if (entry.isFile() && /^(master|large)\.png$/i.test(entry.name)) found.push(full);
  }
  return found;
}

async function inspect(file) {
  const input = await readFile(file);
  const image = sharp(input);
  const meta = await image.metadata();
  const { data, info } = await image.ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  let transparentPixels = 0;
  for (let i = 3; i < data.length; i += info.channels) if (data[i] < 255) transparentPixels++;
  return {
    file, input, width: meta.width ?? 0, height: meta.height ?? 0,
    hasAlpha: Boolean(meta.hasAlpha), transparentPixels,
    transparent: Boolean(meta.hasAlpha && transparentPixels > 0),
    longEdge: Math.max(meta.width ?? 0, meta.height ?? 0),
  };
}

const candidates = [];
for (const root of ["prepared-artwork", "assets"]) {
  for (const file of await walk(path.join(ROOT, root))) candidates.push(await inspect(file));
}
// Canonical seahorses original uses a descriptive filename rather than master.png/large.png.
if (!candidates.some(c => c.file === COLOR_SEAHORSES)) candidates.push(await inspect(COLOR_SEAHORSES));

console.log("\nSOURCE AUDIT — master.png / large.png");
console.log("| Soubor | Rozlišení | hasAlpha | Průhledné pixely |");
console.log("|---|---:|:---:|---:|");
for (const c of candidates) {
  console.log(`| ${path.relative(ROOT, c.file)} | ${c.width} × ${c.height} | ${c.hasAlpha} | ${c.transparentPixels.toLocaleString("en-US")} |`);
}

function score(candidate, hints) {
  const normalized = path.relative(ROOT, candidate.file).toLowerCase().replaceAll("_", "-");
  return hints.reduce((n, hint) => n + (normalized.includes(hint) ? hint.length + 10 : 0), 0);
}
function selectColor(design) {
  const hints = HINTS[design];
  const matched = candidates
    .filter(c => c.transparent && score(c, hints) > 0)
    .sort((a, b) => score(b, hints) - score(a, hints) || b.longEdge - a.longEdge);
  if (!matched.length) throw new Error(`No transparent master.png/large.png source matched ${design}. Check HINTS/source assets.`);
  const bestScore = score(matched[0], hints);
  const tied = matched.filter(c => score(c, hints) === bestScore && c.longEdge === matched[0].longEdge);
  if (tied.length > 1) throw new Error(`Ambiguous source for ${design}: ${tied.map(x => path.relative(ROOT, x.file)).join(", ")}`);
  return matched[0];
}

await mkdir(OUTPUT, { recursive: true });
const missing = [];
for (const design of DESIGNS) {
  const color = selectColor(design);
  const colorOut = path.join(OUTPUT, design, "color", "original.png");
  await mkdir(path.dirname(colorOut), { recursive: true });
  await writeFile(colorOut, color.input);

  const bwOut = path.join(OUTPUT, design, "bw", "original.png");
  await mkdir(path.dirname(bwOut), { recursive: true });
  if (design === "assimilation-seahorses") {
    const bw = await inspect(BW_SEAHORSES);
    if (!bw.transparent) throw new Error("Existing seahorses BW source does not contain real transparent pixels.");
    await writeFile(bwOut, bw.input);
  } else {
    // Preserve the source alpha channel; apply a restrained tonal contrast lift for tattoo linework.
    const bw = await sharp(color.input)
      .rotate()
      .greyscale()
      .linear(1.18, -18)
      .png({ compressionLevel: 9, adaptiveFiltering: true })
      .toBuffer();
    await writeFile(bwOut, bw);
  }

  const colorMeta = await sharp(colorOut).metadata();
  const bwMeta = await sharp(bwOut).metadata();
  const colorOk = color.transparent && color.longEdge >= 3000;
  const bwInspect = await inspect(bwOut);
  const bwOk = bwInspect.transparent && bwInspect.longEdge >= 3000;
  if (!colorOk || !bwOk) missing.push({ design, color: !colorOk, bw: !bwOk });
  console.log(`\nREADY ${design}: color ${colorMeta.width}×${colorMeta.height}; bw ${bwMeta.width}×${bwMeta.height}`);
}

console.log(`\nCreated source pack: ${path.relative(ROOT, OUTPUT)}`);
if (missing.length) {
  console.log("\nNEVYHOVUJÍCÍ MOTIVY (chybí průhlednost nebo alespoň 3000 px):");
  for (const item of missing) console.log(`- ${item.design}: ${[item.color ? "color" : "", item.bw ? "bw" : ""].filter(Boolean).join(", ")}`);
} else console.log("\nVšech 8 motivů má průhlednost a alespoň 3000 px na delší straně.");
