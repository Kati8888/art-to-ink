import type { DesignSize } from "@/lib/products";
import type { ArtworkVariant } from "@/src/config/artworkMapping";
import { getArtworkAsset } from "@/src/config/artworkMapping";

export type ArtworkFormat = "colour" | "blackAndWhite";

const canonicalDesignId: Record<string, string> = {
  "brain-heart": "brain-heart",
  "lion-heart": "lion-heart",
  "faces-within": "aura-of-pete",
  "aura-of-pete": "aura-of-pete",
  "war-mask": "war-mask",
  "sea-dragons": "assimilation-seahorses",
  "assimilation-seahorses": "assimilation-seahorses",
  "mrs-beer": "mrs-beer",
  "goodbye-london": "goodbye-london",
  "good-bye-london": "goodbye-london",
  "war-inside": "war-inside",
};

export function getCanonicalArtworkDesignId(productId: string): string | null { return canonicalDesignId[productId] ?? null; }

export function getArtworkSku(productId: string, size: DesignSize, format: ArtworkFormat): string | null {
  const designId = canonicalDesignId[productId];
  if (!designId) return null;
  const variant: ArtworkVariant = format === "colour" ? "color" : "bw";
  const sku = `${designId}__${variant}__${size}`;
  return getArtworkAsset(sku) ? sku : null;
}

export function getSecureDownloadObject(productId: string, size: DesignSize, format: ArtworkFormat): string | null {
  const sku = getArtworkSku(productId, size, format);
  return sku ? getArtworkAsset(sku)?.objectKey ?? null : null;
}
