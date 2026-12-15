import { getCloudflareContext } from "@opennextjs/cloudflare";

/** Read Worker secrets/vars from the active Cloudflare runtime; process.env is only a local-dev fallback. */
export async function getRuntimeEnv(name: string): Promise<string> {
  try {
    const { env } = await getCloudflareContext({ async: true });
    const value = (env as unknown as Record<string, unknown>)[name];
    if (typeof value === "string" && value.trim()) return value.trim();
  } catch (error) {
    // During local Next.js development there is no Cloudflare request context.
    if (process.env.NODE_ENV === "production") throw error;
  }
  const fallback = process.env[name];
  if (fallback?.trim()) return fallback.trim();
  throw new Error(`Missing Cloudflare production setting: ${name}`);
}
