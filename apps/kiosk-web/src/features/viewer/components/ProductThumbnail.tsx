"use client";
import type { Product } from "@/types/catalog";
import { getPublishedAsset } from "@/features/catalog/assets";
import { ModelThumbnail } from "./ModelThumbnail";

/** Thumbnail for a product: its photo, else a render of its published GLB, else of its demo model. */
export function ProductThumbnail({ product, accent, color, size, alt = "" }: { product: Product; accent: string; color?: string; size?: number; alt?: string }) {
  const asset = getPublishedAsset(product.id);
  return (
    <ModelThumbnail
      kind={product.model.kind}
      assetUrl={asset?.thumbnailUrl ? undefined : asset?.assetUrl}
      image={product.image ?? asset?.thumbnailUrl}
      color={color ?? product.variants[0].color}
      accent={accent}
      alt={alt}
      size={size}
    />
  );
}
