import { isCommerciallyCleared, isCustomerVisible, type LicenseMode, type ProductAsset, type RecolorSpec } from "@/types/assets";
import { assetPath } from "@/lib/assetPath";

/**
 * Asset registry — the client-side read model of the `product_assets` table.
 * Components never hard-code model URLs: they ask this registry for the
 * asset of a product that the current licence mode allows. When the API
 * phase lands, these seed records move into PostgreSQL (prisma/seed.ts) and
 * the GLB files into S3-compatible storage; until then the files are served
 * from /public/models/owner.
 *
 * Source files: incoming-models/<category>/ (supplied by the store owner,
 * downloaded from Sketchfab). Optimised with gltf-transform
 * (meshopt geometry, WebP textures ≤1024 px). Creator, licence and source
 * URL were read from the metadata Sketchfab embeds in every GLB
 * (asset.extras); the owner should confirm each source page before launch.
 *
 * Licence handling:
 *  - CC BY 4.0 / CC BY-SA 4.0 → commercial use allowed, attribution shown in the viewer.
 *  - CC BY-NC / CC BY-NC-SA   → NOT for commercial use. Kept in "license_review"; shown only in demo mode.
 *  - Sketchfab Standard        → commercial use allowed, but the file itself may not be redistributed;
 *                                serving the raw GLB to browsers must be confirmed first → "license_review".
 *  - Unknown source            → "draft" until the owner records where the file came from.
 */
const REVIEWED_AT = "2026-12-10";
const REVIEWER = "ATELIER build (licence read from GLB metadata)";

/**
 * The owner runs this site as a demo (decision of 2026-12-10), so every supplied model is shown by default;
 * models not yet cleared for commercial use carry a "Demo only" badge. Set
 * NEXT_PUBLIC_ASSET_LICENSE_MODE=commercial before any public commercial launch.
 */
export const LICENSE_MODE: LicenseMode = process.env.NEXT_PUBLIC_ASSET_LICENSE_MODE === "commercial" ? "commercial" : "demo";

type Licence = "CC-BY-4.0" | "CC-BY-SA-4.0" | "CC-BY-NC-4.0" | "CC-BY-NC-SA-4.0" | "Sketchfab-Standard" | "Unknown";

const LICENCE: Record<Licence, { label: string; commercial: boolean; attribution: boolean; status: ProductAsset["publishedStatus"]; note?: string }> = {
  "CC-BY-4.0": { label: "CC BY 4.0", commercial: true, attribution: true, status: "published" },
  "CC-BY-SA-4.0": { label: "CC BY-SA 4.0", commercial: true, attribution: true, status: "published", note: "Share-alike: modified versions of this model must stay CC BY-SA." },
  "CC-BY-NC-4.0": { label: "CC BY-NC 4.0", commercial: false, attribution: true, status: "license_review", note: "Non-commercial only. Replace or buy a commercial licence before the store goes live." },
  "CC-BY-NC-SA-4.0": { label: "CC BY-NC-SA 4.0", commercial: false, attribution: true, status: "license_review", note: "Non-commercial only. Replace or buy a commercial licence before the store goes live." },
  "Sketchfab-Standard": { label: "Sketchfab Standard", commercial: true, attribution: false, status: "license_review", note: "Commercial use allowed, but the file may not be redistributed. Confirm that serving the GLB in a web viewer is permitted (or obtain written permission) before publishing." },
  Unknown: { label: "Unknown", commercial: false, attribution: false, status: "draft", note: "Source and licence not recorded. Add the source URL and licence in incoming-models/<category>/<file>.txt." },
};

