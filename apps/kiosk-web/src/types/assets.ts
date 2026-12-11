/**
 * Metadata for one 3D asset. Mirrors the `product_assets` table in
 * PostgreSQL (snake_case there, camelCase here). Binary files live in
 * S3-compatible object storage; only the URL / storage key is stored.
 */
export type AssetFormat = "glb" | "gltf";
export type OptimizationStatus = "pending" | "optimizing" | "optimized" | "failed";
export type PublishedStatus = "draft" | "license_review" | "approved" | "published" | "archived";

/**
 * Main-body materials of a model and how to recolour them (see viewer/scene/recolor.ts).
 * paint: texture light and shade re-tinted; hue: only coloured areas change hue.
 */
export interface RecolorSpec {
  /** Material names (as in the GLB) that make up the body colour. */
  materials: string[];
  /** Textured materials: "paint" re-tints the whole texture, "hue" shifts only coloured areas. */
  mode?: "paint" | "hue";
  /** 0–1, how strongly the new colour replaces the texture colour (default 1). */
  strength?: number;
  /** Paint mode: leave near-black areas (keys, screens) and/or saturated areas (printed images) unchanged. */
  keep?: { dark?: boolean; color?: boolean };
}

export interface ProductAsset {
  id: string;
  productId: string;
  assetName: string;
  assetUrl: string;
  fileFormat: AssetFormat;
  /** Bytes. */
  fileSize: number;
  thumbnailUrl?: string;
  creator: string;
  sourceUrl: string;
  licenseType: string;
  commercialUseAllowed: boolean;
  attributionRequired: boolean;
  /** Text to show when attribution is required. */
  attributionText?: string;
  licenseReviewedBy?: string;
  licenseReviewedAt?: string;
  optimizationStatus: OptimizationStatus;
  version: number;
  publishedStatus: PublishedStatus;
  /** Uniform scale applied after auto-fitting, to keep products at consistent scale. */
  scale?: number;
  /** Euler rotation (radians) applied before fitting, to present the model's best side. */
  rotation?: [number, number, number];
  /** Reviewer's note, e.g. what still has to be confirmed before publishing. */
  licenseNote?: string;
  /** Which materials form the product's main body, for the colour preview. */
  recolor?: RecolorSpec;
  createdAt: string;
  updatedAt: string;
}

/**
 * commercial: only licence-cleared assets are shown (the default; required for the live store).
 * demo: internal / non-commercial demonstrations may also show assets whose licence does not
 * allow commercial use or is still under review. Each such asset carries a visible badge.
 */
export type LicenseMode = "commercial" | "demo";

/** Cleared for the commercial store: published, licence reviewed, commercial use allowed. */
export function isCommerciallyCleared(a: ProductAsset): boolean {
  return (
    a.publishedStatus === "published" &&
    a.commercialUseAllowed &&
    !!a.licenseReviewedAt &&
    (a.fileFormat === "glb" || a.fileFormat === "gltf")
  );
}

/**
 * An asset may be shown to customers only when it is commercially cleared.
 * In demo mode, uncleared (but not archived) assets are shown too, with a badge.
 */
export function isCustomerVisible(a: ProductAsset, mode: LicenseMode = "commercial"): boolean {
  if (isCommerciallyCleared(a)) return true;
  return mode === "demo" && a.publishedStatus !== "archived" && (a.fileFormat === "glb" || a.fileFormat === "gltf");
}
