import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { getSupabaseAdmin } from "@/lib/supabase-admin";
import { getCommerceBindings } from "@/lib/cloudflare-commerce";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const token = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
  if (!token) return NextResponse.json({ error: "Sign in to view your account." }, { status: 401 });
  try {
    const url = process.env.SUPABASE_URL;
    const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (!url || !anon) throw new Error("Supabase public authentication is not configured.");
    const authClient = createClient(url, anon, { auth: { persistSession: false, autoRefreshToken: false } });
    const { data, error } = await authClient.auth.getUser(token);
    if (error || !data.user?.id) return NextResponse.json({ error: "Your session has expired. Please sign in again." }, { status: 401 });
    const admin = getSupabaseAdmin();
    const [orders, licenses] = await Promise.all([
      admin.from("orders").select("id,stripe_checkout_session_id,customer_name,purchase_type,product_slug,variant,artwork_format,amount_total,currency,fulfillment_status,created_at,download_expires_at")
        .eq("customer_id", data.user.id).order("created_at", { ascending: false }).limit(100),
      admin.from("customer_licenses").select("id,customer_email,license_package_id,starts_at,expires_at,purchased_credits,used_credits,status,license_packages(code,title)")
        .eq("customer_id", data.user.id).order("created_at", { ascending: false }).limit(100),
    ]);
    if (orders.error) throw orders.error;
    if (licenses.error) throw licenses.error;
    let commerceOrders: Array<Record<string, unknown>> = [];
    let purchasedLicences: Array<Record<string, unknown>> = [];
    let licenceActivations: Array<Record<string, unknown>> = [];
    try {
      const { db } = await getCommerceBindings();
      const orderResult = await db.prepare(`SELECT id,stripe_checkout_session_id,customer_name,amount_total,currency,status,created_at,items_json
        FROM orders WHERE lower(customer_email)=lower(?) ORDER BY created_at DESC LIMIT 100`)
        .bind(data.user.email ?? "").all<Record<string, unknown>>();
      commerceOrders = orderResult.results ?? [];
      const result = await db.prepare(`SELECT e.id, e.license_code, p.title, p.allowance, p.audience, p.price_minor,
          e.activated_at, e.expires_at, e.status,
          (SELECT COUNT(*) FROM license_activations a WHERE a.entitlement_id=e.id) AS used_credits,
          CASE e.license_code WHEN 'artist' THEN 5 WHEN 'studio' THEN 20 ELSE NULL END AS purchased_credits
        FROM license_entitlements e JOIN license_packages p ON p.code = e.license_code
        WHERE lower(e.customer_email) = lower(?) ORDER BY e.activated_at DESC LIMIT 100`)
        .bind(data.user.email ?? "").all<Record<string, unknown>>();
      purchasedLicences = result.results ?? [];
      const activations = await db.prepare(`SELECT a.id,a.design_slug,a.variant_key,a.artwork_format,a.file_name,a.created_at,e.expires_at
        FROM license_activations a JOIN license_entitlements e ON e.id=a.entitlement_id
        WHERE lower(e.customer_email)=lower(?) AND e.status='active' AND e.expires_at>CURRENT_TIMESTAMP
        ORDER BY a.created_at DESC LIMIT 200`).bind(data.user.email ?? "").all<Record<string, unknown>>();
      licenceActivations = activations.results ?? [];
    } catch (d1Error) {
      // Older accounts may predate the D1 licence migration; keep legacy account data available.
      console.error("D1 licence entitlements are not available yet:", d1Error);
    }
    return NextResponse.json({ email: data.user.email, orders: [...commerceOrders, ...(orders.data ?? [])].sort((a,b) => Date.parse(String(b.created_at ?? "")) - Date.parse(String(a.created_at ?? ""))), licences: licenses.data ?? [], purchasedLicences, licenceActivations });
  } catch (error) {
    console.error("Account summary failed:", error);
    return NextResponse.json({ error: "Your account information is temporarily unavailable." }, { status: 503 });
  }
}
