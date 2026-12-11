import type { LocalizedText, ProductColor } from "@/types/catalog";

/*
 * Body colours the 3D preview can switch between. The first entry of each
 * list is the colour the model was made in; the other two are previews of
 * the same model in another finish. They are not a stock list: the kiosk
 * says so next to the swatches. Food has no colour options, and neither has
 * the Canon EOS 5D, whose model is one dark texture with no separate body.
 */
const L = (en: string, mn: string): LocalizedText => ({ en, mn });
const c = (id: string, en: string, mn: string, hex: string): ProductColor => ({ id, name: L(en, mn), hex });

const BLACK = c("black", "Black", "Хар", "#141517");
const WHITE = c("white", "White", "Цагаан", "#ECECEA");
const SILVER = c("silver", "Silver", "Мөнгөлөг", "#B4B8BB");
const YELLOW_GOLD = c("yellow-gold", "Yellow gold", "Шар алт", "#E2B65A");
const WHITE_GOLD = c("white-gold", "White gold", "Цагаан алт", "#DCDCD8");
const ROSE_GOLD = c("rose-gold", "Rose gold", "Ягаан алт", "#D99A82");

export const PRODUCT_COLORS: Record<string, ProductColor[]> = {
  // Automotive
  "au-mercedes-amg-g63": [c("red", "Signal red", "Улаан", "#E5231B"), BLACK, c("white", "Polar white", "Цагаан", "#EDEEEB")],
  "au-mercedes-amg-s65": [c("white", "Diamond white", "Сувдан цагаан", "#EEF0FA"), BLACK, c("blue", "Anthracite blue", "Хар хөх", "#22324A")],
  "au-toyota-land-cruiser-300": [c("white", "Pearl white", "Сувдан цагаан", "#F1EFE7"), BLACK, c("bronze", "Bronze", "Хүрэл", "#6E5A44")],
  "au-toyota-camry-hybrid": [c("silver", "Celestial silver", "Мөнгөлөг", "#959DA1"), c("red", "Red", "Улаан", "#8E1B1F"), BLACK],
  "au-toyota-harrier-hybrid": [c("white", "Platinum white", "Цагаан", "#E3E3E3"), BLACK, c("blue", "Dark blue", "Хар хөх", "#24324A")],
  "au-toyota-crown-athlete": [c("white", "White pearl", "Сувдан цагаан", "#F9F9F6"), BLACK, c("red", "Red", "Улаан", "#9B1C20")],
  "au-toyota-prius-phv-gr": [c("blue", "Blue", "Цэнхэр", "#38708C"), WHITE, BLACK],

  // Fashion
  "fa-leather-biker-jacket": [c("black", "Black", "Хар", "#1A1A1A"), c("brown", "Brown", "Бор", "#6B4430"), c("burgundy", "Burgundy", "Бургунди", "#5E1F2A")],
  "fa-denim-jacket": [c("mid-blue", "Washed blue", "Угаасан цэнхэр", "#5A7393"), c("black", "Black denim", "Хар", "#2A2D33"), c("light-blue", "Light blue", "Цайвар цэнхэр", "#A9BCD3")],
  "fa-tie-sleeve-blouse": [c("sky", "Sky blue", "Тэнгэрийн цэнхэр", "#A9C1E8"), c("white", "White", "Цагаан", "#F1EEE8"), c("pink", "Pink", "Ягаан", "#E7B7C0")],
  "fa-floral-maxi-dress": [c("red", "Red", "Улаан", "#B63A2B"), c("navy", "Navy", "Хар хөх", "#23324F"), c("green", "Green", "Ногоон", "#2F5A3C")],
  "fa-western-hat": [c("brown", "Brown", "Бор", "#6B4E3D"), c("black", "Black", "Хар", "#1E1E1E"), c("sand", "Sand", "Шаргал", "#C9B38E")],

  // Footwear
  "fw-air-max-95-dark-army": [c("army", "Dark army", "Хар ногоон", "#3B3A2B"), c("blue", "Blue", "Цэнхэр", "#2F5FBF"), c("red", "Red", "Улаан", "#C0262D")],
  "fw-ysl-opyum-110": [c("black", "Black", "Хар", "#111111"), c("red", "Red", "Улаан", "#9E1B22"), c("nude", "Nude", "Цайвар шаргал", "#D9B79A")],
  "fw-vans-old-skool": [c("blue", "Navy", "Хөх", "#2C4E8A"), c("pink", "Pink", "Ягаан", "#D9547A"), c("green", "Green", "Ногоон", "#3BAA7C")],
  "fw-cap-toe-derby": [c("brown", "Brown", "Бор", "#6B5444"), c("black", "Black", "Хар", "#161616"), c("burgundy", "Burgundy", "Бургунди", "#5A1E22")],
  "fw-air-jordan-1-low-dior": [c("grey", "Wolf grey", "Саарал", "#C5CBCF"), c("black", "Black", "Хар", "#1C1D1F"), c("blue", "Blue", "Цэнхэр", "#3B5C8F")],

  // Jewellery
  "jw-steel-dress-watch": [c("steel", "Steel", "Ган", "#D6D7D8"), YELLOW_GOLD, ROSE_GOLD],
  "jw-pave-diamond-band": [WHITE_GOLD, YELLOW_GOLD, ROSE_GOLD],
  "jw-filigree-gold-ring": [YELLOW_GOLD, WHITE_GOLD, ROSE_GOLD],
  "jw-voronoi-bracelet": [c("silver", "Silver", "Мөнгө", "#E4E4E2"), YELLOW_GOLD, ROSE_GOLD],
  "jw-sapphire-drop-earrings": [WHITE_GOLD, YELLOW_GOLD, ROSE_GOLD],
  "jw-solitaire-studs": [WHITE_GOLD, YELLOW_GOLD, ROSE_GOLD],

  // Lifestyle
  "ls-iphone-18-pro-max": [c("burgundy", "Burgundy", "Бургунди", "#5E2A33"), SILVER, c("blue", "Deep blue", "Хар хөх", "#26344D")],
  "ls-iphone-duo": [c("star-white", "Star white", "Цагаан", "#ECEBE6"), BLACK, c("sage", "Sage", "Ногоовтор", "#9FAF9A")],
  "ls-apple-vision-pro": [c("silver", "Silver", "Мөнгөлөг", "#D5D9D8"), c("space-black", "Space black", "Хар", "#2A2B2D"), c("gold", "Gold", "Алтлаг", "#C9A86B")],
  "ls-playstation-5": [c("white", "White", "Цагаан", "#E0E2E6"), c("midnight", "Midnight black", "Хар", "#1B1C20"), c("cobalt", "Cobalt blue", "Кобальт цэнхэр", "#2B4AA0")],
  "ls-macbook-pro-2021": [c("silver", "Silver", "Мөнгөлөг", "#C9CBCE"), c("space-black", "Space black", "Хар", "#2E2F31"), c("gold", "Gold", "Алтлаг", "#CDB28A")],
};

export function getProductColors(productId: string): ProductColor[] | undefined {
  return PRODUCT_COLORS[productId];
}
