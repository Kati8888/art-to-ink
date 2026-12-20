import { createHash, randomBytes } from "node:crypto";
import { NextResponse } from "next/server";
import Stripe from "stripe";
import { getArtworkSku, getSecureDownloadObject } from "@/lib/secure-assets";
import { getCommerceBindings } from "@/lib/cloudflare-commerce";
import { getStripe } from "@/lib/stripe";
import { getRuntimeEnv } from "@/lib/runtime-env";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type OrderRow = {
  id: string;
  customer_email: string;
  customer_name: string | null;
  status: string;
  items_json: string;
};

type CartItem = { kind?: "artwork"; productSlug: string; variantKey: string; format: "colour" | "blackAndWhite"; quantity: number } | { kind: "license"; licenseId: "artist" | "studio" | "full-catalogue"; quantity: 1 };

type VariantRow = {
  product_slug: string;
  product_title: string;
  variant_key: string;
  artwork_format: "colour" | "blackAndWhite";
  price_minor: number;
  currency: string;
  r2_object_key: string;
};
type LicensePackageRow = { code: string; title: string; allowance: string; audience: string; validity_months: number; active: number };

async function requiredEnv(name: string): Promise<string> {
  return getRuntimeEnv(name);
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, character => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  })[character] ?? character);
}

