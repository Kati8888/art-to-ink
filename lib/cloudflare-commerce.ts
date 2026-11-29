import { getCloudflareContext } from "@opennextjs/cloudflare";

export interface D1Result<T = unknown> { results?: T[]; success?: boolean; meta?: { changes?: number } }
export interface D1Statement {
  bind(...values: unknown[]): D1Statement;
  first<T = unknown>(): Promise<T | null>;
  all<T = unknown>(): Promise<D1Result<T>>;
  run(): Promise<D1Result>;
}
export interface D1Database { prepare(query: string): D1Statement; batch<T = unknown>(statements: D1Statement[]): Promise<D1Result<T>[]>; }
export interface PrivateFile {
  body: ReadableStream<Uint8Array>;
  size?: number;
  httpMetadata?: { contentType?: string };
}
export interface PrivateFileStore {
  head(key: string): Promise<{ key: string; size: number; httpMetadata?: { contentType?: string } } | null>;
  get(key: string): Promise<PrivateFile | null>;
}
export interface R2Bucket {
  head(key: string): Promise<{ key: string; size: number; httpMetadata?: { contentType?: string } } | null>;
  get(key: string): Promise<{
    body: ReadableStream<Uint8Array>;
    size: number;
    httpMetadata?: { contentType?: string };
  } | null>;
}

export async function getCommerceBindings() {
  const { env } = await getCloudflareContext({ async: true });
  const bindings = env as unknown as { DB?: D1Database; ARTWORK_BUCKET?: R2Bucket };
  if (!bindings.DB) throw new Error("Cloudflare D1 binding DB is not configured.");
  if (!bindings.ARTWORK_BUCKET) throw new Error("Private Cloudflare R2 binding ARTWORK_BUCKET is not configured.");
  const files: PrivateFileStore = {
    async head(key) {
      const object = await bindings.ARTWORK_BUCKET!.head(key);
      return object ? { key: object.key, size: object.size, httpMetadata: object.httpMetadata } : null;
    },
    async get(key) {
      const object = await bindings.ARTWORK_BUCKET!.get(key);
      if (!object) return null;
      return { body: object.body, size: object.size, httpMetadata: object.httpMetadata };
    },
  };
  return { db: bindings.DB, files };
}
