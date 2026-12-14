"use client";

import { useState } from "react";

const CART_KEY = "art-to-ink-guest-cart";
type GuestCartItem = { kind: "artwork"; productSlug: string; variantKey: string; format: "colour" | "blackAndWhite"; quantity: number; intendedUse?: string } | { kind: "license"; licenseId: "artist" | "studio" | "full-catalogue"; quantity: 1 };

export function AddLicenseToCart({ licenseId }: { licenseId: string }) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  function add() {
    if (!["artist", "studio", "full-catalogue"].includes(licenseId)) return;
    setBusy(true); setMessage("");
    try {
      const current = JSON.parse(window.localStorage.getItem(CART_KEY) ?? "[]") as GuestCartItem[];
      const id = licenseId as "artist" | "studio" | "full-catalogue";
      if (!current.some(item => item.kind === "license" && item.licenseId === id)) current.push({ kind: "license", licenseId: id, quantity: 1 });
      window.localStorage.setItem(CART_KEY, JSON.stringify(current));
      window.location.assign("/cart");
    } catch { setMessage("Could not save this licence. Please enable browser storage."); setBusy(false); }
  }
  return <div style={{ marginTop: 10 }}><button type="button" onClick={add} disabled={busy} className="button secondary">{busy ? "Adding…" : "Add licence to cart"}</button>{message && <p role="alert" style={{ color: "#e8b4a9", fontSize: 12, marginTop: 8 }}>{message}</p>}</div>;
}
