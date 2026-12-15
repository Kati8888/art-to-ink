import { createHash, randomBytes } from "node:crypto";
import { NextResponse } from "next/server";
import { getCommerceBindings } from "@/lib/cloudflare-commerce";
import { getStripe } from "@/lib/stripe";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Order = { id: string; status: string; items_json: string; created_at: string };
type Item = { kind?: "artwork"; productSlug: string; variantKey: string; format: "colour" | "blackAndWhite"; quantity: number } | { kind: "license"; licenseId: string; quantity: 1 };
type Variant = { product_slug: string; product_title: string; variant_key: string; artwork_format: string; r2_object_key: string };

export async function GET(request: Request) {
  const sessionId = new URL(request.url).searchParams.get("session_id") ?? "";
  if (!/^cs_(test|live)_[A-Za-z0-9]+$/.test(sessionId)) {
    return NextResponse.json({ error: "Invalid checkout session." }, { status: 400 });
  }

  try {
    const session = await (await getStripe()).checkout.sessions.retrieve(sessionId);
    if (session.payment_status !== "paid" && session.payment_status !== "no_payment_required") {
      return NextResponse.json({ error: "Payment has not been confirmed yet." }, { status: 409 });
    }

    const { db, files } = await getCommerceBindings();
    const order = await db.prepare(
      "SELECT id, status, items_json, created_at FROM orders WHERE stripe_checkout_session_id = ? LIMIT 1"
    ).bind(sessionId).first<Order>();
    if (!order) return NextResponse.json({ error: "The paid order is still being recorded. Please retry shortly." }, { status: 409 });
    if (order.status === "refunded") return NextResponse.json({ error: "This order has been refunded." }, { status: 410 });
    if (order.status !== "fulfilled") return NextResponse.json({ error: "Your payment is confirmed; secure delivery is still processing." }, { status: 409 });

    const expiresAt = new Date(Date.parse(order.created_at.replace(" ", "T") + (order.created_at.endsWith("Z") ? "" : "Z")) + 7 * 24 * 60 * 60 * 1000);
    if (!Number.isFinite(expiresAt.getTime()) || expiresAt.getTime() <= Date.now()) {
      return NextResponse.json({ error: "The seven-day download period has expired. Please contact ART TO INK support." }, { status: 410 });
    }

    const savedItems = JSON.parse(order.items_json) as Item[];
    if (!Array.isArray(savedItems) || savedItems.length < 1 || savedItems.length > 20) {
      throw new Error("The saved order has invalid line items.");
    }
    const items = savedItems.filter((item): item is Extract<Item, { kind?: "artwork" }> => !("kind" in item) || item.kind !== "license");
    if (items.length === 0) return NextResponse.json({ status: "fulfilled", downloads: [], licencePurchase: true }, { headers: { "Cache-Control": "private, no-store, max-age=0" } });

    const downloads: Array<{ title: string; fileName: string; url: string }> = [];
    for (const item of items) {
      const variant = await db.prepare(`
        SELECT v.product_slug, p.title AS product_title, v.variant_key, v.artwork_format, v.r2_object_key
        FROM product_variants v JOIN products p ON p.slug = v.product_slug
        WHERE v.product_slug = ? AND v.variant_key = ? AND v.artwork_format = ?
          AND v.active = 1 AND p.active = 1 LIMIT 1
      `).bind(item.productSlug, item.variantKey, item.format).first<Variant>();
      if (!variant) throw new Error("A purchased artwork variant is no longer published.");
      const stored = await files.head(variant.r2_object_key);
      if (!stored || stored.size <= 0) throw new Error("A purchased private artwork file is missing.");

      const token = randomBytes(32).toString("base64url");
      const fileName = variant.r2_object_key.split("/").pop() || "art-to-ink-artwork";
      await db.prepare(`
        INSERT INTO download_links (token_hash, order_id, r2_object_key, file_name, expires_at)
        VALUES (?, ?, ?, ?, ?)
      `).bind(
        createHash("sha256").update(token).digest("hex"),
        order.id,
        variant.r2_object_key,
        fileName,
        expiresAt.toISOString(),
      ).run();
      downloads.push({ title: variant.product_title, fileName, url: `/api/download/${token}` });
    }

    return NextResponse.json({ status: "fulfilled", downloads }, {
      headers: { "Cache-Control": "private, no-store, max-age=0" },
    });
  } catch (error) {
    console.error("Order download links could not be issued:", error);
    return NextResponse.json({ error: "Secure downloads are temporarily unavailable. Please contact ART TO INK support." }, { status: 503 });
  }
}
