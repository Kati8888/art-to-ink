import { createHash, randomBytes } from "node:crypto";
import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { getCommerceBindings } from "@/lib/cloudflare-commerce";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const token = request.headers.get("authorization")?.replace(/^Bearer\\s+/i, "");
    if (!token) return NextResponse.json({ error: "Sign in to access your purchases." }, { status: 401 });
    const supabaseUrl = process.env.SUPABASE_URL, anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (!supabaseUrl || !anonKey) throw new Error("Supabase authentication is not configured.");
    const authClient = createClient(supabaseUrl, anonKey, { auth: { persistSession: false, autoRefreshToken: false } });
    const { data: auth, error } = await authClient.auth.getUser(token);
    if (error || !auth.user?.email || !auth.user.email_confirmed_at) return NextResponse.json({ error: "Verify your account email and sign in again." }, { status: 403 });
    const body = await request.json() as { sessionId?: unknown };
    const sessionId = typeof body.sessionId === "string" ? body.sessionId : "";
    if (!/^cs_(test|live)_/.test(sessionId)) return NextResponse.json({ error: "Invalid checkout session." }, { status: 400 });
    const { db } = await getCommerceBindings();
    const order = await db.prepare(`SELECT id,status,customer_email FROM orders
      WHERE stripe_checkout_session_id=? AND lower(customer_email)=lower(?) LIMIT 1`)
      .bind(sessionId, auth.user.email).first<{ id: string; status: string; customer_email: string }>();
    if (!order || order.status !== "fulfilled") return NextResponse.json({ error: "Your paid order is not yet ready for download." }, { status: 409 });
    const records = await db.prepare("SELECT r2_object_key,file_name FROM download_links WHERE order_id=? AND revoked_at IS NULL ORDER BY created_at ASC")
      .bind(order.id).all<{ r2_object_key: string; file_name: string }>();
    if (!records.results?.length) return NextResponse.json({ error: "This order does not contain downloadable artwork." }, { status: 404 });
    const site = process.env.NEXT_PUBLIC_SITE_URL;
    if (!site) throw new Error("Missing NEXT_PUBLIC_SITE_URL.");
    const origin = new URL(site);
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
    const urls: string[] = [];
    for (const record of records.results) {
      const downloadToken = randomBytes(32).toString("base64url");
      await db.prepare(`INSERT INTO download_links (token_hash,order_id,r2_object_key,file_name,expires_at) VALUES (?,?,?,?,?)`)
        .bind(createHash("sha256").update(downloadToken).digest("hex"), order.id, record.r2_object_key, record.file_name, expiresAt).run();
      urls.push(`${origin.origin}/api/download/${downloadToken}`);
    }
    return NextResponse.json({ url: urls[0], urls, expiresAt });
  } catch (error) {
    console.error("D1 download link issuance failed:", error);
    return NextResponse.json({ error: "A secure download link could not be issued. Please try again." }, { status: 503 });
  }
}
