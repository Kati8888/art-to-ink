import { NextResponse } from "next/server";
import { getCommerceBindings } from "@/lib/cloudflare-commerce";
import { getStripe } from "@/lib/stripe";
import { getArtworkSku, getCanonicalArtworkDesignId } from "@/lib/secure-assets";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type CheckoutItem = {
  productSlug: string;
  variantKey: string;
  format: "colour" | "blackAndWhite";
  quantity: number;
};
type PublishedVariant = {
  id: string; product_slug: string; product_title: string; variant_key: string;
  artwork_format: "colour" | "blackAndWhite"; price_minor: number; currency: string; r2_object_key: string;
};
const allowedIntents = new Set(["personal-tattoo", "professional-client-tattoo", "personal-reference"]);
function validEmail(value: unknown): value is string {
  return typeof value === "string" && value.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

export async function POST(request: Request) {
  try {
    const body = await request.json() as { items?: CheckoutItem[]; name?: string; email?: string; phone?: string; intendedUse?: string; licenseAccepted?: boolean };
    const name = typeof body.name === "string" ? body.name.trim().slice(0, 120) : "";
    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const phone = typeof body.phone === "string" ? body.phone.trim().slice(0, 40) : "";
    if (!name || !validEmail(email) || !phone) return NextResponse.json({ error: "Enter your name, a valid email address and phone number." }, { status: 400 });
    if (body.licenseAccepted !== true) return NextResponse.json({ error: "Please accept the ART TO INK licence terms before continuing." }, { status: 400 });
    if (!body.intendedUse || !allowedIntents.has(body.intendedUse)) return NextResponse.json({ error: "Choose a valid intended use." }, { status: 400 });
    if (!Array.isArray(body.items) || body.items.length < 1 || body.items.length > 20) return NextResponse.json({ error: "Your cart is empty or contains too many items." }, { status: 400 });

    const normalizedItems: CheckoutItem[] = [];
    const skus: string[] = [];
    for (const raw of body.items) {
      if (!raw || typeof raw.productSlug !== "string" ||
          !["mini", "small", "detailed", "premium", "collection"].includes(raw.variantKey) ||
          !["colour", "blackAndWhite"].includes(raw.format) ||
          !Number.isInteger(raw.quantity) || raw.quantity < 1 || raw.quantity > 20) {
        return NextResponse.json({ error: "One of the cart items is invalid. Please review your cart." }, { status: 400 });
      }
      const canonicalId = getCanonicalArtworkDesignId(raw.productSlug);
      const sku = getArtworkSku(raw.productSlug, raw.variantKey as never, raw.format);
      if (!canonicalId || !sku) return NextResponse.json({ error: "An artwork selection does not match the published SKU catalogue." }, { status: 400 });
      normalizedItems.push({ ...raw, productSlug: canonicalId });
      skus.push(sku);
    }
    if (new Set(skus).size !== skus.length) return NextResponse.json({ error: "Please combine duplicate cart items before checkout." }, { status: 400 });
    if (skus.join(",").length > 500) return NextResponse.json({ error: "This cart has too many distinct designs for one checkout. Please split it into two orders." }, { status: 400 });

    const { db, files } = await getCommerceBindings();
    const clauses = normalizedItems.map(() => "(v.product_slug = ? AND v.variant_key = ? AND v.artwork_format = ?)").join(" OR ");
    const values = normalizedItems.flatMap(item => [item.productSlug, item.variantKey, item.format]);
    const result = await db.prepare(`SELECT v.id, v.product_slug, p.title AS product_title, v.variant_key, v.artwork_format, v.price_minor, v.currency, v.r2_object_key
      FROM product_variants v JOIN products p ON p.slug = v.product_slug
      WHERE p.active = 1 AND v.active = 1 AND (${clauses})`).bind(...values).all<PublishedVariant>();
    const published = result.results ?? [];
    if (published.length !== normalizedItems.length) return NextResponse.json({ error: "Some selected artwork options are not yet published for secure purchase." }, { status: 409 });

    const lineItems = [];
    for (let i = 0; i < normalizedItems.length; i++) {
      const item = normalizedItems[i];
      const sku = skus[i];
      const variant = published.find(row => row.product_slug === item.productSlug && row.variant_key === item.variantKey && row.artwork_format === item.format);
      if (!variant || !Number.isSafeInteger(variant.price_minor) || variant.price_minor < 50 || variant.currency !== "eur" || !variant.r2_object_key) {
        return NextResponse.json({ error: "A selected artwork option has invalid publication data." }, { status: 409 });
      }
      const asset = await files.head(variant.r2_object_key);
      if (!asset || asset.size <= 0 || variant.r2_object_key !== sku.replaceAll("__", "_") + (item.variantKey === "collection" ? ".zip" : ".png")) {
        return NextResponse.json({ error: "The selected high-resolution file is not yet present in private R2 storage. No payment has been taken." }, { status: 409 });
      }
      lineItems.push({
        quantity: item.quantity,
        price_data: {
          currency: variant.currency,
          unit_amount: variant.price_minor,
          product_data: {
            name: `${variant.product_title} — ${variant.variant_key} — ${variant.artwork_format === "colour" ? "Colour" : "Black & White"}`,
            metadata: { sku, product_slug: variant.product_slug, variant_key: variant.variant_key, artwork_format: variant.artwork_format },
          },
        },
      });
    }

    const siteUrl = process.env.NEXT_PUBLIC_SITE_URL;
    if (!siteUrl) throw new Error("NEXT_PUBLIC_SITE_URL is not configured.");
    const origin = new URL(siteUrl);
    if (origin.protocol !== "https:" && origin.hostname !== "localhost") throw new Error("The storefront URL must use HTTPS.");
    const stripe = await getStripe();
    const orderId = crypto.randomUUID();
    const session = await stripe.checkout.sessions.create({
      mode: "payment", allow_promotion_codes: true, line_items: lineItems,
      customer_creation: "always", customer_email: email, phone_number_collection: { enabled: true },
      success_url: `${origin.origin}/thank-you?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${origin.origin}/cart`,
      metadata: {
        order_id: orderId, customer_name: name, customer_phone: phone,
        item_count: String(normalizedItems.length), skus: skus.join(","), intendedUse: body.intendedUse,
      },
    });
    if (!session.url) throw new Error("Stripe did not return a checkout URL.");
    const amount = lineItems.reduce((sum, line) => sum + line.price_data.unit_amount * line.quantity, 0);
    await db.prepare(`INSERT INTO orders
      (id, stripe_checkout_session_id, customer_email, customer_name, customer_phone, amount_total, currency, items_json, status)
      VALUES (?, ?, ?, ?, ?, ?, 'eur', ?, 'pending')`)
      .bind(orderId, session.id, email, name, phone, amount, JSON.stringify(normalizedItems)).run();
    return NextResponse.json({ url: session.url });
  } catch (error) {
    console.error("Guest checkout could not be started:", error);
    return NextResponse.json({ error: "Secure checkout is not ready yet. Check Cloudflare D1/R2 bindings and Stripe settings." }, { status: 503 });
  }
}
