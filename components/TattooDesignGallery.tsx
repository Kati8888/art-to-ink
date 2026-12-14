"use client";

import { useEffect, useState } from "react";
import ProductDetail from "@/components/ProductDetail";
import ArtworkInteractions from "@/components/ArtworkInteractions";
import type { TattooDesign } from "@/lib/products";

export function TattooDesignGallery({ designs }: { designs: TattooDesign[] }) {
  const [activeProduct, setActiveProduct] = useState<TattooDesign | null>(null);
  const [locale, setLocale] = useState<"en"|"cs">("en");
  useEffect(() => { setLocale(new URLSearchParams(window.location.search).get("lang") === "cs" ? "cs" : "en"); }, []);

  if (designs.length === 0) {
    return <div className="empty-catalogue" role="status"><strong>{locale === "cs" ? "Připravujeme nové originální návrhy." : "New original designs are being prepared."}</strong><p>{locale === "cs" ? "Návrh zveřejníme až po kontrole originálu, černobílé verze a náhledu na kůži." : "We publish a design only after its original artwork, black-and-white version and on-skin preview have all been checked to match."}</p></div>;
  }

  return (
    <>
      <div className="design-grid">
        {designs.map((design) => (
          <article key={design.id} className="design-card">
            <button
              type="button"
              onClick={() => setActiveProduct(design)}
              aria-label={locale === "cs" ? `Zobrazit návrh ${design.title} a možnosti` : `View ${design.title} artwork and options`}
              className="block w-full text-left"
            >
              <div className="relative block w-full h-[350px] min-h-[350px] overflow-hidden bg-zinc-900">
                <img
                  src={design.gridImage ?? design.media.colour}
                  alt={`${design.title} — tattoo design collection`}
                  className="absolute inset-0 block w-full h-full object-cover design-card-image"
                  decoding="async"
                />
              </div>
              <div className="design-card-copy">
                <span className="eyebrow">{locale === "cs" ? "Kolekce tetovacích návrhů" : "Tattoo design collection"}</span>
                <h3>{design.title}</h3>
                <p>{locale === "cs" ? ({ "brain-heart":"Výrazný ženský portrét s modrýma očima a energickými barvami.", "lion-heart":"Vrstvený portrét lva a ženy v teplých tónech.", "aura-of-pete":"Původní zlatavý motiv ženy a lva.", "war-mask":"Portrét helmy v komiksovém stylu.", "assimilation-seahorses":"Propojený motiv mořských koníků.", "mrs-beer":"Měděno-červený portrét s výrazným barevným zpracováním.", "good-bye-london":"Postava v červeném kabátu na pozadí inspirovaném Londýnem.", "war-inside":"Dramatický portrét s motivem helmy a vnitřního konfliktu." } as Record<string,string>)[design.slug] ?? design.description : design.description}</p>
                <span className="block border-t border-zinc-800 pt-4">{locale === "cs" ? "Zobrazit návrh" : "View artwork"} <span aria-hidden="true">↗</span></span>
              </div>
            </button>
            <ArtworkInteractions designId={design.id} designTitle={design.title} />
          </article>
        ))}
      </div>
      {activeProduct && (
        <ProductDetail
          key={activeProduct.id}
          product={activeProduct}
          onClose={() => setActiveProduct(null)}
        />
      )}
    </>
  );
}
