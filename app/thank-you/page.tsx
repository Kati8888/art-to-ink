import Link from "next/link";
import { GuestOrderDownloads } from "@/components/GuestOrderDownloads";

type SearchParams = Promise<{ session_id?: string; lang?: string }>;

export default async function ThankYouPage({ searchParams }: { searchParams: SearchParams }) {
  const { session_id: sessionId, lang } = await searchParams;
  const cs = lang === "cs";
  const validSessionId = typeof sessionId === "string" && /^cs_(test|live)_[A-Za-z0-9]+$/.test(sessionId) ? sessionId : null;

  return (
    <main className="section">
      <div className="section-inner" style={{ maxWidth: 760 }}>
        <nav style={{ display: "flex", justifyContent: "flex-end", gap: 12 }}><Link href="?lang=en">EN</Link> / <Link href="?lang=cs">CZ</Link></nav>
        <span className="eyebrow">ART TO INK · {cs ? "STAV OBJEDNÁVKY" : "ORDER STATUS"}</span>
        <h1 style={{ font: "clamp(48px,8vw,86px)/.95 Georgia,serif", margin: "22px 0" }}>
          {cs ? "Děkujeme za objednávku." : "Thank you for your order."}
        </h1>
        {validSessionId ? (
          <GuestOrderDownloads sessionId={validSessionId} locale={cs ? "cs" : "en"} />
        ) : (
          <div className="notice">
            <strong>{cs ? "Tuto platební relaci se nepodařilo ověřit." : "We could not verify this checkout session."}</strong>
            <p>{cs ? "Vraťte se prosím na odkaz potvrzení platby nebo kontaktujte podporu ART TO INK." : "Please return to the payment confirmation link or contact ART TO INK support."}</p>
          </div>
        )}
        <p className="muted" style={{ marginTop: 32 }}>{cs ? "Máte dotaz k objednávce? Kontaktujte podporu ART TO INK." : "Questions about your order? Contact ART TO INK support."}</p>
        <Link href="/" className="button secondary">{cs ? "Zpět na ART TO INK" : "Back to ART TO INK"}</Link>
      </div>
    </main>
  );
}
