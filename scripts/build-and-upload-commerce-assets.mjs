import sharp from "sharp";
import { readFile, mkdtemp, writeFile, rm } from "node:fs/promises";
import path from "node:path";
import os from "node:os";
import { deflateRawSync } from "node:zlib";
import { execFileSync } from "node:child_process";

const root = process.argv[2];
const bucket = process.env.CLOUDFLARE_R2_BUCKET ?? "art-to-ink-private-artwork";
if (!root) throw new Error("Usage: pnpm commerce:upload-assets <artwork-pack-folder>");
if (!/^[a-z0-9-]+$/.test(bucket)) throw new Error("Invalid R2 bucket name.");

const designs = ["brain-heart","lion-heart","aura-of-pete","war-mask","assimilation-seahorses","mrs-beer","goodbye-london","war-inside"];
const variants = ["color","bw"];
const tiers = [{ key:"mini", pixels:1200 },{ key:"small", pixels:2000 },{ key:"detailed", pixels:3200 },{ key:"premium", pixels:4000 }];
const originals = new Map();

for (const design of designs) for (const variant of variants) {
  const file = path.join(root, design, variant, "original.png");
  const data = await readFile(file);
  const metadata = await sharp(data).metadata();
  if (!metadata.width || !metadata.height || metadata.format !== "png") throw new Error("Expected a valid PNG source: " + file);
  originals.set(design + "__" + variant, data);
}

function crc32(buffer) {
  let crc = 0xffffffff;
  for (const byte of buffer) { crc ^= byte; for (let bit=0; bit<8; bit++) crc=(crc>>>1)^((crc&1)?0xedb88320:0); }
  return (crc ^ 0xffffffff) >>> 0;
}
function makeZip(files) {
  const local=[], central=[]; let offset=0;
  for (const file of files) {
    const name=Buffer.from(file.name,"utf8"), compressed=deflateRawSync(file.data), crc=crc32(file.data);
    const l=Buffer.alloc(30); l.writeUInt32LE(0x04034b50,0); l.writeUInt16LE(20,4); l.writeUInt16LE(0x0800,6); l.writeUInt16LE(8,8); l.writeUInt32LE(crc,14); l.writeUInt32LE(compressed.length,18); l.writeUInt32LE(file.data.length,22); l.writeUInt16LE(name.length,26);
    local.push(l,name,compressed);
    const c=Buffer.alloc(46); c.writeUInt32LE(0x02014b50,0); c.writeUInt16LE(20,4); c.writeUInt16LE(20,6); c.writeUInt16LE(0x0800,8); c.writeUInt16LE(8,10); c.writeUInt32LE(crc,16); c.writeUInt32LE(compressed.length,20); c.writeUInt32LE(file.data.length,24); c.writeUInt16LE(name.length,28); c.writeUInt32LE(offset,42);
    central.push(c,name); offset+=l.length+name.length+compressed.length;
  }
  const size=central.reduce((n,b)=>n+b.length,0), end=Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50,0); end.writeUInt16LE(files.length,8); end.writeUInt16LE(files.length,10); end.writeUInt32LE(size,12); end.writeUInt32LE(offset,16);
  return Buffer.concat([...local,...central,end]);
}
function upload(localPath,key,contentType) {
  execFileSync("npx",["wrangler","r2","object","put",bucket+"/"+key,"--file="+localPath,"--content-type="+contentType],{stdio:"inherit"});
}

const temp=await mkdtemp(path.join(os.tmpdir(),"art-to-ink-r2-"));
let uploaded=0;
try {
  for (const design of designs) for (const variant of variants) {
    const source=originals.get(design+"__"+variant), collection=[];
    for (const tier of tiers) {
      const output=await sharp(source).resize({width:tier.pixels,height:tier.pixels,fit:"inside",withoutEnlargement:true}).png({compressionLevel:9,adaptiveFiltering:true}).toBuffer();
      const fileName=design+"_"+variant+"_"+tier.key+".png";
      const local=path.join(temp,fileName); await writeFile(local,output);
      upload(local,fileName,"image/png"); collection.push({name:fileName,data:output}); uploaded++;
    }
    const zipName=design+"_"+variant+"_collection.zip";
    const zipPath=path.join(temp,zipName); await writeFile(zipPath,makeZip(collection));
    upload(zipPath,zipName,"application/zip"); uploaded++;
  }
} finally { await rm(temp,{recursive:true,force:true}); }
console.log("Uploaded "+uploaded+" private R2 objects to "+bucket+".");
