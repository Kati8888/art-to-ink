import { NextResponse } from "next/server";
import { getCommerceBindings } from "@/lib/cloudflare-commerce";
import { getStripe } from "@/lib/stripe";
import { getArtworkSku, getCanonicalArtworkDesignId } from "@/lib/secure-assets";
export const runtime="nodejs"; export const dynamic="force-dynamic";
type Artwork={kind?:"artwork";productSlug:string;variantKey:string;format:"colour"|"blackAndWhite";quantity:number};
type License={kind:"license";licenseId:"artist"|"studio"|"full-catalogue";quantity:1};
type Package={code:string;title:string;price_minor:number;currency:string;validity_months:number;active:number};
const intents=new Set(["personal-tattoo","professional-client-tattoo","personal-reference"]);
const validEmail=(v:unknown):v is string=>typeof v==="string"&&v.length<=254&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
const validPhone=(v:string):boolean=>/^(?:\+420)?\d{9}$/.test(v.replace(/[\s()-]/g,""));
export async function POST(request:Request){try{
 const body=await request.json() as {items?:Array<Artwork|License>;name?:string;email?:string;phone?:string;intendedUse?:string;digitalContentConsent?:boolean;locale?:string};
 const name=typeof body.name==="string"?body.name.trim().slice(0,120):"",email=typeof body.email==="string"?body.email.trim().toLowerCase():"",phone=typeof body.phone==="string"?body.phone.trim().slice(0,40):"";
 if(!name||!validEmail(email)||!validPhone(phone))return NextResponse.json({error:"Enter your name, a valid email address and phone number."},{status:400});
 if(body.digitalContentConsent!==true)return NextResponse.json({error:"Explicit consent to immediate digital delivery is required."},{status:400});
 if(!body.intendedUse||!intents.has(body.intendedUse))return NextResponse.json({error:"Choose a valid intended use."},{status:400});
 if(!Array.isArray(body.items)||!body.items.length||body.items.length>20)return NextResponse.json({error:"Your cart is empty or contains too many items."},{status:400});
 const artwork=body.items.filter((x):x is Artwork=>!("kind" in x)||x.kind!=="license"), licenses=body.items.filter((x):x is License=>"kind" in x&&x.kind==="license");
 if(artwork.length+licenses.length!==body.items.length)return NextResponse.json({error:"Invalid cart item."},{status:400});
 if(licenses.some(x=>!["artist","studio","full-catalogue"].includes(x.licenseId)||x.quantity!==1)||new Set(licenses.map(x=>x.licenseId)).size!==licenses.length)return NextResponse.json({error:"Invalid or duplicate licence selection."},{status:400});
 const {db,files}=await getCommerceBindings();
 const lineItems:Array<{quantity:number;price_data:{currency:string;unit_amount:number;product_data:{name:string;description?:string;metadata:Record<string,string>}}}>=[];
 const normalized: Array<Artwork|License>=[];const skus:string[]=[];
 if(artwork.length){
  const norm:Artwork[]=[];
  for(const raw of artwork){if(!raw||typeof raw.productSlug!=="string"||!["mini","small","detailed","premium","collection"].includes(raw.variantKey)||!["colour","blackAndWhite"].includes(raw.format)||!Number.isInteger(raw.quantity)||raw.quantity<1||raw.quantity>20)return NextResponse.json({error:"An artwork selection is invalid."},{status:400});const id=getCanonicalArtworkDesignId(raw.productSlug),sku=getArtworkSku(raw.productSlug,raw.variantKey as never,raw.format);if(!id||!sku)return NextResponse.json({error:"Artwork selection does not match the published catalogue."},{status:400});norm.push({...raw,kind:"artwork",productSlug:id});skus.push(sku);}
  if(new Set(skus).size!==skus.length)return NextResponse.json({error:"Combine duplicate artwork selections before checkout."},{status:400});
  const clauses=norm.map(()=>"(v.product_slug=? AND v.variant_key=? AND v.artwork_format=?)").join(" OR "),values=norm.flatMap(i=>[i.productSlug,i.variantKey,i.format]);
  const result=await db.prepare(`SELECT v.product_slug,p.title AS product_title,v.variant_key,v.artwork_format,v.price_minor,v.currency,v.r2_object_key FROM product_variants v JOIN products p ON p.slug=v.product_slug WHERE p.active=1 AND v.active=1 AND (${clauses})`).bind(...values).all<{product_slug:string;product_title:string;variant_key:string;artwork_format:string;price_minor:number;currency:string;r2_object_key:string}>();
  const rows=result.results??[];if(rows.length!==norm.length)return NextResponse.json({error:"Some selected artwork is not published for secure purchase."},{status:409});
  for(let i=0;i<norm.length;i++){const item=norm[i],sku=skus[i],v=rows.find(x=>x.product_slug===item.productSlug&&x.variant_key===item.variantKey&&x.artwork_format===item.format);if(!v||!Number.isSafeInteger(v.price_minor)||v.price_minor<50||v.currency!=="eur"||!v.r2_object_key)return NextResponse.json({error:"Published artwork pricing is invalid."},{status:409});const stored=await files.head(v.r2_object_key);if(!stored||stored.size<=0)return NextResponse.json({error:"The secure artwork file is not uploaded yet. No payment has been taken."},{status:409});lineItems.push({quantity:item.quantity,price_data:{currency:"eur",unit_amount:v.price_minor,product_data:{name:`${v.product_title} — ${v.variant_key} — ${v.artwork_format}`,metadata:{sku,product_slug:item.productSlug,variant_key:item.variantKey,artwork_format:item.format}}}});normalized.push(item);}
 }
 if(licenses.length){const codes=licenses.map(x=>x.licenseId),marks=codes.map(()=>"?").join(",");const result=await db.prepare(`SELECT code,title,price_minor,currency,validity_months,active FROM license_packages WHERE active=1 AND code IN (${marks})`).bind(...codes).all<Package>();const packages=result.results??[];if(packages.length!==licenses.length)return NextResponse.json({error:"A selected annual licence is not configured in the D1 catalogue."},{status:409});for(const item of licenses){const p=packages.find(x=>x.code===item.licenseId);if(!p||p.currency!=="eur"||p.validity_months!==12||p.price_minor<100)return NextResponse.json({error:"Annual licence package configuration is invalid."},{status:409});lineItems.push({quantity:1,price_data:{currency:"eur",unit_amount:p.price_minor,product_data:{name:p.title,description:"12-month non-exclusive studio licence. Effective after successful payment.",metadata:{item_type:"license",license_code:p.code}}}});normalized.push(item);}}
 const site=process.env.NEXT_PUBLIC_SITE_URL;if(!site)throw new Error("NEXT_PUBLIC_SITE_URL is not configured.");const origin=new URL(site);if(origin.protocol!=="https:"&&origin.hostname!=="localhost")throw new Error("Storefront URL must use HTTPS.");const stripe=await getStripe(),orderId=crypto.randomUUID();
 const session=await stripe.checkout.sessions.create({mode:"payment",allow_promotion_codes:true,line_items:lineItems,customer_creation:"always",customer_email:email,phone_number_collection:{enabled:true},success_url:`${origin.origin}/thank-you?session_id={CHECKOUT_SESSION_ID}&lang=${body.locale==="cs"?"cs":"en"}`,cancel_url:`${origin.origin}/cart?lang=${body.locale==="cs"?"cs":"en"}`,metadata:{order_id:orderId,customer_name:name,customer_phone:phone,item_count:String(normalized.length),skus:skus.join(","),intendedUse:body.intendedUse,digital_content_consent:"true",consent_locale:body.locale==="cs"?"cs":"en",has_licenses:licenses.length?"true":"false"}});
 if(!session.url)throw new Error("Stripe did not return a checkout URL.");const amount=lineItems.reduce((s,x)=>s+x.price_data.unit_amount*x.quantity,0);
 await db.prepare(`INSERT INTO orders (id,stripe_checkout_session_id,customer_email,customer_name,customer_phone,amount_total,currency,items_json,status) VALUES (?,?,?,?,?,?, 'eur',?,'pending')`).bind(orderId,session.id,email,name,phone,amount,JSON.stringify(normalized)).run();return NextResponse.json({url:session.url});
 }catch(error){
  const e=error as {name?:unknown;message?:unknown;type?:unknown;code?:unknown;statusCode?:unknown;requestId?:unknown};
  const diagnostic={
   name:typeof e?.name==="string"?e.name:"UnknownError",
   message:typeof e?.message==="string"?e.message:"Unknown checkout error",
   type:typeof e?.type==="string"?e.type:null,
   code:typeof e?.code==="string"?e.code:null,
   statusCode:typeof e?.statusCode==="number"?e.statusCode:null,
   requestId:typeof e?.requestId==="string"?e.requestId:null
  };
  console.error("Guest mixed checkout failed",diagnostic);
  return NextResponse.json({error:"Secure checkout failed.",diagnostic},{status:503});
 }
}
