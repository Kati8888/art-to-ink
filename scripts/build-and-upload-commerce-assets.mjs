import sharp from "sharp";
import { mkdtemp, readFile, writeFile, rm } from "node:fs/promises";
import path from "node:path";
import os from "node:os";
import { deflateRawSync } from "node:zlib";
import { execFileSync } from "node:child_process";

const ROOT = process.cwd();
const ASSETS = path.join(ROOT, "public", "assets");
const BUCKET = process.env.CLOUDFLARE_R2_BUCKET || "art-to-ink-private-artwork";
const ACCOUNT_ID = process.env.CLOUDFLARE_ACCOUNT_ID;
const API_TOKEN = process.env.CLOUDFLARE_API_TOKEN;
const DATABASE_ID = process.env.ART_TO_INK_D1_DATABASE_ID;
const SIZES = [
  { variantKey: "mini", pixels: 1200 },
  { variantKey: "small", pixels: 2000 },
  { variantKey: "detailed", pixels: 3200 },
  { variantKey: "premium", pixels: 4000 },
];
const FORMATS = ["colour", "blackAndWhite"];
const SOURCES = {
  "aura-of-pete": "aura-of-pete-original.webp",
  "lion-heart": "lion-heart-2.png",
  "good-bye-london": "goodbye-london-clean.png",
  "brain-heart": "brain-heart-original-artwork.png",
  "mrs-beer": "prepared-mrs-beer.webp",
  "assimilation-seahorses": "assimilation-seahorses-no-text.png",
  "war-inside": "war-inside-final.png",
  "war-mask": "war-mask-preview.webp",
};

for (const [name, value] of Object.entries({ CLOUDFLARE_ACCOUNT_ID: ACCOUNT_ID, CLOUDFLARE_API_TOKEN: API_TOKEN, ART_TO_INK_D1_DATABASE_ID: DATABASE_ID })) {
  if (!value) throw new Error(`Missing required GitHub Actions secret/environment: ${name}`);
}
if (!/^[a-z0-9-]+$/.test(BUCKET)) throw new Error("Invalid R2 bucket name.");

const apiHeaders = {
  Authorization: `Bearer ${API_TOKEN}`,
  "Content-Type": "application/json",
};
async function cloudflareApi(url, options = {}) {
  const response = await fetch(url, { ...options, headers: { ...apiHeaders, ...(options.headers || {}) } });
  const body = await response.json().catch(() => ({}));
  if (!response.ok || body.success === false) {
    throw new Error(`Cloudflare API ${response.status}: ${JSON.stringify(body.errors || body).slice(0, 1800)}`);
  }
  return body;
}

const d1Url = `https://api.cloudflare.com/client/v4/accounts/${ACCOUNT_ID}/d1/database/${DATABASE_ID}/query`;
const sql = `
  SELECT v.product_slug, v.variant_key, v.artwork_format, v.r2_object_key
  FROM product_variants v
  JOIN products p ON p.slug = v.product_slug
  WHERE p.active = 1 AND v.active = 1
  ORDER BY v.product_slug, v.variant_key, v.artwork_format
`;
const d1 = await cloudflareApi(d1Url, { method: "POST", body: JSON.stringify({ sql }) });
const records = d1.result?.[0]?.results;
if (!Array.isArray(records)) throw new Error("D1 returned no product_variants result set.");
if (records.length !== 80) throw new Error(`Expected exactly 80 active database variants (64 PNG + 16 ZIP); found ${records.length}. Nothing uploaded.`);

const expected = new Map();
for (const row of records) {
  const key = [row.product_slug, row.variant_key, row.artwork_format].join("|");
  if (expected.has(key)) throw new Error(`Duplicate active D1 variant: ${key}`);
  expected.set(key, row.r2_object_key);
}
const expectedSlugs = Object.keys(SOURCES).sort();
const actualSlugs = [...new Set(records.map(row => row.product_slug))].sort();
if (JSON.stringify(expectedSlugs) !== JSON.stringify(actualSlugs)) {
  throw new Error(`Active product slugs do not match the eight approved originals. D1: ${actualSlugs.join(", ")}`);
}
for (const slug of expectedSlugs) {
  for (const format of FORMATS) {
    for (const size of SIZES) {
      if (!expected.has([slug, size.variantKey, format].join("|"))) throw new Error(`Missing D1 key for ${slug} / ${size.variantKey} / ${format}`);
    }
    if (!expected.has([slug, "collection", format].join("|"))) throw new Error(`Missing D1 ZIP key for ${slug} / collection / ${format}`);
  }
}
console.log(`D1 confirmed: ${records.length} active object keys across ${actualSlugs.length} products.`);

const originals = new Map();
for (const [slug, filename] of Object.entries(SOURCES)) {
  const sourcePath = path.join(ASSETS, filename);
  const input = await readFile(sourcePath);
  const metadata = await sharp(input).metadata();
  if (!metadata.width || !metadata.height || !["png", "webp", "jpeg"].includes(metadata.format)) {
    throw new Error(`Invalid image source for ${slug}: ${filename}`);
  }
  originals.set(slug, input);
  console.log(`SOURCE ${slug}: public/assets/${filename} — ${metadata.width}×${metadata.height} px, ${metadata.format}, alpha=${Boolean(metadata.hasAlpha)}`);
}