function owner(a: {
  productId: string;
  slug: string;
  category: string;
  title: string;
  creator: string;
  source?: string;
  licence: Licence;
  fileSize: number;
  rotation?: [number, number, number];
  scale?: number;
  /** Materials that make up the "body" colour, for the colour preview. */
  recolor?: RecolorSpec;
}): ProductAsset {
  const l = LICENCE[a.licence];
  return {
    id: `asset-${a.slug}`,
    productId: a.productId,
    assetName: a.title,
    assetUrl: assetPath(`/models/owner/${a.category}/${a.slug}.glb`),
    fileFormat: "glb",
    fileSize: a.fileSize,
    thumbnailUrl: assetPath(`/models/owner/thumbs/${a.slug}.webp`),
    creator: a.creator,
    sourceUrl: a.source ? `https://sketchfab.com/3d-models/${a.source}` : "",
    licenseType: l.label,
    commercialUseAllowed: l.commercial,
    attributionRequired: l.attribution,
    attributionText: l.attribution ? `“${a.title}” by ${a.creator} (Sketchfab) · ${l.label}` : undefined,
    licenseReviewedBy: a.licence === "Unknown" ? undefined : REVIEWER,
    licenseReviewedAt: a.licence === "Unknown" ? undefined : REVIEWED_AT,
    licenseNote: l.note,
    optimizationStatus: "optimized",
    version: 1,
    publishedStatus: l.status,
    rotation: a.rotation,
    scale: a.scale,
    recolor: a.recolor,
    createdAt: REVIEWED_AT,
    updatedAt: REVIEWED_AT,
  };
}

