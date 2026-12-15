"use client";

import { useEffect, useState } from "react";

const CART_KEY = "art-to-ink-guest-cart";
const CART_EVENT = "art-to-ink-cart-updated";

function readCartCount() {
  try {
    const items = JSON.parse(window.localStorage.getItem(CART_KEY) ?? "[]") as Array<{ quantity?: number }>;
    return items.reduce((sum, item) => sum + (Number.isFinite(item.quantity) ? Math.max(0, Math.floor(item.quantity ?? 0)) : 1), 0);
  } catch {
    return 0;
  }
}

export function CartCountLink({ href, locale, className = "" }: { href: string; locale: "en" | "cs"; className?: string }) {
  const [count, setCount] = useState(0);

  useEffect(() => {
    const update = () => setCount(readCartCount());
    update();
    window.addEventListener("storage", update);
    window.addEventListener(CART_EVENT, update);
    return () => {
      window.removeEventListener("storage", update);
      window.removeEventListener(CART_EVENT, update);
    };
  }, []);

  const label = locale === "cs" ? "Košík" : "Your cart";
  return <a className={className} href={href} aria-label={count > 0 ? `${label} (${count})` : label}>{count > 0 ? `${label} (${count})` : label}</a>;
}
