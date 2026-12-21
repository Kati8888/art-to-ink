import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { getCommerceBindings } from "@/lib/cloudflare-commerce";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Entitlement = { id: string; license_code: string; expires_at: string; status: string; customer_email: string };
type Variant = { product_slug: string; variant_key: string; artwork_format: string; r2_object_key: string };

export async function POST(request: Request) {
  const token = request.headers.get("authorization")?.replace(/^Bearer\\s+/i, "");
  if (!token) return NextResponse.json({ error: "Sign in to use your annual licence." }, { status: 401 });
  try {
    const url = process.env.SUPABASE_URL, anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (!url || !anon) throw new Error("Supabase authentication is not configured.");
    const authClient = createClient(url, anon, { auth: { persistSession: false, autoRefreshToken: false } });
    const { data: auth, error: authError } = await authClient.auth.getUser(token);
    if (authError || !auth.user?.email || !auth.user.email_confirmed_at) return NextResponse.json({ error: "Verify your email and sign in again." }, { status: 403 });
    const body = await request.json() as { licenseId?: unknown; designSlug?: unknown; variantKey?: unknown; format?: unknown };
    const entitlementId = typeof body.licenseId === "string" ? body.licenseId : "";
    const designSlug = typeof body.designSlug === "string" ? body.designSlug.trim().toLowerCase() : "";
    const variantKey = typeof body.variantKey === "string" ? body.variantKey : "detailed";
    const format = body.format;
    if (!/^[0-9a-f-]{36}$/i.test(entitlementId) || !/^[a-z0-9-]{2,80}$/.test(designSlug) ||
        !["mini","small","detailed","premium","collection"].includes(variantKey) ||
        (format !== "colour" && format !== "blackAndWhite")) return NextResponse.json({ error: "Invalid licence activation request." }, { status: 400 });
    const { db, files } = await getCommerceBindings();
    const entitlement = await db.prepare(`SELECT e.id,e.license_code,e.expires_at,e.status,e.customer_email
      FROM license_entitlements e WHERE e.id=? AND lower(e.customer_email)=lower(?) LIMIT 1`)
      .bind(entitlementId, auth.user.email).first<Entitlement>();
    if (!entitlement || entitlement.status !== "active" || Date.parse(entitlement.expires_at) <= Date.now()) {
      return NextResponse.json({ error: "This licence is expired, revoked or does not belong to your account." }, { status: 403 });
    }
    const limits: Record<string, number> = { artist: 5, studio: 20, "full-catalogue": Number.POSITIVE_INFINITY };
    const limit = limits[entitlement.license_code];
    if (limit === undefined) throw new Error("Unknown licence package.");
    const existing = await db.prepare("SELECT id FROM license_activations WHERE entitlement_id=? AND design_slug=? LIMIT 1")
      .bind(entitlementId, designSlug).first<{ id: string }>();
    if (existing) return NextResponse.json({ activated: true, activationId: existing.id, alreadyActivated: true });
    const count = await db.prepare("SELECT COUNT(*) AS used FROM license_activations WHERE entitlement_id=?")
      .bind(entitlementId).first<{ used: number }>();
    if ((count?.used ?? 0) >= limit) return NextResponse.json({ error: `Your ${entitlement.license_code} licence limit of ${limit} designs has been reached.` }, { status: 409 });
    const variant = await db.prepare(`SELECT v.product_slug,v.variant_key,v.artwork_format,v.r2_object_key
      FROM product_variants v JOIN products p ON p.slug=v.product_slug
      WHERE v.product_slug=? AND v.variant_key=? AND v.artwork_format=? AND v.active=1 AND p.active=1 LIMIT 1`)
      .bind(designSlug, variantKey, format).first<Variant>();
    if (!variant) return NextResponse.json({ error: "This artwork version is not available." }, { status: 404 });
    const object = await files.head(variant.r2_object_key);
    if (!object || object.size <= 0) throw new Error(`Licensed artwork is missing from private R2: ${variant.r2_object_key}`);
    const activationId = randomUUID();
    await db.prepare(`INSERT INTO license_activations
      (id,entitlement_id,design_slug,variant_key,artwork_format,r2_object_key,file_name)
      VALUES (?,?,?,?,?,?,?)`)
      .bind(activationId, entitlementId, designSlug, variantKey, format, variant.r2_object_key, variant.r2_object_key.split("/").pop() || "art-to-ink-artwork")
      .run();
    return NextResponse.json({ activated: true, activationId, remaining: Number.isFinite(limit) ? Math.max(0, limit - (count?.used ?? 0) - 1) : null, expiresAt: entitlement.expires_at });
  } catch (error) {
    console.error("D1 licence activation failed:", error);
    return NextResponse.json({ error: "The licence could not activate this design. Please try again." }, { status: 503 });
  }
}