export async function POST(request: Request) {
  const signature = request.headers.get("stripe-signature");
  if (!signature) return NextResponse.json({ error: "Missing Stripe signature." }, { status: 400 });

  let event: Stripe.Event;
  try {
    const stripe = await getStripe();
    event = stripe.webhooks.constructEvent(
      await request.text(),
      signature,
      await requiredEnv("STRIPE_WEBHOOK_SECRET"),
    );
  } catch (error) {
    console.error("Stripe webhook signature verification failed:", error);
    return NextResponse.json({ error: "Invalid webhook signature." }, { status: 400 });
  }

  try {
    const { db, files } = await getCommerceBindings();
    await db.prepare("INSERT OR IGNORE INTO stripe_events (event_id, event_type) VALUES (?, ?)")
      .bind(event.id, event.type).run();

    const eventRow = await db.prepare("SELECT processed_at FROM stripe_events WHERE event_id = ?")
      .bind(event.id).first<{ processed_at: string | null }>();
    if (eventRow?.processed_at) return NextResponse.json({ received: true, duplicate: true });

    if (event.type === "charge.refunded") {
      const charge = event.data.object as Stripe.Charge;
      const paymentIntentId = typeof charge.payment_intent === "string" ? charge.payment_intent : null;
      if (paymentIntentId && charge.refunded) {
        await db.prepare("UPDATE orders SET status = 'refunded' WHERE stripe_payment_intent_id = ?")
          .bind(paymentIntentId).run();
        await db.prepare("UPDATE download_links SET revoked_at = CURRENT_TIMESTAMP WHERE order_id IN (SELECT id FROM orders WHERE stripe_payment_intent_id = ?)")
          .bind(paymentIntentId).run();
        await db.prepare("UPDATE license_entitlements SET status = 'revoked' WHERE order_id IN (SELECT id FROM orders WHERE stripe_payment_intent_id = ?)")
          .bind(paymentIntentId).run();
      }
      await db.prepare("UPDATE stripe_events SET processed_at = CURRENT_TIMESTAMP WHERE event_id = ?").bind(event.id).run();
      return NextResponse.json({ received: true });
    }

    if (event.type !== "checkout.session.completed" && event.type !== "checkout.session.async_payment_succeeded") {
      await db.prepare("UPDATE stripe_events SET processed_at = CURRENT_TIMESTAMP WHERE event_id = ?").bind(event.id).run();
      return NextResponse.json({ received: true, ignored: true });
    }

    const session = event.data.object as Stripe.Checkout.Session;
    if (session.payment_status !== "paid" && session.payment_status !== "no_payment_required") {
      return NextResponse.json({ received: true, awaitingPayment: true });
    }

    const order = await db.prepare(`
      SELECT id, customer_email, customer_name, status, items_json
      FROM orders WHERE stripe_checkout_session_id = ? LIMIT 1
    `).bind(session.id).first<OrderRow>();
    if (!order) throw new Error("No pending D1 order exists for this Stripe Checkout Session.");
    if (order.status === "fulfilled") {
      await db.prepare("UPDATE stripe_events SET processed_at = CURRENT_TIMESTAMP WHERE event_id = ?").bind(event.id).run();
      return NextResponse.json({ received: true, duplicate: true });
    }
    if (order.status === "refunded") {
      await db.prepare("UPDATE stripe_events SET processed_at = CURRENT_TIMESTAMP WHERE event_id = ?").bind(event.id).run();
      return NextResponse.json({ received: true, refunded: true });
    }

    const email = session.customer_details?.email ?? session.customer_email ?? order.customer_email;
    if (!email) throw new Error("The paid Stripe session has no customer email.");
    const savedItems = JSON.parse(order.items_json) as CartItem[];
    if (!Array.isArray(savedItems) || savedItems.length < 1) throw new Error("The saved order has no line items.");
    if (session.metadata?.digital_content_consent !== "true") throw new Error("The Stripe session lacks the required immediate digital delivery consent.");
    const paidAt = new Date(event.created * 1000);
    if (!Number.isFinite(paidAt.getTime())) throw new Error("Stripe event has an invalid payment timestamp.");
    const licenseItems = savedItems.filter((item): item is Extract<CartItem, { kind: "license" }> => "kind" in item && item.kind === "license");
    const items = savedItems.filter((item): item is Extract<CartItem, { kind?: "artwork" }> => !("kind" in item) || item.kind !== "license");
    for (const license of licenseItems) {
      const packageRow = await db.prepare("SELECT code, title, allowance, audience, validity_months, active FROM license_packages WHERE code = ?").bind(license.licenseId).first<LicensePackageRow>();
      if (!packageRow || packageRow.active !== 1 || packageRow.validity_months !== 12) throw new Error(`Purchased licence package is no longer active or valid: ${license.licenseId}`);
      const startsAt = paidAt.toISOString();
      const expires = new Date(paidAt.getTime());
      expires.setUTCFullYear(expires.getUTCFullYear() + 1);
      const expiresAt = expires.toISOString();
      await db.prepare(`INSERT OR IGNORE INTO license_entitlements (id, order_id, customer_email, license_code, activated_at, expires_at) VALUES (?, ?, ?, ?, ?, ?)`)
        .bind(crypto.randomUUID(), order.id, email, license.licenseId, startsAt, expiresAt).run();
    }
    if (items.length === 0) {
      await db.prepare("UPDATE orders SET status = 'fulfilled', fulfilled_at = CURRENT_TIMESTAMP, stripe_payment_intent_id = ?, stripe_customer_id = ?, amount_total = ?, currency = ? WHERE id = ?")
        .bind(typeof session.payment_intent === "string" ? session.payment_intent : null, typeof session.customer === "string" ? session.customer : null, session.amount_total ?? 0, session.currency ?? "eur", order.id).run();
      await db.prepare("UPDATE stripe_events SET processed_at = CURRENT_TIMESTAMP WHERE event_id = ?").bind(event.id).run();
      return NextResponse.json({ received: true, fulfilled: true, licensesActivated: licenseItems.length });
    }
    const metadataSkus = (session.metadata?.skus ?? "").split(",").filter(Boolean);
    const expectedSkus = items.map(item => getArtworkSku(item.productSlug, item.variantKey as never, item.format));
    if (metadataSkus.length !== expectedSkus.length || expectedSkus.some((sku, index) => !sku || sku !== metadataSkus[index])) {
      throw new Error("Stripe SKU metadata does not match the saved order items.");
    }
    const intendedUse = session.metadata?.intendedUse;
    if (!intendedUse || !["personal-tattoo", "professional-client-tattoo", "personal-reference"].includes(intendedUse)) {
      throw new Error("Stripe session is missing a valid intendedUse value.");
    }

    const clauses = items.map(() => "(v.product_slug = ? AND v.variant_key = ? AND v.artwork_format = ?)").join(" OR ");
    const values = items.flatMap(item => [item.productSlug, item.variantKey, item.format]);
    const catalogue = await db.prepare(`
      SELECT v.product_slug, p.title AS product_title, v.variant_key, v.artwork_format,
             v.price_minor, v.currency, v.r2_object_key
      FROM product_variants v JOIN products p ON p.slug = v.product_slug
      WHERE v.active = 1 AND p.active = 1 AND (${clauses})
    `).bind(...values).all<VariantRow>();
    const variants = catalogue.results ?? [];
    if (variants.length !== items.length) throw new Error("One or more purchased variants are no longer published.");

    const downloadRows: Array<{ token: string; key: string; fileName: string; title: string }> = [];
    for (const item of items) {
      const variant = variants.find(row => row.product_slug === item.productSlug &&
        row.variant_key === item.variantKey && row.artwork_format === item.format);
      if (!variant) throw new Error("A purchased variant could not be resolved.");
      // D1 is the deployed catalogue's source of truth for the private R2 key.
      // Older catalogue migrations use product-prefixed keys while the static SKU map
      // uses flat upload names; comparing those two representations caused every paid
      // webhook to fail before Resend. Validate the key's product namespace and then
      // verify the actual private object exists in R2.
      const objectKey = variant.r2_object_key;
      if (!objectKey || !objectKey.startsWith(`${item.productSlug}/`) || objectKey.includes("..") || objectKey.startsWith("/")) {
        throw new Error(`Unsafe or mismatched R2 object key for ${item.productSlug}/${item.variantKey}/${item.format}.`);
      }
      let stored;
      try { stored = await files.head(objectKey); }
      catch (storageError) { throw new Error(`R2 HEAD failed for purchased artwork ${objectKey}: ${storageError instanceof Error ? storageError.message : String(storageError)}`); }
      if (!stored || stored.size <= 0) throw new Error(`Paid artwork is missing or empty in private R2 storage: ${objectKey}`);
      for (let quantity = 0; quantity < item.quantity; quantity += 1) {
        const token = randomBytes(32).toString("base64url");
        downloadRows.push({
          token,
          key: objectKey,
          fileName: variant.r2_object_key.split("/").pop() || "art-to-ink-artwork",
          title: variant.product_title,
        });
      }
    }

    await db.prepare(`
      UPDATE orders SET status = 'paid',
        stripe_payment_intent_id = ?, stripe_customer_id = ?,
        amount_total = ?, currency = ?
      WHERE id = ?
    `).bind(
      typeof session.payment_intent === "string" ? session.payment_intent : null,
      typeof session.customer === "string" ? session.customer : null,
      session.amount_total ?? 0,
      session.currency ?? "eur",
      order.id,
    ).run();

    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
    const insertLinks = downloadRows.map(row => db.prepare(`
      INSERT INTO download_links (token_hash, order_id, r2_object_key, file_name, expires_at)
      VALUES (?, ?, ?, ?, ?)
    `).bind(createHash("sha256").update(row.token).digest("hex"), order.id, row.key, row.fileName, expiresAt));
    if (insertLinks.length) await db.batch(insertLinks);

    const siteUrl = new URL(await requiredEnv("NEXT_PUBLIC_SITE_URL")).origin;
    const linksHtml = downloadRows.map(row =>
      `<li style="margin:12px 0"><strong>${escapeHtml(row.title)}</strong><br/><a href="${siteUrl}/api/download/${row.token}">Download your artwork</a></li>`
    ).join("");
    const senderEmail = (await getRuntimeEnv("RESEND_FROM_EMAIL").catch(() => "orders@art-to-ink.com")).replace(/^.*<([^>]+)>.*$/, "$1").trim();
    const resendKey = await requiredEnv("RESEND_API_KEY");
    const licenseDetails = licenseItems.map(item => {
      const expiry = new Date(paidAt.getTime()); expiry.setUTCFullYear(expiry.getUTCFullYear() + 1);
      const labels: Record<string, string> = { artist: "Independent Artist (5 designs)", studio: "Tattoo Studio (20 designs)", "full-catalogue": "Full Catalogue (unlimited designs)" };
      return `<li><strong>${escapeHtml(labels[item.licenseId] ?? item.licenseId)}</strong> — valid until ${escapeHtml(expiry.toISOString().slice(0, 10))}</li>`;
    }).join("");
    const html = `<!doctype html><html><body style="font-family:Arial,sans-serif;background:#f5f0e7;color:#17130d;padding:28px"><main style="max-width:600px;margin:auto;background:#fffdf8;padding:32px"><p style="letter-spacing:3px;color:#9a762f">ART TO INK</p><h1>Payment confirmed — your order is ready.</h1><p>Thank you. We received your payment. Your private artwork download links expire in 24 hours.</p>${downloadRows.length ? `<h2>Your downloads</h2><ul>${linksHtml}</ul>` : ""}${licenseItems.length ? `<h2>Your annual licence</h2><ul>${licenseDetails}</ul><p>Independent Artist includes 5 designs, Tattoo Studio includes 20 designs, and Full Catalogue is unlimited for the 12-month licence period.</p>` : ""}<p>For help with your order, reply to this email.</p></main></body></html>`;
    const emailResponse = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { "Authorization": `Bearer ${resendKey}`, "Content-Type": "application/json", "Idempotency-Key": `art-to-ink-order-${order.id}` },
      body: JSON.stringify({
        from: `ART TO INK <${senderEmail}>`, to: [email], subject: "Your ART TO INK artwork is ready", html,
        text: `Thank you for your ART TO INK order. Payment confirmed.\n${downloadRows.length ? `Your private download links expire in 24 hours:\n${downloadRows.map(row => row.title + ": " + siteUrl + "/api/download/" + row.token).join("\n")}\n` : ""}${licenseItems.length ? `Annual licences (valid until ${new Date(new Date(paidAt.getTime()).setUTCFullYear(paidAt.getUTCFullYear() + 1)).toISOString().slice(0, 10)}): ${licenseItems.map(item => item.licenseId).join(", ")}` : ""}`, 
      }),
    });
    if (!emailResponse.ok) {
      const detail = await emailResponse.text();
      throw new Error(`Resend email delivery failed (${emailResponse.status}): ${detail.slice(0, 500)}`);
    }

    await db.prepare("UPDATE orders SET status = 'fulfilled', fulfilled_at = CURRENT_TIMESTAMP WHERE id = ?")
      .bind(order.id).run();
    await db.prepare("UPDATE stripe_events SET processed_at = CURRENT_TIMESTAMP WHERE event_id = ?")
      .bind(event.id).run();

    return NextResponse.json({ received: true, fulfilled: true });
  } catch (error) {
    console.error("Stripe order fulfillment failed:", error instanceof Error ? { name: error.name, message: error.message, stack: error.stack } : String(error));
    return NextResponse.json({ error: "Order fulfillment failed and requires a Stripe retry." }, { status: 500 });
  }
}
