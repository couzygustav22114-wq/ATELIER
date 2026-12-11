export type Locale = "en" | "mn";

/** Text that can be shown in more than one language. `en` is the fallback. */
export interface LocalizedText {
  en: string;
  mn?: string;
}

export type CategorySlug =
  | "jewelry"
  | "automotive"
  | "food-grocery"
  | "fashion"
  | "footwear"
  | "lifestyle";

/** Every procedural placeholder model the viewer knows how to build. */
export type ProceduralKind =
  | "ring" | "necklace" | "bracelet" | "earrings" | "watch"
  | "car-sport" | "car-ev" | "car-suv" | "wheel" | "charger"
  | "apple" | "orange" | "water-pack" | "honey-jar" | "coffee-bag"
  | "tshirt" | "coat" | "dress" | "tote" | "hat"
  | "sneaker" | "runner" | "boot" | "oxford" | "court"
  | "headphones" | "speaker" | "lamp" | "mug" | "smartwatch" | "phone" | "laptop";

/**
 * The procedural demo model used for a product when no reviewed, published
 * GLB asset exists for it. Real models are never referenced here: they come
 * from the asset registry (see types/assets.ts), which mirrors the
 * `product_assets` database table.
 */
export interface ModelRef {
  kind: ProceduralKind;
}

export interface ModePalette {
  bg1: string;
  bg2: string;
  bg3: string;
  surface: string;
  text: string;
  muted: string;
  stage: string;
}

export interface CategoryTheme {
  accent: string;
  accentText: string;
  secondary: string;
  light: ModePalette;
  night: ModePalette;
}

export interface Category {
  slug: CategorySlug;
  name: LocalizedText;
  tagline: LocalizedText;
  description: LocalizedText;
  theme: CategoryTheme;
  /** Product whose model represents the category on cards. */
  previewProductId: string;
}

export interface ProductVariant {
  id: string;
  name: LocalizedText;
  /** Main material colour for the model. */
  color: string;
  priceDelta?: number;
}

/** Currencies that official prices are quoted in before conversion to MNT. */
export type Currency = "MNT" | "USD" | "EUR" | "JPY" | "AED";

/**
 * Where a product's price comes from.
 * - official: the brand's own site or official distributor, current price.
 * - official_launch: the brand's announced launch/retail price (model since discontinued or limited release).
 * - authorized_retailer: an authorised stockist's listed price (brand site not reachable).
 * - indicative: no official retail price exists for this item; ATELIER sample price.
 */
export type PriceBasis = "official" | "official_launch" | "authorized_retailer" | "indicative";

export interface PriceSource {
  basis: PriceBasis;
  /** Price as published, before conversion. */
  amount?: number;
  currency?: Currency;
  /** What the quoted price covers, e.g. "MSRP, 2027 G 63 SUV, US". */
  note: LocalizedText;
  sourceName?: string;
  sourceUrl?: string;
  /** ISO date the source was checked. */
  checkedAt: string;
}

export type StockStatus = "in_stock" | "low_stock" | "out_of_stock";

export interface ProductSpec {
  label: LocalizedText;
  value: LocalizedText;
}

export interface ProductColor {
  id: string;
  name: LocalizedText;
  /** Swatch and tint colour (sRGB hex). */
  hex: string;
}

export interface Product {
  id: string;
  sku: string;
  slug: string;
  category: CategorySlug;
  name: LocalizedText;
  description: LocalizedText;
  brand?: string;
  /** Base price in Mongolian tögrög (MNT), converted from `priceSource` when it is quoted in another currency. */
  price: number;
  priceSource: PriceSource;
  /** The model is no longer sold new; the price shown is its launch price. */
  discontinued?: boolean;
  specs: ProductSpec[];
  features: LocalizedText[];
  variants: ProductVariant[];
  /**
   * Body colours the 3D model can be previewed in. The first one is the
   * model's own colour. A preview only: availability is confirmed in store.
   */
  colors?: ProductColor[];
  stock: StockStatus;
  stockQty: number;
  model: ModelRef;
  /** Optional product photo; thumbnails are rendered from the 3D model when absent. */
  image?: string;
  isNew?: boolean;
  featured?: boolean;
}
