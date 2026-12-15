import sharp from "sharp";
import { readdir, readFile, mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

const ROOT = process.cwd();
const OUT = path.join(ROOT, "artwork-audit");
const SKIP = new Set([".git", "node_modules", ".next", ".vercel", "ART-TO-INK-R2-UPLOAD"]);
const MOTIFS = [
  { id:"brain-heart", labels:["brain-heart","brain heart","golden-heart","golden heart","srdce ženy a lva","zlaté srdce ženy a lva","kubistický portrét s rudým mozkovým ornamentem"], dirs:["golden-heart"] },
  { id:"lion-heart", labels:["lion-heart","lion heart","lion-portrait","lvího srdce","lví tetování","lví"], dirs:["lion-portrait"] },
  { id:"aura-of-pete", labels:["aura-of-pete","aura of pete","pete","portrait-colour"], dirs:["portrait-colour"] },
  { id:"war-mask", labels:["war-mask","war mask","tank-portrait","tanková koruna","tank na hlavě","válečný portrét"], dirs:["tank-portrait"] },
  { id:"mrs-beer", labels:["mrs-beer","mrs beer","bublinová zrzka","redhead-watercolour"], dirs:["redhead-watercolour"] },
  { id:"goodbye-london", labels:["goodbye-london","goodbye london","london-bridge","platinový potetovaný portrét s londýnským motivem","pařížský západ slunce"], dirs:["london-bridge"] },
  { id:"war-inside", labels:["war-inside","war inside","war-portrait","válečný portrét"], dirs:["war-portrait"] },
  { id:"assimilation-seahorses", labels:["assimilation-seahorses","seahorses","mořští koníci","mořských koníků"], dirs:["seahorses"] },
];

async function walk(dir) {
  let entries; try { entries=await readdir(dir,{withFileTypes:true}); } catch(e) { if(e.code==="ENOENT") return []; throw e; }
  const out=[];
  for(const e of entries){ if(e.isDirectory() && SKIP.has(e.name)) continue; const p=path.join(dir,e.name);
    if(e.isDirectory()) out.push(...await walk(p));
    else if(e.isFile() && /\.(png|webp)$/i.test(e.name)) out.push(p);
  } return out;
}
function transparencyLabel(x){ return x.transparentPixels>0 ? "YES" : "NO"; }
function norm(s){ return s.toLocaleLowerCase("cs").normalize("NFD").replace(/[\u0300-\u036f]/g,"").replaceAll("_"," ").replaceAll("-"," "); }
function relevance(file,m){
 const f=norm(path.relative(ROOT,file)); let score=0;
 for(const label of m.labels){const l=norm(label); if(f.includes(l)) score=Math.max(score,100+l.length);}
 for(const d of m.dirs){ if(f.includes("prepared artwork "+d)||f.includes("prepared-artwork/"+d)) score=Math.max(score,150); }
 if(/master\.(png|webp)$/i.test(file)) score+=25;
 if(/large\.(png|webp)$/i.test(file)) score+=15;
 if(/concept|on skin|preview|thumbnail|website|banner|kolaz|koláž|screenshot/i.test(file)) score-=40;
 return score;
}
const files=await walk(ROOT), rows=[];
for(const file of files){
 try{
  const input=await readFile(file), meta=await sharp(input).metadata();
  const {data,info}=await sharp(input).ensureAlpha().raw().toBuffer({resolveWithObject:true});
  let transparentPixels=0;
  for(let i=3;i<data.length;i+=info.channels) if(data[i]<255) transparentPixels++;
  rows.push({file:path.relative(ROOT,file),width:meta.width||0,height:meta.height||0,format:meta.format||path.extname(file).slice(1),alpha:!!meta.hasAlpha,transparentPixels,transparent:transparentPixels>0,longEdge:Math.max(meta.width||0,meta.height||0),bytes:input.length});
 }catch(e){ rows.push({file:path.relative(ROOT,file),error:e.message}); }
}
rows.sort((a,b)=>a.file.localeCompare(b.file,"cs"));
const lines=["path,format,width,height,has_alpha,transparent_pixels,transparent_background,bytes,error",...rows.map(r=>[r.file,r.format||"",r.width||"",r.height||"",r.alpha??"",r.transparentPixels??"",r.transparent??"",r.bytes||"",r.error||""].map(v=>'"'+String(v).replaceAll('"','""')+'"').join(","))];
await mkdir(OUT,{recursive:true});
await writeFile(path.join(OUT,"all-image-audit.csv"),lines.join("\n"));
console.log("\nFULL PNG + WEBP AUDIT");
console.log("| Soubor | Typ | Rozměry px | Alpha | Průhledné pixely | Průhledné pozadí |");
console.log("|---|---|---:|:---:|---:|:---:|");
for(const r of rows) console.log(`| ${r.file} | ${r.format||"?"} | ${r.width||"?"} × ${r.height||"?"} | ${r.alpha?"ano":"ne"} | ${r.transparentPixels??"?"} | ${r.error?"CHYBA":transparencyLabel(r)} |`);
console.log(`\nCelkem souborů: ${rows.length}. CSV report: artwork-audit/all-image-audit.csv`);
console.log("\nNEJLEPŠÍ KANDIDÁTI PODLE NÁZVŮ / SLOŽEK (automatické spárování je návrh, ne potvrzení identity motivu)");
for(const m of MOTIFS){
 const ranked=rows.filter(r=>!r.error).map(r=>({...r,score:relevance(r.file,m)})).filter(r=>r.score>0)
  .sort((a,b)=>Number(b.transparent)-Number(a.transparent)||b.longEdge-a.longEdge||b.score-a.score);
 const top=ranked.slice(0,6);
 console.log(`\n${m.id}:`);
 if(!top.length) console.log("  žádný kandidát");
 for(const r of top) console.log(`  - ${r.file} | ${r.width}×${r.height} | transparent=${r.transparent} | score=${r.score}`);
}
