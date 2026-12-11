import type { Category, CategorySlug } from "@/types/catalog";

/**
 * The six ATELIER categories. Each has its own palette for Light and Night
 * mode, layered on top of the global brand colours (Ink, Signal, Moss, White,
 * Mist). Admin-editable in a later phase; this file is the seed source.
 */
export const CATEGORIES: Category[] = [
  {
    slug: "jewelry",
    name: { en: "Jewelry", mn: "Үнэт эдлэл" },
    tagline: { en: "Light, held in gold.", mn: "Алтанд шингэсэн гэрэл." },
    description: {
      en: "Watches, rings, earrings and bracelets, presented under soft gallery light so every facet can be inspected up close.",
      mn: "Бугуйн цаг, бөгж, ээмэг, бугуйвч. Өнцөг бүрийг ойроос харах боломжтой.",
    },
    theme: {
      accent: "#C9A45C",
      accentText: "#1B1406",
      secondary: "#0F3B26",
      light: { bg1: "#FBF6EC", bg2: "#F1E6CF", bg3: "#E7F0E5", surface: "rgba(255,252,245,0.82)", text: "#1C2A1F", muted: "#7B7363", stage: "#F4ECDC" },
      night: { bg1: "#07170F", bg2: "#14261A", bg3: "#2A2310", surface: "rgba(16,30,21,0.78)", text: "#F6EFDF", muted: "#B5A98E", stage: "#0E1F15" },
    },
    previewProductId: "jw-steel-dress-watch",
  },
  {
    slug: "automotive",
    name: { en: "Automotive", mn: "Автомашин" },
    tagline: { en: "Engineered to be explored.", mn: "Нарийн инженерчлэл." },
    description: {
      en: "Toyota and Mercedes-AMG, from the Land Cruiser 300 to the G 63. Walk around every line in full 3D.",
      mn: "Toyota, Mercedes-AMG: Land Cruiser 300-аас G 63 хүртэл. Бүх талаас нь 3D-ээр үзээрэй.",
    },
    theme: {
      accent: "#B8FF1F",
      accentText: "#0B0F0C",
      secondary: "#9CA3A8",
      light: { bg1: "#EEF0F1", bg2: "#D9DDDF", bg3: "#E9F5CF", surface: "rgba(250,251,251,0.86)", text: "#14181B", muted: "#5E666C", stage: "#E3E6E8" },
      night: { bg1: "#0C0E10", bg2: "#1A1E22", bg3: "#1E2A0C", surface: "rgba(22,26,30,0.82)", text: "#EEF1F3", muted: "#8E979D", stage: "#121518" },
    },
    previewProductId: "au-mercedes-amg-g63",
  },
  {
    slug: "food-grocery",
    name: { en: "Food & Grocery", mn: "Хүнс" },
    tagline: { en: "Fresh, honest, local.", mn: "Шинэхэн, цэвэр, орон нутгийн." },
    description: {
      en: "Burgers, pizza, steaks and fresh bread, scanned from real dishes.",
      mn: "Бургер, пицца, стейк, шинэ талх. Бодит хоолноос 3D-скан хийсэн.",
    },
    theme: {
      accent: "#4E9A2E",
      accentText: "#FFFFFF",
      secondary: "#E8A33C",
      light: { bg1: "#FBF7EC", bg2: "#EEF3DC", bg3: "#F7E9CF", surface: "rgba(255,253,246,0.86)", text: "#1F2B16", muted: "#6E7560", stage: "#F3EEDC" },
      night: { bg1: "#0B1A0E", bg2: "#18301A", bg3: "#2C2612", surface: "rgba(20,38,22,0.8)", text: "#F5F1E3", muted: "#AFB89D", stage: "#122414" },
    },
    previewProductId: "fg-classic-burger",
  },
  {
    slug: "fashion",
    name: { en: "Fashion", mn: "Хувцас загвар" },
    tagline: { en: "Quiet confidence.", mn: "Даруу, итгэлтэй хэв маяг." },
    description: {
      en: "Leather and denim jackets, dresses, blouses and hats with an editorial point of view.",
      mn: "Арьсан болон жинсэн куртик, даашинз, цамц, малгай.",
    },
    theme: {
      accent: "#2B2B2B",
      accentText: "#FAF8F4",
      secondary: "#B9AE9F",
      light: { bg1: "#FAF8F4", bg2: "#EEEAE3", bg3: "#F4F1EA", surface: "rgba(255,255,255,0.9)", text: "#1A1A1A", muted: "#77716A", stage: "#F0ECE5" },
      night: { bg1: "#121212", bg2: "#1D1C1A", bg3: "#16201A", surface: "rgba(28,27,25,0.86)", text: "#F2EFE9", muted: "#A39C92", stage: "#181715" },
    },
    previewProductId: "fa-leather-biker-jacket",
  },
  {
    slug: "footwear",
    name: { en: "Footwear", mn: "Гутал" },
    tagline: { en: "Built for motion.", mn: "Хөдөлгөөнд зориулав." },
    description: {
      en: "Nike, Saint Laurent, Vans and Jordan × Dior. Turn them over and check every sole.",
      mn: "Nike, Saint Laurent, Vans, Jordan × Dior. Ул хүртэл нь эргүүлж үзээрэй.",
    },
    theme: {
      accent: "#FF5A1F",
      accentText: "#FFFFFF",
      secondary: "#A7F000",
      light: { bg1: "#F7F7F5", bg2: "#FFE6DA", bg3: "#EAF7C8", surface: "rgba(255,255,255,0.9)", text: "#111511", muted: "#5F655F", stage: "#EFEFEC" },
      night: { bg1: "#0A0D0B", bg2: "#2A1208", bg3: "#152408", surface: "rgba(20,22,20,0.84)", text: "#F7F7F5", muted: "#9AA19A", stage: "#111411" },
    },
    previewProductId: "fw-air-max-95-dark-army",
  },
  {
    slug: "lifestyle",
    name: { en: "Lifestyle", mn: "Өдөр тутмын хэрэгцээ" },
    tagline: { en: "Everyday, refined.", mn: "Өдөр тутмыг илүү гоё." },
    description: {
      en: "iPhone, Vision Pro, PlayStation 5 and Canon, designed to fit into daily life.",
      mn: "iPhone, Vision Pro, PlayStation 5, Canon зэрэг өдөр тутмын технологи.",
    },
    theme: {
      accent: "#3FC7D6",
      accentText: "#062226",
      secondary: "#A7F000",
      light: { bg1: "#F4F8F9", bg2: "#E2EFF1", bg3: "#EDF4E6", surface: "rgba(255,255,255,0.84)", text: "#0F2226", muted: "#62767A", stage: "#E8F1F2" },
      night: { bg1: "#061416", bg2: "#0D2427", bg3: "#0F2414", surface: "rgba(12,32,35,0.8)", text: "#EAF6F7", muted: "#8FAEB2", stage: "#0A1C1E" },
    },
    previewProductId: "ls-iphone-18-pro-max",
  },
];

export const CATEGORY_SLUGS = CATEGORIES.map((c) => c.slug);

export function getCategory(slug: string): Category | undefined {
  return CATEGORIES.find((c) => c.slug === slug);
}

export function isCategorySlug(slug: string): slug is CategorySlug {
  return CATEGORY_SLUGS.includes(slug as CategorySlug);
}
