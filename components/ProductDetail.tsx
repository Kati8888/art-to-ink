"use client";

import { useEffect, useState } from "react";
import type { TattooDesign, DesignSize } from "@/lib/products";
import { DESIGN_SIZE_ORDER, formatEuro } from "@/lib/products";

export default function ProductDetail({ product, onClose }: { product: TattooDesign; onClose: () => void }) {
  const [locale, setLocale] = useState<"en" | "cs">("en");
  const [artworkFormat, setArtworkFormat] = useState<"colour" | "blackAndWhite">("colour");
  const [size, setSize] = useState<DesignSize>("detailed");
  const [intendedUseConfirmed, setIntendedUseConfirmed] = useState(false);
  const [intendedUse, setIntendedUse] = useState("personal-tattoo");
  const [placementNote, setPlacementNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [deliveryReady, setDeliveryReady] = useState(false);
  const [checkingDelivery, setCheckingDelivery] = useState(true);
  const [error, setError] = useState("");
  const [expandedImage, setExpandedImage] = useState<string | null>(null);
  useEffect(() => { setLocale(new URLSearchParams(window.location.search).get("lang") === "cs" ? "cs" : "en"); }, []);
  const text = locale === "cs" ? {close:"Zavřít",onSkin:"Tetování na kůži",enlarge:"Zvětšit",previewMissing:"Náhled tetování na kůži zatím nebyl nahrán.",additional:"Další pohled",files:"Velikost a soubory",chooseSize:"Vyberte velikost návrhu",order:"Podrobnosti objednávky",version:"Verze souboru",colour:"Barevná",bw:"Černobílá",versionHint:"Vyberte verzi souboru, kterou chcete obdržet. Náhled výše zobrazuje motiv na kůži.",use:"Zamýšlené použití",own:"Moje vlastní tetování",client:"Tetování pro klienta",reference:"Osobní reference",placement:"Poznámka k umístění (nepovinné)",placementHint:"např. vnější strana předloktí",confirm:"Potvrzuji uvedené použití a souhlasím s příslušnými licenčními podmínkami.",checking:"Ověřuji dostupnost zabezpečeného souboru…",unavailable:"Tato velikost a formát zatím nejsou připraveny k bezpečnému doručení. Můžete je uložit do košíku, ale platba zůstane vypnutá, dokud nebude soubor nahrán.",add:"Přidat do košíku",adding:"Přidávám do košíku…",noAccount:"Zatím není potřeba účet ani osobní údaje. Kontaktní údaje zadáte při dokončení objednávky.",storage:"Položku se nepodařilo přidat do košíku. Povolte úložiště prohlížeče a zkuste to znovu."} : {close:"Close",onSkin:"On Skin",enlarge:"Enlarge",previewMissing:"On-skin preview is not uploaded yet.",additional:"Additional view",files:"Artwork size & files",chooseSize:"Choose artwork size",order:"Order details",version:"Artwork file version",colour:"Colour",bw:"Black & White",versionHint:"{text.versionHint}",use:"Intended use",own:"My own tattoo",client:"Tattooing a client",reference:"Personal reference",placement:"Optional placement note",placementHint:"e.g. outer forearm (optional)",confirm:"I confirm the intended use above and agree to the applicable design licence terms.",checking:"{text.checking}",unavailable:"{text.unavailable}",add:"Add to cart",adding:"Adding to cart…",noAccount:"{text.noAccount}",storage:"The item could not be added to your cart. Please enable browser storage and try again."};
  useEffect(() => {
    let cancelled = false;
    setCheckingDelivery(true);
    setDeliveryReady(false);
    const query = new URLSearchParams({ productId: product.id, size, artworkFormat });
    fetch(`/api/design-availability?${query.toString()}`, { cache: "no-store" })
      .then((response) => response.ok ? response.json() : { available: false })
      .then((data: { available?: boolean }) => { if (!cancelled) setDeliveryReady(data.available === true); })
      .catch(() => { if (!cancelled) setDeliveryReady(false); })
      .finally(() => { if (!cancelled) setCheckingDelivery(false); });
    return () => { cancelled = true; };
  }, [product.id, size, artworkFormat]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        if (expandedImage) setExpandedImage(null);
        else onClose();
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [onClose, expandedImage]);

  async function addToCart() {
    setError("");
    setBusy(true);
    try {
      const key = "art-to-ink-guest-cart";
      const current = JSON.parse(window.localStorage.getItem(key) ?? "[]") as Array<{ productSlug: string; variantKey: DesignSize; format: "colour" | "blackAndWhite"; quantity: number; intendedUse?: string }>;
      const existing = current.find((item) => item.productSlug === product.slug && item.variantKey === size && item.format === artworkFormat);
      if (existing) { existing.quantity = Math.min(20, existing.quantity + 1); existing.intendedUse = intendedUse; }
      else current.push({ productSlug: product.slug, variantKey: size, format: artworkFormat, quantity: 1, intendedUse });
      window.localStorage.setItem(key, JSON.stringify(current));
      window.location.assign("/cart?lang=" + locale);
    } catch {
      setError(text.storage);
      setBusy(false);
    }
  }
  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/90 p-3 sm:p-6"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="product-modal-title"
        className="relative my-3 max-h-[calc(100dvh-1.5rem)] w-full max-w-6xl overflow-y-auto overscroll-contain border border-zinc-800 bg-black p-4 text-white shadow-2xl sm:my-6 sm:max-h-[calc(100dvh-3rem)] sm:p-6"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label={text.close}
          className="absolute right-3 top-3 z-10 border border-zinc-700 px-3 py-2 text-sm hover:bg-zinc-900"
        >
          {text.close}
        </button>

        <div className="mb-6 pr-16">
          <p className="text-xs uppercase tracking-widest text-zinc-500">{locale === "cs" ? "Originální tetovací návrh" : product.category}</p>
          <h2 id="product-modal-title" className="mt-2 text-3xl font-light tracking-wide">{product.title}</h2>
          <p className="mt-3 max-w-3xl leading-relaxed text-zinc-400">{locale === "cs" ? ({ "brain-heart":"Výrazný ženský portrét s modrýma očima a energickými barvami.", "lion-heart":"Vrstvený portrét lva a ženy v teplých, výrazných tónech.", "aura-of-pete":"Původní zlatavý motiv ženy a lva připravený pro tatéry.", "war-mask":"Portrét helmy v komiksovém stylu.", "assimilation-seahorses":"Propojený motiv mořských koníků z veřejné galerie ART TO INK.", "mrs-beer":"Plynulý měděno-červený portrét s výrazným barevným zpracováním.", "good-bye-london":"Postava v červeném kabátu na výrazném pozadí inspirovaném Londýnem.", "war-inside":"Dramatický portrét s motivem helmy a vnitřního konfliktu." } as Record<string,string>)[product.slug] ?? product.description : product.description}</p>
        </div>

        <div className="mx-auto w-full max-w-3xl">
          <p className="mb-2 text-xs uppercase tracking-widest text-zinc-400">{text.onSkin}</p>
          {Array.isArray(product.media.onSkin) ? (
            <div className="grid grid-cols-2 gap-3 sm:gap-4">
              {product.media.onSkin.map((src, index) => (
                <button key={src} type="button" onClick={() => setExpandedImage(src)}
                  aria-label={`Enlarge ${product.title} — On Skin ${index + 1}`}
                  className="group relative aspect-square overflow-hidden border border-zinc-800 bg-black focus:outline-none focus:ring-2 focus:ring-amber-400">
                  <img src={src} alt={`${product.title} — On Skin ${index + 1}`}
                    className="block h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]" loading="lazy" decoding="async" />
                  <span className="absolute bottom-2 right-2 bg-black/75 px-2 py-1 text-xs text-white opacity-0 transition-opacity group-hover:opacity-100 group-focus:opacity-100">＋ {text.enlarge}</span>
                </button>
              ))}
            </div>
          ) : product.media.onSkin ? (
            <button type="button" onClick={() => setExpandedImage(product.media.onSkin as string)}
              aria-label={`Enlarge ${product.title} — On Skin`}
              className="group relative block aspect-square w-full overflow-hidden border border-zinc-800 bg-black focus:outline-none focus:ring-2 focus:ring-amber-400">
              <img src={product.media.onSkin} alt={`${product.title} — On Skin`} className="block h-full w-full object-cover" decoding="async" />
              <span className="absolute bottom-2 right-2 bg-black/75 px-2 py-1 text-xs text-white opacity-0 transition-opacity group-hover:opacity-100 group-focus:opacity-100">＋ Enlarge</span>
            </button>
          ) : (
            <p className="border border-zinc-800 p-6 text-center text-sm text-zinc-400">
              {text.previewMissing}
            </p>
          )}
        </div>

        {expandedImage && (
          <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/95 p-3 sm:p-8" role="dialog" aria-modal="true" aria-label="Expanded image preview"
            onMouseDown={(event) => { if (event.target === event.currentTarget) setExpandedImage(null); }}>
            <button type="button" onClick={() => setExpandedImage(null)} aria-label="Close enlarged image"
              className="absolute right-4 top-4 z-10 border border-white/40 bg-black/70 px-4 py-3 text-sm text-white hover:bg-zinc-800">✕ {text.close}</button>
            <img src={expandedImage} alt={`${product.title} — enlarged On Skin preview`} className="max-h-[92dvh] max-w-[96vw] object-contain" />
          </div>
        )}
        {product.media.detailPreview && (
          <div className="mx-auto mt-6 w-full max-w-3xl">
            <p className="mb-2 text-xs uppercase tracking-widest text-zinc-400">{text.additional}</p>
            <div className="w-full overflow-hidden border border-zinc-800 bg-black">
              <img
                src={product.media.detailPreview}
                alt={`${product.title} — additional artwork view`}
                className="block h-auto w-full object-contain"
                loading="lazy"
                decoding="async"
              />
            </div>
          </div>
        )}

        <div className="mt-8 grid grid-cols-1 gap-8 border-t border-zinc-800 pt-6 lg:grid-cols-2">
          <div>
            <h3 className="mb-4 text-xs uppercase tracking-widest text-zinc-400">{text.files}</h3>
            <fieldset className="space-y-3">
              <legend className="sr-only">{text.chooseSize}</legend>
              {DESIGN_SIZE_ORDER.map((key) => (
                <label
                  key={key}
                  className={`flex cursor-pointer items-start justify-between gap-4 border p-4 ${
                    size === key ? "border-white bg-zinc-950" : "border-zinc-800 bg-zinc-900/50"
                  }`}
                >
                  <span className="flex items-start gap-3">
                    <input
                      type="radio"
                      name={`size-${product.id}`}
                      checked={size === key}
                      onChange={() => setSize(key)}
                      className="mt-1 accent-white"
                    />
                    <span>
                      <span className="block text-sm font-medium">{locale === "cs" ? ({mini:"Mini — 1 200 px",small:"Malý — 2 000 px",detailed:"Detailní — 3 200 px",premium:"Prémiový — 4 000 px",collection:"Kompletní kolekce velikostí"} as Record<string,string>)[key] : product.sizes[key].label}</span>
                      <span className="mt-1 block text-xs text-zinc-500">{locale === "cs" ? ({mini:"Digitální PNG, delší strana 1 200 px (přibližně 10,2 cm při 300 DPI).",small:"Digitální PNG, delší strana 2 000 px (přibližně 16,9 cm při 300 DPI).",detailed:"Digitální PNG, delší strana 3 200 px (přibližně 27,1 cm při 300 DPI).",premium:"Digitální PNG, delší strana 4 000 px (přibližně 33,9 cm při 300 DPI).",collection:"Balíček všech čtyř rozměrů PNG: 1 200, 2 000, 3 200 a 4 000 px."} as Record<string,string>)[key] : product.sizes[key].details}</span>
                    </span>
                  </span>
                  <span className="shrink-0 text-sm font-semibold">{formatEuro(product.sizes[key].price)}</span>
                </label>
              ))}
            </fieldset>
          </div>

          <div>
            <div className="mb-5 border border-zinc-800 bg-zinc-950 p-4">
              <h3 className="mb-3 text-xs uppercase tracking-widest text-zinc-400">{text.order}</h3>
              <fieldset className="mb-5">
                <legend className="mb-2 block text-sm text-zinc-300">{text.version}</legend>
                <div className="grid grid-cols-2 gap-2">
                  <label className={`cursor-pointer border p-3 text-sm ${artworkFormat === "colour" ? "border-white bg-zinc-900" : "border-zinc-700"}`}>
                    <input type="radio" name={`format-${product.id}`} checked={artworkFormat === "colour"} onChange={() => setArtworkFormat("colour")} className="mr-2 accent-white" />
                    {text.colour}
                  </label>
                  <label className={`cursor-pointer border p-3 text-sm ${artworkFormat === "blackAndWhite" ? "border-white bg-zinc-900" : "border-zinc-700"}`}>
                    <input type="radio" name={`format-${product.id}`} checked={artworkFormat === "blackAndWhite"} onChange={() => setArtworkFormat("blackAndWhite")} className="mr-2 accent-white" />
                    {text.bw}
                  </label>
                </div>
                <p className="mt-2 text-xs text-zinc-500">Choose the file version you want to receive. The preview above shows the design on skin.</p>
              </fieldset>
              <label className="mb-4 block text-sm text-zinc-300">{text.use}
                <select value={intendedUse} onChange={(event) => setIntendedUse(event.target.value)} className="mt-2 w-full border border-zinc-800 bg-zinc-900 p-3 text-white">
                  <option value="personal-tattoo">{text.own}</option><option value="professional-client-tattoo">{text.client}</option><option value="personal-reference">{text.reference}</option>
                </select>
              </label>
              <label className="mb-4 block text-sm text-zinc-300">{text.placement}
                <textarea value={placementNote} onChange={(event) => setPlacementNote(event.target.value)} maxLength={500} rows={2} placeholder={text.placementHint} className="mt-2 w-full border border-zinc-800 bg-zinc-900 p-3 text-white placeholder:text-zinc-600" />
              </label>
              <label className="flex items-start gap-3 text-sm text-zinc-300"><input type="checkbox" checked={intendedUseConfirmed} onChange={(event) => setIntendedUseConfirmed(event.target.checked)} className="mt-1 accent-white" /><span>{text.confirm}</span></label>
            </div>
            {error && <p role="alert" className="mb-3 text-sm text-red-300">{error}</p>}
            {checkingDelivery ? <p role="status" className="mb-3 border border-zinc-700 p-3 text-sm text-zinc-400">Checking secure file availability…</p> : !deliveryReady ? <p role="status" className="mb-3 border border-zinc-700 p-3 text-sm text-zinc-400">This exact size and file format is not yet ready for secure delivery. You can save it in your cart, but payment will stay unavailable until the file is uploaded.</p> : null}
            <button type="button" disabled={busy || !intendedUseConfirmed} onClick={addToCart} className="w-full bg-white py-4 text-sm font-medium uppercase tracking-widest text-black hover:bg-zinc-200 disabled:opacity-60">
              {busy ? text.adding : text.add + " — " + formatEuro(product.sizes[size].price)}
            </button>
            <p className="mt-3 text-xs text-zinc-500">No account or personal details needed yet. You will enter your contact details when your full order is ready.</p>
          </div>
        </div>
      </section>
    </div>
  );
}
