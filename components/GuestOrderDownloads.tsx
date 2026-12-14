"use client";

import { useEffect, useState } from "react";

type Download = { title: string; fileName: string; url: string };
type ResponseBody = { downloads?: Download[]; error?: string; status?: string; licencePurchase?: boolean };

export function GuestOrderDownloads({ sessionId, locale = "en" }: { sessionId: string; locale?: "en" | "cs" }) {
  const [downloads, setDownloads] = useState<Download[]>([]);
  const [message, setMessage] = useState(locale === "cs" ? "Potvrzujeme platbu a připravujeme vaše soubory…" : "We are confirming your payment and preparing your private downloads…");
  const [licencePurchase, setLicencePurchase] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let attempts = 0;

    const check = async () => {
      try {
        const response = await fetch(`/api/order/downloads?session_id=${encodeURIComponent(sessionId)}`, {
          cache: "no-store",
          headers: { accept: "application/json" },
        });
        const data = await response.json() as ResponseBody;
        if (cancelled) return;
        if (response.ok && Array.isArray(data.downloads) && data.downloads.length > 0) {
          setDownloads(data.downloads);
          setMessage(locale === "cs" ? "Platba je potvrzena. Vaše soukromé soubory jsou připraveny." : "Your payment is confirmed. Your private artwork files are ready.");
          setLoading(false);
          return;
        }
        if (response.ok && data.licencePurchase) {
          setLicencePurchase(true);
          setMessage(locale === "cs" ? "Platba za roční licenci je potvrzena. Licence je aktivní a zobrazí se v zákaznickém účtu po přihlášení stejnou e-mailovou adresou." : "Your annual licence payment is confirmed. The licence is active and will appear in your customer account when you sign in with the same email address.");
          setLoading(false);
          return;
        }
        if (response.status === 409 && attempts < 12) {
          attempts += 1;
          setMessage("Payment received. Secure delivery is finishing; this page will check again automatically.");
          timer = setTimeout(check, 1500);
          return;
        }
        setMessage(data.error ?? "We could not prepare the secure download yet. Please check your confirmation email or contact support.");
        setLoading(false);
      } catch {
        if (cancelled) return;
        if (attempts < 12) {
          attempts += 1;
          timer = setTimeout(check, 1500);
        } else {
          setMessage("We could not connect to the order service. Please check your confirmation email or contact support.");
          setLoading(false);
        }
      }
    };

    void check();
    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
    };
  }, [sessionId]);

  return (
    <section className="notice" aria-live="polite">
      <strong>{loading ? (locale === "cs" ? "Připravuji objednávku…" : "Preparing your order…") : licencePurchase ? (locale === "cs" ? "Roční licence je aktivní." : "Your annual licence is active.") : downloads.length ? (locale === "cs" ? "Vaše návrhy jsou připraveny." : "Your artwork is ready.") : (locale === "cs" ? "Stav objednávky" : "Order status")}</strong>
      <p>{message}</p>
      {licencePurchase && <p style={{ marginTop: 14 }}><a className="button secondary" href={"/account?lang=" + locale}>{locale === "cs" ? "Otevřít zákaznický účet" : "Open customer account"}</a></p>}
      {downloads.length > 0 && (
        <ul style={{ display: "grid", gap: 12, marginTop: 18 }}>
          {downloads.map((item, index) => (
            <li key={item.url}>
              <a className="button" href={item.url} download>{locale === "cs" ? "Stáhnout " + item.title : "Download " + item.title}</a>
              <span className="muted" style={{ display: "block", marginTop: 6 }}>{item.fileName}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
