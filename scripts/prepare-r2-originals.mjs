import sharp from "sharp";
import { readdir, readFile, mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

const ROOT = process.cwd();
const OUTPUT = path.join(ROOT, "ART-TO-INK-R2-UPLOAD");
const INBOX = path.join(ROOT, "originals-inbox");
const DESIGNS = [
  "brain-heart", "lion-heart", "aura-of-pete", "war-mask",
  "assimilation-seahorses", "mrs-beer", "goodbye-london", "war-inside",
];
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
const SEAHORSES_COLOR = path.join(ROOT, "assets", "01-seahorses-colour-transparent-original.png");
const SEAHORSES_BW = path.join(ROOT, "assets", "02-seahorses-black-white-transparent-original.png");
const SKIP_DIRS = new Set([".git", "node_modules", ".next", ".vercel", "ART-TO-INK-R2-UPLOAD"]);

async function walk(dir) {
  let entries;
  try { entries = await readdir(dir, { withFileTypes: true }); }
  catch (error) { if (error.code === "ENOENT") return []; throw error; }
  const found = [];
  for (const entry of entries) {
    if (entry.isDirectory() && SKIP_DIRS.has(entry.name)) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) found.push(...await walk(full));
    else if (entry.isFile() && entry.name.toLowerCase().endsWith(".png")) found.push(full);
  }
  return found;
}

async function inspect(file) {
  const input = await readFile(file);
  const meta = await sharp(input).metadata();
  const { data, info } = await sharp(input).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  let transparentPixels = 0;
  for (let i = 3; i < data.length; i += info.channels) if (data[i] < 255) transparentPixels++;
  return {
    file, input, width: meta.width ?? 0, height: meta.height ?? 0,
    hasAlpha: Boolean(meta.hasAlpha), transparentPixels,
    transparent: transparentPixels > 0,
    longEdge: Math.max(meta.width ?? 0, meta.height ?? 0),
  };
}

const pngFiles = await walk(ROOT);
const inspected = [];
for (const file of pngFiles) {
  try { inspected.push(await inspect(file)); }
  catch (error) { console.warn(`SKIP unreadable PNG ${path.relative(ROOT, file)}: ${error.message}`); }
}

function normalized(file) {
  return path.relative(ROOT, file).toLowerCase().replaceAll("_", "-");
}
function matchesDesign(item, design) {
  const name = normalized(item.file);
  return HINTS[design].some(hint => name.includes(hint));
}
function displayTransparency(item) {
  return item.transparent ? "ANO" : "NE";
}
function printAuditTable() {
  console.log("\nKOMPLETNÍ AUDIT PNG — kandidáti pro všech 8 motivů");
  console.log("| Motiv | Soubor | Rozměry (px) | Průhledné pozadí |");
  console.log("|---|---|---:|:---:|");
  for (const design of DESIGNS) {
    const matches = inspected.filter(item => matchesDesign(item, design));
    if (!matches.length) {
      console.log(`| ${design} | — žádný pojmenovaný PNG kandidát — | — | — |`);
      continue;
    }
    for (const item of matches) {
      console.log(`| ${design} | ${path.relative(ROOT, item.file)} | ${item.width} × ${item.height} | ${displayTransparency(item)} |`);
    }
  }
  console.log(`\nProhledáno PNG souborů v repozitáři: ${pngFiles.length}; úspěšně analyzováno: ${inspected.length}.`);
}
printAuditTable();

function chooseColor(design) {
  // Explicitly named final originals in inbox always take priority over repository assets.
  const inboxPath = path.join(INBOX, `${design}.png`);
  const inbox = inspected.find(item => path.resolve(item.file) === path.resolve(inboxPath));
  if (inbox) return inbox;

  // These two seahorse files are the previously verified canonical originals.
  if (design === "assimilation-seahorses") {
    return inspected.find(item => path.resolve(item.file) === path.resolve(SEAHORSES_COLOR));
  }

  // Legacy automatic selection is intentionally restricted to files explicitly named
  // master.png / large.png; concept images and mockups are audit-only, never auto-selected.
  const eligible = inspected.filter(item =>
    matchesDesign(item, design) &&
    /^(master|large)\.png$/i.test(path.basename(item.file)) &&
    item.transparent
  ).sort((a, b) => b.longEdge - a.longEdge);
  if (!eligible.length) return null;
  if (eligible.length > 1 && eligible[0].longEdge === eligible[1].longEdge) {
    console.warn(`AMBIGUOUS ${design}: ${eligible.filter(x => x.longEdge === eligible[0].longEdge).map(x => path.relative(ROOT, x.file)).join(", ")}`);
    return null;
  }
  return eligible[0];
}

await mkdir(OUTPUT, { recursive: true });
const problems = [];
for (const design of DESIGNS) {
  const color = chooseColor(design);
  if (!color) {
    problems.push(`${design}: chybí jednoznačný finální barevný originál; vlož ${design}.png do originals-inbox/`);
    console.log(`\nMISSING ${design}: barevný originál nebyl bezpečně vybrán; pokračuji dalším motivem.`);
    continue;
  }
  if (!color.transparent || color.longEdge < 3000) {
    problems.push(`${design}: ${path.relative(ROOT, color.file)} nesplňuje průhlednost / min. 3000 px (má ${color.width}×${color.height})`);
    console.log(`\nINVALID ${design}: ${path.relative(ROOT, color.file)} — ${color.width}×${color.height}, průhlednost: ${color.transparent ? "ANO" : "NE"}; přeskočeno.`);
    continue;
  }

  const colorOut = path.join(OUTPUT, design, "color", "original.png");
  const bwOut = path.join(OUTPUT, design, "bw", "original.png");
  await mkdir(path.dirname(colorOut), { recursive: true });
  await mkdir(path.dirname(bwOut), { recursive: true });
  await writeFile(colorOut, color.input);

  if (design === "assimilation-seahorses") {
    const bw = inspected.find(item => path.resolve(item.file) === path.resolve(SEAHORSES_BW));
    if (!bw || !bw.transparent || bw.longEdge < 3000) {
      problems.push("assimilation-seahorses: ověřený černobílý originál chybí nebo nesplňuje požadavky");
      console.log("\nINVALID assimilation-seahorses: BW originál chybí / nemá průhlednost / má méně než 3000 px.");
      continue;
    }
    await writeFile(bwOut, bw.input);
  } else {
    // Generate monochrome from the chosen color original while preserving its alpha channel.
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
  const bwAudit = await inspect(bwOut);
  if (!bwAudit.transparent || bwAudit.longEdge < 3000) {
    problems.push(`${design}: vygenerovaná BW verze nesplňuje průhlednost / min. 3000 px`);
  }
  console.log(`\nREADY ${design}: color ${colorMeta.width}×${colorMeta.height}; bw ${bwMeta.width}×${bwMeta.height}; zdroj: ${path.relative(ROOT, color.file)}`);
}

console.log(`\nPřipravený balíček: ${path.relative(ROOT, OUTPUT)}`);
if (problems.length) {
  console.error("\nNEVYŘEŠENÉ POLOŽKY — upload bude zastaven:");
  for (const problem of problems) console.error(`- ${problem}`);
  process.exitCode = 1;
} else {
  console.log("\nVšech 8 motivů má připravené barevné i BW originály s průhledností a min. 3000 px.");
}