function crc32(buffer) {
  let crc = 0xffffffff;
  for (const byte of buffer) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit++) crc = (crc >>> 1) ^ ((crc & 1) ? 0xedb88320 : 0);
  }
  return (crc ^ 0xffffffff) >>> 0;
}
function makeZip(files) {
  const local = [], central = [];
  let offset = 0;
  for (const file of files) {
    const name = Buffer.from(file.name, "utf8");
    const compressed = deflateRawSync(file.data);
    const crc = crc32(file.data);
    const localHeader = Buffer.alloc(30);
    localHeader.writeUInt32LE(0x04034b50, 0);
    localHeader.writeUInt16LE(20, 4);
    localHeader.writeUInt16LE(0x0800, 6);
    localHeader.writeUInt16LE(8, 8);
    localHeader.writeUInt32LE(crc, 14);
    localHeader.writeUInt32LE(compressed.length, 18);
    localHeader.writeUInt32LE(file.data.length, 22);
    localHeader.writeUInt16LE(name.length, 26);
    local.push(localHeader, name, compressed);

    const centralHeader = Buffer.alloc(46);
    centralHeader.writeUInt32LE(0x02014b50, 0);
    centralHeader.writeUInt16LE(20, 4);
    centralHeader.writeUInt16LE(20, 6);
    centralHeader.writeUInt16LE(0x0800, 8);
    centralHeader.writeUInt16LE(8, 10);
    centralHeader.writeUInt32LE(crc, 16);
    centralHeader.writeUInt32LE(compressed.length, 20);
    centralHeader.writeUInt32LE(file.data.length, 24);
    centralHeader.writeUInt16LE(name.length, 28);
    centralHeader.writeUInt32LE(offset, 42);
    central.push(centralHeader, name);
    offset += localHeader.length + name.length + compressed.length;
  }
  const centralSize = central.reduce((sum, part) => sum + part.length, 0);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(files.length, 8);
  end.writeUInt16LE(files.length, 10);
  end.writeUInt32LE(centralSize, 12);
  end.writeUInt32LE(offset, 16);
  return Buffer.concat([...local, ...central, end]);
}

const temp = await mkdtemp(path.join(os.tmpdir(), "art-to-ink-r2-"));
const uploadedKeys = [];
try {
  for (const slug of expectedSlugs) {
    for (const format of FORMATS) {
      const source = originals.get(slug);
      const isBw = format === "blackAndWhite";
      const collection = [];

      for (const size of SIZES) {
        const pipeline = sharp(source)
          .rotate()
          .resize({ width: size.pixels, height: size.pixels, fit: "inside", withoutEnlargement: false });
        const output = await (isBw ? pipeline.greyscale() : pipeline)
          .withMetadata({ density: 300 })
          .png({ compressionLevel: 9, adaptiveFiltering: true })
          .toBuffer();

        const d1Key = expected.get([slug, size.variantKey, format].join("|"));
        const localPath = path.join(temp, `${slug}-${format}-${size.pixels}.png`);
        await writeFile(localPath, output);
        const meta = await sharp(output).metadata();
        if (Math.max(meta.width || 0, meta.height || 0) !== size.pixels) {
          throw new Error(`Generated ${slug}/${format}/${size.pixels} did not reach exact longest edge ${size.pixels}px.`);
        }
        collection.push({ name: path.basename(d1Key), data: output });
        execFileSync("pnpm", ["exec", "wrangler", "r2", "object", "put", `${BUCKET}/${d1Key}`, `--file=${localPath}`, "--content-type=image/png", "--remote"], { stdio: "inherit" });
        uploadedKeys.push(d1Key);
        console.log(`UPLOADED PNG ${d1Key} (${meta.width}×${meta.height})`);
      }

      const zipKey = expected.get([slug, "collection", format].join("|"));
      const zipPath = path.join(temp, `${slug}-${format}-collection.zip`);
      const zipBuffer = makeZip(collection);
      await writeFile(zipPath, zipBuffer);
      execFileSync("pnpm", ["exec", "wrangler", "r2", "object", "put", `${BUCKET}/${zipKey}`, `--file=${zipPath}`, "--content-type=application/zip", "--remote"], { stdio: "inherit" });
      uploadedKeys.push(zipKey);
      console.log(`UPLOADED ZIP ${zipKey} (${zipBuffer.length} bytes)`);
    }
  }
} finally {
  await rm(temp, { recursive: true, force: true });
}

if (uploadedKeys.length !== 80 || new Set(uploadedKeys).size !== 80) {
  throw new Error(`Upload phase produced ${uploadedKeys.length} unique keys; expected 80.`);
}

async function listAllR2Keys() {
  const keys = new Set();
  let cursor;
  do {
    const url = new URL(`https://api.cloudflare.com/client/v4/accounts/${ACCOUNT_ID}/r2/buckets/${BUCKET}/objects`);
    url.searchParams.set("per_page", "1000");
    if (cursor) url.searchParams.set("cursor", cursor);
    const page = await cloudflareApi(url.toString());
    const result = page.result;
    for (const object of (Array.isArray(result) ? result : [])) keys.add(object.key);
    cursor = page.result_info?.is_truncated ? page.result_info.cursor : undefined;
  } while (cursor);
  return keys;
}

const storedKeys = await listAllR2Keys();
const missing = uploadedKeys.filter(key => !storedKeys.has(key));
if (missing.length) throw new Error(`R2 verification failed. Missing ${missing.length} objects: ${missing.join(", ")}`);
console.log(`VERIFIED: all ${uploadedKeys.length} expected keys exist in R2 bucket ${BUCKET}.`);
console.log("FINAL COUNTS: 64 PNG + 16 ZIP = 80 verified R2 objects.");
