import Link from "next/link";
import { notFound } from "next/navigation";

type Locale = "en" | "cs";
type DocumentKey = "terms" | "licensing" | "privacy" | "cookies";

const content: Record<DocumentKey, { title: Record<Locale,string>; en: string[]; cs: string[] }> = {
  terms: {
    title: { en: "Terms & Conditions", cs: "Obchodní podmínky" },
    en: [
      "Seller: Kateřina Pohnětalová, business ID (IČO) 72141760, registered place of business Zborovská 874/II, 377 01 Jindřichův Hradec, Czech Republic. Contact: info@art-to-ink.com. The seller is not VAT registered; displayed prices are final.",
      "These terms govern purchases of digital tattoo artwork and annual studio licences through ART TO INK. A contract is concluded when the seller confirms the order electronically. Prices are displayed in EUR and the total is shown before the customer places a binding order. Payment is processed by the payment provider shown at checkout.",
      "Digital artwork is supplied electronically. The customer is responsible for providing a correct email address and maintaining access to the download link. Download links are personal, time-limited and must not be shared. If a file is unavailable or defective, contact the seller at the email above so the seller can provide a working copy or an appropriate remedy.",
      "For immediate supply of digital content, the customer will be asked before payment to expressly consent to the start of performance before the expiry of the statutory withdrawal period and to acknowledge that, once performance has begun, the right to withdraw from the contract for that digital content is lost. A mere download without this prior express consent and acknowledgement does not by itself remove statutory rights. This does not affect rights arising from defective or non-conforming content.",
      "Where the statutory right of withdrawal applies and has not been validly lost as described above, consumers may withdraw within 14 days by sending an unambiguous notice to the seller's contact email. The seller will acknowledge receipt. Statutory exceptions and remedies remain unaffected.",
      "Complaints about digital content, payment or delivery may be sent to info@art-to-ink.com. The seller will respond without undue delay and within the applicable statutory period. Nothing in these terms limits mandatory consumer rights under Czech or EU law.",
      "The seller may update these terms for future orders. The version applicable to an order is the version available at the time the order is placed. Czech law applies, without prejudice to mandatory consumer protections in the consumer's country of residence."
    ],
    cs: [
      "Prodávající: Kateřina Pohnětalová, IČO 72141760, sídlo podnikání Zborovská 874/II, 377 01 Jindřichův Hradec, Česká republika. Kontakt: info@art-to-ink.com. Prodávající není plátcem DPH; uvedené ceny jsou konečné.",
      "Tyto podmínky upravují nákup digitálních tetovacích návrhů a ročních studiových licencí prostřednictvím ART TO INK. Smlouva je uzavřena elektronickým potvrzením objednávky prodávajícím. Ceny jsou uvedeny v EUR a celková cena je zobrazena před odesláním závazné objednávky. Platba probíhá prostřednictvím poskytovatele zobrazeného v pokladně.",
      "Digitální návrhy jsou dodávány elektronicky. Zákazník odpovídá za správnost e-mailové adresy a dostupnost odkazu ke stažení. Odkazy jsou osobní, časově omezené a nesmějí být sdíleny. Pokud soubor není dostupný nebo je vadný, kontaktujte prodávajícího na výše uvedeném e-mailu; prodávající zajistí funkční soubor nebo jinou odpovídající nápravu.",
      "Pro okamžité dodání digitálního obsahu bude zákazník před platbou výslovně požádán o souhlas se zahájením plnění před uplynutím zákonné lhůty pro odstoupení a o potvrzení, že zahájením plnění po udělení tohoto souhlasu ztrácí právo odstoupit od smlouvy ohledně daného digitálního obsahu. Samotné stažení bez předchozího výslovného souhlasu a potvrzení automaticky zákonná práva neruší. Tím nejsou dotčena práva z vadného či neodpovídajícího digitálního obsahu.",
      "Pokud zákonné právo na odstoupení existuje a nebylo platně ztraceno výše uvedeným způsobem, může spotřebitel odstoupit do 14 dnů jednoznačným oznámením zaslaným na kontaktní e-mail prodávajícího. Prodávající potvrdí přijetí oznámení. Zákonné výjimky a nároky z vad zůstávají zachovány.",
      "Reklamace digitálního obsahu, plateb nebo dodání lze zasílat na info@art-to-ink.com. Prodávající odpoví bez zbytečného odkladu a v zákonné lhůtě. Žádné ustanovení těchto podmínek neomezuje kogentní práva spotřebitele podle českého práva a práva EU.",
      "Prodávající může podmínky měnit pro budoucí objednávky. Pro konkrétní objednávku je rozhodná verze dostupná v okamžiku jejího odeslání. Použije se české právo, aniž jsou dotčena kogentní práva spotřebitele v zemi jeho bydliště."
    ]
  },
  licensing: {
    title: { en: "Tattoo Artist & Studio Licence", cs: "Licenční podmínky pro tatéry a studia" },
    en: [
      "The artist retains all copyright and other intellectual property rights in every ART TO INK design. A purchase grants only the limited, non-exclusive, non-transferable permission described by the selected package; it is not a sale or transfer of copyright.",
      "An annual licence is valid for 12 months from activation and only for the artist, number of users, design allowance and physical studio location stated on the product page and order confirmation. A licence is not valid at additional branches or locations unless separately purchased.",
      "Permitted use: prepare and apply the licensed design as a tattoo to an individual client, subject to the package limits. The tattoo artist may make technical adjustments reasonably required for placement, scale and skin anatomy, but may not materially alter the artwork in a way that misrepresents the artist or the design.",
      "Prohibited use: reselling, sublicensing, sharing, publishing or distributing source files; uploading designs to stock libraries, marketplaces, generative-AI datasets or public repositories; creating merchandise or reproductions for sale; claiming authorship or registering the design as the licensee's own intellectual property.",
      "The licence does not grant exclusivity. The artist may license the same design to other professionals and may continue to sell or display it. The licensee must keep source files secure and stop using them when the licence expires, except for records reasonably required to document tattoos already completed during the valid term.",
      "The licence is effective only after full payment. If payment is refunded or reversed, permission ends unless the seller confirms otherwise in writing. Suspected misuse may result in suspension after notice, without limiting the artist's legal remedies.",
      "For permissions beyond these terms, contact info@art-to-ink.com and obtain written approval before use."
    ],
    cs: [
      "Autorka si ponechává veškerá autorská a jiná práva duševního vlastnictví ke každému návrhu ART TO INK. Zakoupením licence získává zákazník pouze omezené, nevýhradní a nepřevoditelné oprávnění popsané u vybraného balíčku; nedochází k prodeji ani převodu autorských práv.",
      "Roční licence platí 12 měsíců od aktivace a pouze pro tatéra, počet uživatelů, rozsah návrhů a konkrétní provozovnu uvedenou na stránce produktu a v potvrzení objednávky. Pro další pobočky nebo provozovny je nutná samostatná licence.",
      "Povolené použití: příprava a provedení licencovaného motivu jako tetování konkrétnímu klientovi, při dodržení limitů zakoupeného balíčku. Tatér může provést technické úpravy potřebné pro umístění, velikost a anatomii kůže, nesmí však návrh podstatně pozměnit způsobem, který zkresluje autorství nebo povahu díla.",
      "Zakázané použití: další prodej, sublicencování, sdílení, zveřejňování nebo distribuce zdrojových souborů; nahrávání návrhů do fotobank, tržišť, datasetů generativní AI nebo veřejných úložišť; výroba zboží či reprodukcí k prodeji; vydávání návrhu za vlastní dílo nebo registrace návrhu jako vlastního duševního vlastnictví držitele licence.",
      "Licence není výhradní. Autorka může stejný návrh licencovat dalším profesionálům a dále jej prodávat či zobrazovat. Držitel licence musí zdrojové soubory zabezpečit a po skončení licence je přestat používat, s výjimkou přiměřené evidence tetování provedených v době platnosti licence.",
      "Licence nabývá účinnosti až úplným zaplacením. Při vrácení nebo stornu platby oprávnění zaniká, pokud prodávající písemně nepotvrdí jinak. Při podezření na zneužití může být licence po upozornění pozastavena; tím nejsou dotčeny právní nároky autorky.",
      "O oprávnění nad rámec těchto podmínek požádejte na info@art-to-ink.com a před použitím si vyžádejte písemný souhlas."
    ]
  },
  privacy: {
    title: { en: "Privacy Policy", cs: "Ochrana osobních údajů" },
    en: [
      "Controller: Kateřina Pohnětalová, IČO 72141760, Zborovská 874/II, 377 01 Jindřichův Hradec, Czech Republic. Contact: info@art-to-ink.com.",
      "The controller processes personal data needed to answer enquiries, create and fulfil orders, issue invoices/records, deliver purchased files and administer studio licences. Depending on the interaction, data may include name, email, phone, billing details, order contents, payment status and support correspondence.",
      "Purposes and legal bases: contract performance and pre-contractual steps (GDPR Art. 6(1)(b)); compliance with accounting, tax and other legal obligations (Art. 6(1)(c)); legitimate interests in site security, fraud prevention and defending legal claims (Art. 6(1)(f)); consent where required, including optional marketing and non-essential cookies (Art. 6(1)(a)).",
      "Payments are processed by the payment provider presented at checkout. Website hosting, storage, email delivery and technical service providers may process data on the controller's behalf under appropriate agreements. Data is not sold. Data may be disclosed to public authorities where legally required.",
      "Data is retained only as long as needed for the stated purposes and statutory retention periods. Accounting and tax records are retained for the periods required by law; support and order records are retained as needed to handle claims and legal obligations.",
      "You may request access, rectification, erasure, restriction, portability or object where applicable, and withdraw consent without affecting prior lawful processing. Contact info@art-to-ink.com. You may also lodge a complaint with the Czech Office for Personal Data Protection (ÚOOÚ).",
      "The controller does not intentionally request special-category personal data. Do not include sensitive personal information in order notes. Reasonable technical and organisational safeguards are used; no online transmission or storage method can be guaranteed absolutely secure."
    ],
    cs: [
      "Správce: Kateřina Pohnětalová, IČO 72141760, Zborovská 874/II, 377 01 Jindřichův Hradec, Česká republika. Kontakt: info@art-to-ink.com.",
      "Správce zpracovává osobní údaje potřebné k vyřízení dotazů, uzavření a plnění objednávek, vedení účetních a daňových záznamů, doručení zakoupených souborů a správě studiových licencí. Podle konkrétní interakce může jít o jméno, e-mail, telefon, fakturační údaje, obsah objednávky, stav platby a komunikaci se zákaznickou podporou.",
      "Účely a právní základy: plnění smlouvy a předsmluvní kroky (čl. 6 odst. 1 písm. b GDPR); plnění právních povinností v účetní a daňové oblasti (písm. c); oprávněné zájmy na zabezpečení webu, prevenci podvodů a obraně právních nároků (písm. f); souhlas, pokud je vyžadován, zejména pro nepovinný marketing a analytické cookies (písm. a).",
      "Platby zpracovává poskytovatel platební brány zobrazený v pokladně. Provozovatel hostingu, úložiště, e-mailové služby a techničtí dodavatelé mohou údaje zpracovávat jménem správce na základě odpovídajících smluv. Údaje nejsou prodávány. Orgánům veřejné moci mohou být předány, pokud to ukládá zákon.",
      "Údaje jsou uchovávány pouze po dobu nezbytnou pro uvedené účely a po dobu stanovenou právními předpisy. Účetní a daňové doklady se uchovávají po zákonem stanovené lhůty; záznamy o objednávkách a podpoře po dobu potřebnou pro vyřízení nároků a právních povinností.",
      "Máte právo požadovat přístup, opravu, výmaz, omezení zpracování, přenositelnost nebo vznést námitku, pokud jsou splněny zákonné podmínky, a odvolat souhlas bez vlivu na předchozí zákonné zpracování. Kontaktujte info@art-to-ink.com. Stížnost lze podat také u Úřadu pro ochranu osobních údajů (ÚOOÚ).",
      "Správce záměrně nevyžaduje zvláštní kategorie osobních údajů. Do poznámek objednávky nevkládejte citlivé informace. Jsou používána přiměřená technická a organizační opatření; žádný způsob přenosu či ukládání dat na internetu však nelze zaručit jako absolutně bezpečný."
    ]
  },
  cookies: {
    title: { en: "Cookie Policy", cs: "Zásady používání cookies" },
    en: [
      "ART TO INK uses strictly necessary cookies or similar storage only where needed to provide the website, maintain security, remember essential checkout state or deliver a service expressly requested by the visitor.",
      "Analytics, advertising and other non-essential cookies must remain disabled until the visitor has been given clear information and a genuine choice through a consent interface. Withdrawing or changing consent must be as easy as giving it.",
      "Browser local storage used to retain a shopping cart is not used for advertising. It remains on the visitor's device and can be cleared through browser settings. Clearing it may remove items saved in the cart.",
      "You can manage or delete cookies and site storage in your browser settings. Blocking strictly necessary storage may prevent parts of the shop or checkout from working.",
      "For questions about cookies and personal data, contact info@art-to-ink.com. This policy should be updated if analytics, advertising pixels or additional third-party services are enabled."
    ],
    cs: [
      "ART TO INK používá nezbytné cookies nebo obdobné úložiště pouze v rozsahu potřebném pro provoz webu, zabezpečení, zapamatování nezbytného stavu objednávky nebo poskytnutí služby, o kterou návštěvník výslovně požádal.",
      "Analytické, reklamní a jiné nepovinné cookies musí zůstat vypnuté, dokud návštěvník nedostane srozumitelné informace a skutečnou možnost volby prostřednictvím rozhraní pro souhlas. Odvolání nebo změna souhlasu musí být stejně snadná jako jeho udělení.",
      "Lokální úložiště pro uchování obsahu košíku neslouží k reklamě. Data zůstávají v zařízení návštěvníka a lze je vymazat v nastavení prohlížeče. Vymazáním se mohou odstranit také položky uložené v košíku.",
      "Cookies a úložiště webu můžete spravovat nebo mazat v nastavení prohlížeče. Blokování nezbytného úložiště může omezit funkčnost některých částí obchodu nebo pokladny.",
      "Dotazy k cookies a osobním údajům směřujte na info@art-to-ink.com. Tyto zásady je nutné aktualizovat, pokud budou zapnuty analytické nástroje, reklamní pixely nebo další služby třetích stran."
    ]
  }
};