const ASSETS: ProductAsset[] = [
  // Automotive
  owner({ productId: "au-mercedes-amg-g63", slug: "mercedes-amg-g63", category: "automotive", title: "Mersedes-Benz G63 AMG", creator: "Black Snow", source: "mersedes-benz-g63-amg-e5e2a1d2238048a1a494b3df983c16bb", licence: "CC-BY-4.0", fileSize: 4391044, scale: 1.3, recolor: { materials: ["bodypaint"] } }),
  owner({ productId: "au-mercedes-amg-s65", slug: "mercedes-amg-s65-w222", category: "automotive", title: "Mersedes-Benz s65 w222", creator: "Black Snow", source: "mersedes-benz-s65-w222-f42d9d13b0404b5b9a2302a4c590a94d", licence: "CC-BY-4.0", fileSize: 3387144, scale: 1.3, recolor: { materials: ["sw222_paint"] } }),
  owner({ productId: "au-toyota-prius-phv-gr", slug: "toyota-prius-gr", category: "automotive", title: "Toyota Prius GR", creator: "Nieve5677", source: "toyota-prius-gr-c3ffe376d4dd443fbc09b4e6f90dbb5b", licence: "CC-BY-4.0", fileSize: 5031732, scale: 1.3, recolor: { materials: ["Carpaint_MASTER_0", "Carpaint_MASTER"] } }),
  owner({ productId: "au-toyota-land-cruiser-300", slug: "toyota-land-cruiser-300-vxr", category: "automotive", title: "2022 Toyota Land Cruiser 300 VX.R", creator: "Ddiaz Design", source: "2022-toyota-land-cruiser-300-vxr-3dfcd7904cdb4e52afa3ce59fa59e1a5", licence: "CC-BY-NC-SA-4.0", fileSize: 3071848, scale: 1.3, recolor: { materials: ["TMI_1350010001_044"] } }),
  owner({ productId: "au-toyota-camry-hybrid", slug: "toyota-camry-hybrid-2025", category: "automotive", title: "2025 Toyota Camry (XV80) Hybrid", creator: "Ddiaz Design", source: "2025-toyota-camry-xv80-hybrid-53f8cbf2483940fba956f4e740a3a4ae", licence: "CC-BY-NC-SA-4.0", fileSize: 10026392, scale: 1.3, recolor: { materials: ["CarPaint"] } }),
  owner({ productId: "au-toyota-harrier-hybrid", slug: "toyota-harrier-hybrid-2022", category: "automotive", title: "2022 Toyota Harrier Hybrid", creator: "Ddiaz Design", source: "2022-toyota-harrier-hybrid-37549eaeb07249eba24784020da5b117", licence: "CC-BY-NC-SA-4.0", fileSize: 3620064, scale: 1.3, recolor: { materials: ["CarP"] } }),
  owner({ productId: "au-toyota-crown-athlete", slug: "toyota-crown-athlete-2013", category: "automotive", title: "2013 Toyota Crown Athlete S Hybrid", creator: "OUTPISTON", source: "2013-toyota-crown-athlete-s-hybrid-8b3a2187529547a091da6da1a612beaa", licence: "CC-BY-NC-SA-4.0", fileSize: 4702884, scale: 1.3, recolor: { materials: ["carpaint"] } }),
  // Fashion
  owner({ productId: "fa-leather-biker-jacket", slug: "tailored-jacket", category: "fashion", title: "JACKET", creator: "ypushkar30", source: "jacket-c3d2b183d3534979ad43493b4634c034", licence: "CC-BY-4.0", fileSize: 336776, recolor: { materials: ["JACKET"] } }),
  owner({ productId: "fa-denim-jacket", slug: "denim-jacket", category: "fashion", title: "Jeans Jacket #AgisoftClothesChallenge", creator: "Sircher", source: "jeans-jacket-agisoftclotheschallenge-4348be24475c45dd9a5bdf6e62ba7ebc", licence: "CC-BY-4.0", fileSize: 1056136, recolor: { materials: ["material0"] } }),
  owner({ productId: "fa-tie-sleeve-blouse", slug: "jil-sander-shirt", category: "fashion", title: "Shirt", creator: "megd", source: "shirt-ccd7decc3cc1451285803fe56dde3386", licence: "CC-BY-4.0", fileSize: 228620, recolor: { materials: ["shirt_div2_defaultMat1"] } }),
  owner({ productId: "fa-floral-maxi-dress", slug: "medieval-cloth", category: "fashion", title: "Medieval Cloth 001", creator: "MarbleBallStudio", source: "medieval-cloth-001-1bd1b31cb1cc49a28f01c4aa699ffd1a", licence: "CC-BY-4.0", fileSize: 835272, recolor: { materials: ["Cloth"] } }),
  owner({ productId: "fa-western-hat", slug: "felt-hat", category: "fashion", title: "Hat 01 .::RAWscan::.", creator: "Andrea Spognetta (Spogna)", source: "hat-01-rawscan-bbed960e1cfd4ede8d0cf4755532865b", licence: "CC-BY-4.0", fileSize: 2052796, recolor: { materials: ["material_0"] } }),
  // Food & grocery
  owner({ productId: "fg-classic-burger", slug: "classic-burger", category: "food-grocery", title: "Back Yard Burgers - Classic Burger", creator: "Ehsan Abbasi", source: "back-yard-burgers-classic-burger-6e13942ff76d4129b06e097cdd060adb", licence: "CC-BY-SA-4.0", fileSize: 1746828 }),
  owner({ productId: "fg-cheese-pizza", slug: "cheese-pizza", category: "food-grocery", title: "Pizza", creator: "Gurkha", source: "pizza-53ea3b41f92c475295367c1096538573", licence: "CC-BY-4.0", fileSize: 444676, rotation: [0.6, 0, 0] }),
  owner({ productId: "fg-bistecca-fiorentina", slug: "bistecca-fiorentina", category: "food-grocery", title: "Florence Steak - Fiorentina bistecca", creator: "Shahriar Shahrabi", source: "florence-steak-fiorentina-bistecca-969285ae788c41cd914387cecf088708", licence: "CC-BY-4.0", fileSize: 1194704, rotation: [0.45, 0, 0] }),
  owner({ productId: "fg-country-loaf", slug: "homemade-bread", category: "food-grocery", title: "Homemade Bread .::RAWscan::.", creator: "Andrea Spognetta (Spogna)", source: "homemade-bread-rawscan-f95a2e18d8454902a779360306d680c5", licence: "CC-BY-4.0", fileSize: 1358276 }),
  owner({ productId: "fg-smoked-chicken", slug: "smoked-chicken", category: "food-grocery", title: "chicken duck", creator: "georgiyhazankin", source: "chicken-duck-56dbb0b978fc4b5182e4176801667d49", licence: "CC-BY-4.0", fileSize: 787744, rotation: [0.25, 0, 0] }),
  owner({ productId: "fg-steak-potatoes", slug: "steak-potatoes", category: "food-grocery", title: "Steak & Potatoes (Scaniverse)", creator: "JFN", source: "steak-potatoes-scaniverse-d945e7ec5ef84ad4a265f70a57ae6b81", licence: "CC-BY-4.0", fileSize: 439196, rotation: [0.55, 0, 0] }),
  // Footwear
  owner({ productId: "fw-air-max-95-dark-army", slug: "nike-air-max-95-dark-army", category: "footwear", title: "Nike Air Max 95 Dark Army/Orange Blaze", creator: "Andre Bond Sr.", source: "nike-air-max-95-dark-armyorange-blaze-c425a652fc59427ba1fcef48ea174c92", licence: "CC-BY-4.0", fileSize: 2400876, recolor: { materials: ["NikeAirMax_95"], mode: "hue" } }),
  owner({ productId: "fw-ysl-opyum-110", slug: "ysl-heels", category: "footwear", title: "YSL High Heels", creator: "hiirusama", source: "ysl-high-heels-9f7c5266f7da43d6bbd5a881d49f57aa", licence: "CC-BY-4.0", fileSize: 999608, recolor: { materials: ["base"] } }),
  owner({ productId: "fw-vans-old-skool", slug: "vans-blue", category: "footwear", title: "Unused Blue Vans Shoe", creator: "Lassi Kaukonen", source: "unused-blue-vans-shoe-96baa4684df7415ba8ba87d39bd1c2ee", licence: "CC-BY-4.0", fileSize: 748084, recolor: { materials: ["Blue_Vans_Shoe"], mode: "hue" } }),
  owner({ productId: "fw-cap-toe-derby", slug: "dress-shoe", category: "footwear", title: "Dress Shoe Left", creator: "Reality_3D", source: "dress-shoe-left-32ba2d850eaa4ba0b73e5152825b8468", licence: "CC-BY-4.0", fileSize: 496484, recolor: { materials: ["material_0"] } }),
  owner({ productId: "fw-air-jordan-1-low-dior", slug: "air-jordan-1-low-dior", category: "footwear", title: "Air Jordan 1 Low Dior", creator: "VTX", source: "air-jordan-1-low-dior-cc4e34d5480b4eea80da16cfc2b95acf", licence: "CC-BY-NC-SA-4.0", fileSize: 1297848, recolor: { materials: ["Material.004"], strength: 0.85, keep: { dark: true } } }),
  // Jewelry
  owner({ productId: "jw-steel-dress-watch", slug: "atlantic-watch", category: "jewelry", title: "Watch Atlantic", creator: "Siouxie", source: "watch-atlantic-cae4c557c949470697a86975ef9fdbc6", licence: "CC-BY-4.0", fileSize: 1106908, rotation: [1.35, 0, 0], recolor: { materials: ["metal", "koperta", "koperta.002", "stainless_nm"] } }),
  owner({ productId: "jw-pave-diamond-band", slug: "doji-diamond-ring", category: "jewelry", title: "Doji Diamond Ring", creator: "M. Visual", source: "doji-diamond-ring-297133c25c4b4d62b3237b05f800e323", licence: "CC-BY-4.0", fileSize: 1000096, rotation: [1.1, 0, 0], recolor: { materials: ["White_Gold"] } }),
  owner({ productId: "jw-filigree-gold-ring", slug: "crystal-ring", category: "jewelry", title: "543 - Ring", creator: "Lizardsking", source: "543-ring-4c55eacf1f264799b5a61126678f8360", licence: "CC-BY-4.0", fileSize: 2649892, recolor: { materials: ["Scene_-_Root"] } }),
  owner({ productId: "jw-voronoi-bracelet", slug: "voronoi-bracelet", category: "jewelry", title: "Voronoi Style Bracelet", creator: "sc8di", source: "voronoi-style-bracelet-a3659aba760a44e1b66f6a43d5aba426", licence: "CC-BY-4.0", fileSize: 2373672, rotation: [0.95, 0, 0], recolor: { materials: ["Scene_-_Root"] } }),
  owner({ productId: "jw-sapphire-drop-earrings", slug: "sapphire-earrings", category: "jewelry", title: "Sapphire earring", creator: "Unknown (owner file)", licence: "Unknown", fileSize: 1478300, recolor: { materials: ["white_gold"] } }),
  owner({ productId: "jw-solitaire-studs", slug: "solitaire-earrings", category: "jewelry", title: "Classic Solitaire earrings", creator: "Unknown (owner file)", licence: "Unknown", fileSize: 703892, recolor: { materials: ["white_gold"] } }),
  // Lifestyle
  owner({ productId: "ls-apple-vision-pro", slug: "apple-vision-pro", category: "lifestyle", title: "Apple Vision Pro", creator: "DextonOfficial", source: "apple-vision-pro-3341d1f3f75e41b59fcedd1f46f03d56", licence: "CC-BY-4.0", fileSize: 2418872, recolor: { materials: ["LrbPxjZrLaPVhbL"] } }),
  owner({ productId: "ls-canon-eos-5d-mark-iv", slug: "canon-eos-5d-mark-iv", category: "lifestyle", title: "Canon EOS 5D Mark IV", creator: "RAW", source: "canon-eos-5d-mark-iv-33001ed6f05042d89ac8690ffaaed0a4", licence: "CC-BY-4.0", fileSize: 368608 }),
  owner({ productId: "ls-playstation-5", slug: "playstation-5", category: "lifestyle", title: "PlayStation 5 Set", creator: "Taohid Animation", source: "playstation-5-set-8e602d71ddc94bf09731db9151fc7cd3", licence: "CC-BY-4.0", fileSize: 1193560, recolor: { materials: ["Plastic_-_Textured_-_Regular"] } }),
  owner({ productId: "ls-iphone-18-pro-max", slug: "iphone-18-pro-max", category: "lifestyle", title: "Apple iPhone 18 Pro Max Burgundy 2026", creator: "extraakash", source: "apple-iphone-18-pro-max-burgundy-2026-604acc18b5d5455d820a16359b45b003", licence: "Sketchfab-Standard", fileSize: 803564, recolor: { materials: ["COLOUR_Cherry_Side_Panel", "COLOUR_Cherry_Backpanel", "COLOUR_Cherry_Antenna"] } }),
  owner({ productId: "ls-iphone-duo", slug: "iphone-duo", category: "lifestyle", title: "Apple iPhone Duo Fold Star White 2026 (Animated)", creator: "extraakash", source: "apple-iphone-duo-fold-star-white-2026-animated-240492141edd4594ae13082a7fcbbb29", licence: "Sketchfab-Standard", fileSize: 922156, recolor: { materials: ["C_SW_Backpanel_Inner", "C_StarWhite_Side", "C_StarWhite_Backpanel", "C_SW_Side_Matte", "C_SW_ButtonCap", "C_SW_Antenna"] } }),
  owner({ productId: "ls-macbook-pro-2021", slug: "macbook-pro-2021", category: "lifestyle", title: "MacBook Pro 2021", creator: "KangaroOz 3D", source: "macbook-pro-2021-37763335f74b497e91906986b170b5d1", licence: "CC-BY-NC-4.0", fileSize: 93744, recolor: { materials: ["MacBookPro"], keep: { dark: true, color: true } } }),
];

/** True in the public website build (GitHub Pages, `pnpm build:pages`). */
export const PUBLIC_SITE = process.env.NEXT_PUBLIC_SITE === "pages";

/** Products whose 3D file may not be shared (Sketchfab Standard): left out of the public website, shown everywhere else. */
export const NOT_SHAREABLE = new Set(ASSETS.filter((a) => a.licenseType === LICENCE["Sketchfab-Standard"].label).map((a) => a.productId));

/** Highest-version asset of a product that the current licence mode allows, if any. */
export function getPublishedAsset(productId: string, mode: LicenseMode = LICENSE_MODE): ProductAsset | undefined {
  return ASSETS.filter((a) => a.productId === productId && isCustomerVisible(a, mode)).sort((a, b) => b.version - a.version)[0];
}

/** True when the asset is shown only because demo mode is on. */
export function isDemoOnly(a: ProductAsset): boolean {
  return !isCommerciallyCleared(a);
}

export function listAssets(): ProductAsset[] {
  return [...ASSETS];
}
