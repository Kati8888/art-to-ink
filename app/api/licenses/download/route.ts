import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { getCommerceBindings } from "@/lib/cloudflare-commerce";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const token = request.headers.get("authorization")?.replace(/^Bearer\\s+/i, "");
  const activationId = new URL(request.url).searchParams.get("activationId") ?? "";
  if (!token || !/^[0-9a-f-]{36}$/i.test(activationId)) return NextResponse.json({ error: "Sign in and select a valid licensed design." }, { status: 401 });
  try {
    const url = process.env.SUPABASE_URL, anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (!url || !anon) throw new Error("Supabase authentication is not configured.");
    const authClient = createClient(url, anon, { auth: { persistSession: false, autoRefreshToken: false } });
    const { data: auth, error } = await authClient.auth.getUser(token);
    if (error || !auth.user?.email || !auth.user.email_confirmed_at) return NextResponse.json({ error: "Your verified account is required." }, { status: 403 });
    const { db, files } = await getCommerceBindings();
    const row = await db.prepare(`SELECT a.r2_object_key,a.file_name,e.expires_at,e.status,e.customer_email
      FROM license_activations a JOIN license_entitlements e ON e.id=a.entitlement_id
      WHERE a.id=? AND lower(e.customer_email)=lower(?) LIMIT 1`).bind(activationId, auth.user.email)
      .first<{ r2_object_key: string; file_name: string; expires_at: string; status: string; customer_email: string }>();
    if (!row || row.status !== "active" || !Number.isFinite(Date.parse(row.expires_at)) || Date.parse(row.expires_at) <= Date.now()) {
      return NextResponse.json({ error: "This licensed design is expired, revoked or does not belong to your account." }, { status: 404 });
    }
    const object = await files.get(row.r2_object_key);
    if (!object?.body) return NextResponse.json({ error: "The licensed artwork file is temporarily unavailable." }, { status: 503 });
    const fileName = row.file_name.replace(/[\\r\\n"]/g, "").slice(0, 160) || "art-to-ink-artwork";
    return new Response(object.body, { headers: {
      "Content-Type": object.httpMetadata?.contentType ?? (fileName.toLowerCase().endsWith(".zip") ? "application/zip" : "image/png"),
      "Content-Disposition": `attachment; filename="${fileName}"`,
      "Cache-Control": "private, no-store, max-age=0",
      "X-Content-Type-Options": "nosniff",
      ...(typeof object.size === "number" ? { "Content-Length": String(object.size) } : {}),
    } });
  } catch (error) {
    console.error("D1 licensed download failed:", error);
    return NextResponse.json({ error: "The licensed download is temporarily unavailable." }, { status: 503 });
  }
}
