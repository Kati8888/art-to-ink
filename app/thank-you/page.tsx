import Link from "next/link";
import { GuestOrderDownloads } from "@/components/GuestOrderDownloads";

type SearchParams = Promise<{ session_id?: string }>;

export default async function ThankYouPage({ searchParams }: { searchParams: SearchParams }) {
  const { session_id: sessionId } = await searchParams;
  const validSessionId = typeof sessionId === "string" && /^cs_(test|live)_[A-Za-z0-9]+$/.test(sessionId) ? sessionId : null;

  return (
    <main className="section">
      <div className="section-inner" style={{ maxWidth: 760 }}>
        <span className="eyebrow">ART TO INK · ORDER STATUS</span>
        <h1 style={{ font: "clamp(48px,8vw,86px)/.95 Georgia,serif", margin: "22px 0" }}>
          Thank you for your order.
        </h1>
        {validSessionId ? (
          <GuestOrderDownloads sessionId={validSessionId} />
        ) : (
          <div className="notice">
            <strong>We could not verify this checkout session.</strong>
            <p>Please return to the payment confirmation link or contact ART TO INK support.</p>
          </div>
        )}
        <p className="muted" style={{ marginTop: 32 }}>Questions about your order? Contact ART TO INK support.</p>
        <Link href="/" className="button secondary">Back to ART TO INK</Link>
      </div>
    </main>
  );
}