export default async function LegalPage({ params, searchParams }: { params: Promise<{ document: string }>; searchParams: Promise<{ lang?: string }> }) {
  const { document } = await params;
  const { lang } = await searchParams;
  if (!Object.hasOwn(content, document)) notFound();
  const key = document as DocumentKey;
  const locale: Locale = lang === "cs" ? "cs" : "en";
  const item = content[key];
  const paragraphs = locale === "cs" ? item.cs : item.en;
  return <main style={{ minHeight: "100vh", background: "#090908", color: "#f7f3eb", padding: "48px 20px" }}>
    <article style={{ maxWidth: 850, margin: "0 auto" }}>
      <nav style={{ display: "flex", justifyContent: "space-between", gap: 16, marginBottom: 36 }}>
        <Link href={"/?lang=" + (locale === "cs" ? "cs" : "en")}>ART TO INK</Link>
        <span><Link href={"?lang=en"}>EN</Link> / <Link href={"?lang=cs"}>CZ</Link></span>
      </nav>
      <h1 style={{ font: "400 42px Georgia,serif", marginBottom: 24 }}>{item.title[locale]}</h1>
      {paragraphs.map((paragraph, index) => <p key={index} style={{ color: "#d3cabb", lineHeight: 1.8, margin: "0 0 18px" }}>{paragraph}</p>)}
      <p style={{ color: "#a99e8e", fontSize: 12, marginTop: 36 }}>ART TO INK · Kateřina Pohnětalová · IČO 72141760</p>
    </article>
  </main>;
}
