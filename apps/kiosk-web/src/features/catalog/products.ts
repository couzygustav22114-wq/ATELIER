import type { CategorySlug, Currency, LocalizedText, PriceSource, Product, ProductSpec, ProductVariant } from "@/types/catalog";
import { PRODUCT_COLORS } from "./colors";
import { toMnt } from "./fx";
import { NOT_SHAREABLE, PUBLIC_SITE } from "./assets";

/*
 * Catalogue built around the owner's 3D models (incoming-models/).
 *
 * Prices: taken from the brand's official site / newsroom (or an authorised
 * retailer when the brand page could not be read), checked 2026-12-10, and
 * converted to MNT at the Mongolbank rate in fx.ts. Converted prices exclude
 * Mongolian import duty, taxes and shipping. Items with no official retail
 * price (unbranded clothing, food, generic jewellery) carry an "indicative"
 * ATELIER sample price and say so on screen.
 *
 * Specs: from the same official pages unless noted. Stock levels are demo
 * inventory for the kiosk, not live stock.
 */

const CHECKED = "2026-12-10";
const L = (en: string, mn?: string): LocalizedText => ({ en, mn });
const spec = (en: string, mn: string, value: string, valueMn?: string): ProductSpec => ({ label: L(en, mn), value: L(value, valueMn) });

function src(basis: PriceSource["basis"], amount: number, currency: Currency, note: LocalizedText, sourceName: string, sourceUrl: string): PriceSource {
  return { basis, amount, currency, note, sourceName, sourceUrl, checkedAt: CHECKED };
}
const INDICATIVE: PriceSource = {
  basis: "indicative",
  note: L("ATELIER sample price and details. This item has no official retail price.", "ATELIER-ийн жишиг үнэ, мэдээлэл. Энэ бүтээгдэхүүнд албан ёсны жижиглэн үнэ байхгүй."),
  checkedAt: CHECKED,
};

/** A variant priced from the official price list of the same source. */
function tier(id: string, en: string, mn: string, color: string, base: number, amount: number, currency: Currency): ProductVariant {
  return { id, name: L(en, mn), color, priceDelta: toMnt(amount, currency) - toMnt(base, currency) };
}
const v = (id: string, en: string, mn: string, color: string, priceDelta?: number): ProductVariant => ({ id, name: L(en, mn), color, priceDelta });

const BASE_PRODUCTS: Product[] = [
  // ───────────────────────── Automotive ─────────────────────────
  {
    id: "au-mercedes-amg-g63", sku: "AU-MB-G63", slug: "mercedes-amg-g-63", category: "automotive", brand: "Mercedes-AMG",
    name: L("Mercedes-AMG G 63", "Mercedes-AMG G 63"),
    description: L(
      "The G-Class in its AMG form: a hand-built twin-turbo V8 with hybrid assist inside the boxy body that has defined the G since 1979.",
      "G-Class-ын AMG хувилбар: 1979 оноос хойш өөрчлөгдөөгүй дөрвөлжин их биетэй, гараар угсарсан хос турботой V8, гибрид туслах системтэй.",
    ),
    price: toMnt(198_750, "USD"),
    priceSource: src("official", 198_750, "USD", L("Starting MSRP, 2027 Mercedes-AMG G 63 SUV (USA)", "Эхлэх үнэ (MSRP), 2027 оны G 63 SUV (АНУ)"), "mbusa.com", "https://www.mbusa.com/en/vehicles/model/g-class/suv/g63w4"),
    specs: [
      spec("Engine", "Хөдөлгүүр", "AMG 4.0L V8 biturbo, hybrid assist", "AMG 4.0л V8 хос турбо, гибрид туслах"),
      spec("Power", "Хүч", "577 hp @ 6,000 rpm", "577 м.х @ 6,000 эрг/мин"),
      spec("Torque", "Эргэх момент", "627 lb-ft (850 Nm)"),
      spec("0–60 mph", "0–96 км/ц", "4.2 s (est.)", "4.2 сек (тооцоолсон)"),
      spec("Drive", "Хөтлөгч", "AMG Performance 4MATIC"),
    ],
    features: [L("Hand-built AMG engine: one engineer, one engine", "AMG хөдөлгүүрийг нэг инженер гараар угсардаг"), L("Three locking differentials", "Гурван түгжигдэх дифференциал")],
    variants: [v("red", "Signal red (shown)", "Улаан (зурагт)", "#C8231E")],
    stock: "low_stock", stockQty: 1, model: { kind: "car-suv" }, featured: true,
  },
  {
    id: "au-toyota-land-cruiser-300", sku: "AU-TY-LC300", slug: "toyota-land-cruiser-300", category: "automotive", brand: "Toyota",
    name: L("Toyota Land Cruiser 300 VX.R", "Toyota Land Cruiser 300 VX.R"),
    description: L(
      "The flagship Land Cruiser on the TNGA-F frame, with a 3.5-litre twin-turbo V6. In Mongolia, Toyota also sells the Land Cruiser 300 Hybrid officially since July 2026.",
      "TNGA-F рам дээрх Land Cruiser-ын тэргүүлэх хувилбар, 3.5 литрийн хос турботой V6. Монголд 2026 оны 7-р сараас Land Cruiser 300 Hybrid албан ёсоор худалдаалагдаж байна.",
    ),
    price: toMnt(379_900, "AED"),
    priceSource: src("official", 379_900, "AED", L("Toyota UAE price, Land Cruiser 3.5L VXR. Toyota Mongolia does not publish prices online.", "Toyota UAE-ийн үнэ, 3.5л VXR. Toyota Mongolia үнээ онлайнаар зарладаггүй."), "toyota.ae", "https://www.toyota.ae/en/new-cars/land-cruiser/3.5-L"),
    specs: [
      spec("Engine", "Хөдөлгүүр", "3.5L twin-turbo V6", "3.5л хос турбо V6"),
      spec("Power", "Хүч", "409 hp", "409 м.х"),
      spec("Torque", "Эргэх момент", "650 Nm"),
      spec("Platform", "Платформ", "TNGA-F body-on-frame", "TNGA-F рамтай"),
      spec("Mongolia", "Монголд", "LC300 Hybrid: 437 hp, 790 Nm (toyota-mongolia.mn)", "LC300 Hybrid: 437 м.х, 790 Nm (toyota-mongolia.mn)"),
    ],
    features: [L("Multi-Terrain Select", "Multi-Terrain Select горимууд"), L("Seven seats", "7 суудалтай")],
    variants: [
      tier("vxr", "VX.R (shown)", "VX.R (зурагт)", "#FFFFFF", 379_900, 379_900, "AED"),
      tier("gxr", "GXR", "GXR", "#F2F2F0", 379_900, 335_900, "AED"),
      tier("gr", "GR-Sport", "GR-Sport", "#1C1C1C", 379_900, 399_900, "AED"),
    ],
    stock: "in_stock", stockQty: 3, model: { kind: "car-suv" }, featured: true,
  },
  {
    id: "au-toyota-camry-hybrid", sku: "AU-TY-CAMRY", slug: "toyota-camry-hybrid", category: "automotive", brand: "Toyota",
    name: L("Toyota Camry Hybrid (XV80)", "Toyota Camry Hybrid (XV80)"),
    description: L(
      "The ninth-generation Camry is hybrid-only: a 2.5-litre engine with Toyota's fifth-generation hybrid system, front- or all-wheel drive.",
      "Есдүгээр үеийн Camry зөвхөн гибрид: 2.5 литрийн хөдөлгүүр, Toyota-гийн 5-р үеийн гибрид систем, урд эсвэл бүх дугуйн хөтлөгчтэй.",
    ),
    price: toMnt(30_895, "USD"),
    priceSource: src("official", 30_895, "USD", L("Toyota MSRP, 2026 Camry LE incl. destination (USA)", "Toyota-гийн MSRP, 2026 Camry LE, тээврийн хөлс орсон (АНУ)"), "Edmunds (Toyota MSRP)", "https://www.edmunds.com/car-news/2026-toyota-camry-pricing-guide.html"),
    specs: [
      spec("Powertrain", "Хөдөлгүүр", "2.5L 4-cyl. hybrid", "2.5л 4 цилиндр гибрид"),
      spec("System power", "Нийт хүч", "225 hp FWD / 232 hp AWD", "225 м.х (урд) / 232 м.х (бүх дугуй)"),
      spec("Fuel economy", "Түлшний зарцуулалт", "51 mpg combined (LE, EPA) ≈ 4.6 L/100 km", "51 mpg (LE, EPA) ≈ 4.6 л/100 км"),
      spec("Body", "Их бие", "5-seat sedan", "5 суудалтай седан"),
    ],
    features: [L("Hybrid on every trim", "Бүх хувилбар гибрид"), L("All-wheel drive available", "Бүх дугуйн хөтлөгч сонгож болно")],
    variants: [
      tier("le", "LE", "LE", "#A9B0B5", 30_895, 30_895, "USD"),
      tier("se", "SE", "SE", "#A9B0B5", 30_895, 33_395, "USD"),
      tier("xle", "XLE", "XLE", "#A9B0B5", 30_895, 36_095, "USD"),
      tier("xse", "XSE", "XSE", "#A9B0B5", 30_895, 37_295, "USD"),
    ],
    stock: "in_stock", stockQty: 5, model: { kind: "car-ev" }, isNew: true,
  },
  {
    id: "au-toyota-harrier-hybrid", sku: "AU-TY-HARRIER", slug: "toyota-harrier-hybrid", category: "automotive", brand: "Toyota",
    name: L("Toyota Harrier Hybrid", "Toyota Harrier Hybrid"),
    description: L(
      "Toyota's coupé-styled urban SUV for Japan, with the 2.5-litre Dynamic Force engine and THS II hybrid system.",
      "Японы зах зээлд зориулсан купе хэлбэрийн хотын SUV. 2.5 литрийн Dynamic Force хөдөлгүүр, THS II гибрид системтэй.",
    ),
    price: toMnt(4_820_000, "JPY"),
    priceSource: src("official_launch", 4_820_000, "JPY", L("Toyota Japan launch MSRP, Hybrid Z \"Leather Package\" 2WD (June 2020)", "Toyota Japan-ы худалдаанд гарах үеийн үнэ, Hybrid Z \"Leather Package\" 2WD (2020.06)"), "global.toyota", "https://global.toyota/en/newsroom/toyota/32732641.html"),
    specs: [
      spec("Engine", "Хөдөлгүүр", "2.5L A25A-FXS + THS II hybrid", "2.5л A25A-FXS + THS II гибрид"),
      spec("Fuel economy (WLTC)", "Түлш (WLTC)", "22.3 km/L 2WD · 21.6 km/L E-Four", "22.3 км/л 2WD · 21.6 км/л E-Four"),
      spec("Drive", "Хөтлөгч", "2WD or E-Four AWD", "2WD эсвэл E-Four"),
      spec("Launched", "Гарсан", "17 June 2020 (Japan)", "2020.06.17 (Япон)"),
    ],
    features: [L("E-Four adds ¥220,000", "E-Four хувилбар +¥220,000"), L("Right-hand drive (Japan market)", "Баруун жолоотой (Японы зах зээл)")],
    variants: [
      tier("zl", "Hybrid Z Leather (shown)", "Hybrid Z Leather (зурагт)", "#FFFFFF", 4_820_000, 4_820_000, "JPY"),
      tier("z", "Hybrid Z", "Hybrid Z", "#F4F4F2", 4_820_000, 4_520_000, "JPY"),
      tier("g", "Hybrid G", "Hybrid G", "#F4F4F2", 4_820_000, 4_000_000, "JPY"),
    ],
    stock: "in_stock", stockQty: 2, model: { kind: "car-suv" },
  },
  {
    id: "au-toyota-crown-athlete", sku: "AU-TY-CROWN13", slug: "toyota-crown-athlete-s-hybrid", category: "automotive", brand: "Toyota",
    name: L("Toyota Crown Athlete S Hybrid (2013)", "Toyota Crown Athlete S Hybrid (2013)"),
    description: L(
      "The 14th-generation Crown Athlete with Toyota's rear-wheel-drive hybrid system. Discontinued; launch price shown.",
      "14-р үеийн Crown Athlete, хойд хөтлөгчтэй гибрид систем. Үйлдвэрлэл зогссон; анх гарах үеийн үнийг харуулав.",
    ),
    price: toMnt(4_690_000, "JPY"),
    priceSource: src("official_launch", 4_690_000, "JPY", L("Toyota Japan launch MSRP, Athlete S hybrid (Dec 2012)", "Toyota Japan-ы анхны үнэ, Athlete S hybrid (2012.12)"), "global.toyota", "https://global.toyota/detail/1359440"),
    discontinued: true,
    specs: [
      spec("Engine", "Хөдөлгүүр", "2.5L 2AR-FSE, 178 PS", "2.5л 2AR-FSE, 178 м.х"),
      spec("Motor", "Цахилгаан мотор", "143 PS, 300 Nm", "143 м.х, 300 Nm"),
      spec("System power", "Нийт хүч", "220 PS (162 kW)", "220 м.х (162 кВт)"),
      spec("Fuel economy", "Түлш", "23.2 km/L (JC08)", "23.2 км/л (JC08)"),
    ],
    features: [L("Rear-wheel-drive hybrid", "Хойд хөтлөгчтэй гибрид"), L("CO₂ 100 g/km", "CO₂ 100 г/км")],
    variants: [
      tier("athlete-s", "Athlete S (shown)", "Athlete S (зурагт)", "#FFFFFF", 4_690_000, 4_690_000, "JPY"),
      tier("athlete", "Athlete", "Athlete", "#F4F4F2", 4_690_000, 4_100_000, "JPY"),
      tier("athlete-g", "Athlete G", "Athlete G", "#F4F4F2", 4_690_000, 5_430_000, "JPY"),
    ],
    stock: "low_stock", stockQty: 1, model: { kind: "car-sport" },
  },
  {
    id: "au-toyota-prius-phv-gr", sku: "AU-TY-PRIUS-GR", slug: "toyota-prius-phv-gr-sport", category: "automotive", brand: "Toyota",
    name: L("Toyota Prius PHV GR SPORT", "Toyota Prius PHV GR SPORT"),
    description: L(
      "The fourth-generation plug-in Prius with Gazoo Racing's body kit and tuned suspension. Discontinued in 2023; launch price shown.",
      "4-р үеийн цэнэглэдэг Prius, Gazoo Racing-ийн биеийн иж бүрдэл, тохируулсан түдгэлзүүртэй. 2023 онд зогссон; анхны үнийг харуулав.",
    ),
    price: toMnt(3_628_440, "JPY"),
    priceSource: src("official_launch", 3_628_440, "JPY", L("Toyota Japan MSRP, Prius PHV S \"GR SPORT\" (May 2019 update)", "Toyota Japan-ы үнэ, Prius PHV S \"GR SPORT\" (2019.05)"), "Car Watch (Toyota release)", "https://car.watch.impress.co.jp/docs/news/1182220.html"),
    discontinued: true,
    specs: [
      spec("Powertrain", "Хөдөлгүүр", "1.8L 2ZR-FXE + THS II Plug-in", "1.8л 2ZR-FXE + THS II Plug-in"),
      spec("Generation", "Үе", "4th (ZVW52), 2017–2022", "4-р үе (ZVW52), 2017–2022"),
      spec("Kit", "Иж бүрдэл", "GR front/rear bumpers, 18-inch wheels", "GR бампер, 18 инчийн обуд"),
    ],
    features: [L("Charges from a household socket", "Гэрийн залгуураас цэнэглэнэ"), L("GR-tuned suspension", "GR тохируулгатай түдгэлзүүр")],
    variants: [
      tier("s-gr", "S GR SPORT (shown)", "S GR SPORT (зурагт)", "#2A8FC4", 3_628_440, 3_628_440, "JPY"),
      tier("s-navi-gr", "S Navi Package GR SPORT", "S Navi Package GR SPORT", "#2A8FC4", 3_628_440, 4_105_800, "JPY"),
    ],
    stock: "low_stock", stockQty: 1, model: { kind: "car-ev" },
  },
  {
    id: "au-mercedes-amg-s65", sku: "AU-MB-S65", slug: "mercedes-amg-s-65-w222", category: "automotive", brand: "Mercedes-AMG",
    name: L("Mercedes-AMG S 65 (W222)", "Mercedes-AMG S 65 (W222)"),
    description: L(
      "The last V12 S-Class sedan from AMG, built until 2020. Discontinued; final model-year price shown.",
      "AMG-ийн V12 хөдөлгүүртэй сүүлчийн S-Class седан, 2020 он хүртэл үйлдвэрлэгдсэн. Зогссон; сүүлийн жилийн үнийг харуулав.",
    ),
    price: toMnt(235_600, "USD"),
    priceSource: src("official_launch", 235_600, "USD", L("Starting MSRP, 2020 AMG S 65 sedan (USA)", "Эхлэх үнэ, 2020 AMG S 65 седан (АНУ)"), "cars.com", "https://www.cars.com/research/mercedes_benz-amg_s_65-2020/specs"),
    discontinued: true,
    specs: [
      spec("Engine", "Хөдөлгүүр", "6.0L twin-turbo V12", "6.0л хос турбо V12"),
      spec("Power", "Хүч", "621 hp @ 4,800 rpm", "621 м.х @ 4,800 эрг/мин"),
      spec("Torque", "Эргэх момент", "738 lb-ft (1,000 Nm)"),
      spec("Body", "Их бие", "Long-wheelbase sedan", "Урт тэнхлэгтэй седан"),
    ],
    features: [L("Final V12 S-Class", "Сүүлчийн V12 S-Class"), L("Rear-wheel drive", "Хойд хөтлөгч")],
    variants: [v("white", "Diamond white (shown)", "Цагаан (зурагт)", "#F3F3F3")],
    stock: "low_stock", stockQty: 1, model: { kind: "car-sport" },
  },

  // ───────────────────────── Fashion ─────────────────────────
  {
    id: "fa-leather-biker-jacket", sku: "FA-JKT-001", slug: "leather-biker-jacket", category: "fashion",
    name: L("Leather Biker Jacket", "Арьсан байкер куртик"),
    description: L("Black leather with an asymmetric zip, notched lapels and a belted hem.", "Хар арьс, налуу цахилгаан, энгэртэй, бүстэй доод захтай."),
    price: 890_000, priceSource: INDICATIVE,
    specs: [spec("Shell", "Гадар", "Lamb leather", "Хурганы арьс"), spec("Lining", "Доторлогоо", "Viscose"), spec("Closure", "Товч", "Asymmetric zip", "Налуу цахилгаан")],
    features: [L("Belted hem", "Бүстэй доод зах"), L("Zip cuffs", "Ханцуйндаа цахилгаантай")],
    variants: [v("s", "S", "S", "#1A1A1A"), v("m", "M", "M", "#1A1A1A"), v("l", "L", "L", "#1A1A1A")],
    stock: "in_stock", stockQty: 8, model: { kind: "coat" }, featured: true,
  },
  {
    id: "fa-denim-jacket", sku: "FA-JKT-002", slug: "washed-denim-jacket", category: "fashion",
    name: L("Washed Denim Jacket", "Угаасан жинсэн куртик"),
    description: L("A classic trucker jacket in mid-wash denim, captured from a real garment by photogrammetry.", "Дунд өнгийн жинсэн куртик. Бодит хувцсыг фотограмметрээр 3D болгосон."),
    price: 219_000, priceSource: INDICATIVE,
    specs: [spec("Fabric", "Даавуу", "100% cotton denim", "100% хөвөн жинс"), spec("Fit", "Загвар", "Regular", "Энгийн")],
    features: [L("Two chest pockets", "Цээжний хоёр халаас")],
    variants: [v("s", "S", "S", "#5A7393"), v("m", "M", "M", "#5A7393"), v("l", "L", "L", "#5A7393")],
    stock: "in_stock", stockQty: 14, model: { kind: "coat" },
  },
  {
    id: "fa-tie-sleeve-blouse", sku: "FA-TOP-003", slug: "tie-sleeve-blouse", category: "fashion",
    name: L("Tie-Sleeve Cotton Blouse", "Ханцуй уядаг хөвөн цамц"),
    description: L("A soft blue cotton blouse with tie details at the sleeve.", "Ханцуйндаа уяатай, цэнхэр өнгийн зөөлөн хөвөн цамц."),
    price: 189_000, priceSource: INDICATIVE,
    specs: [spec("Fabric", "Даавуу", "Cotton poplin", "Хөвөн поплин"), spec("Fit", "Загвар", "Relaxed", "Чөлөөтэй")],
    features: [L("Machine washable", "Машинаар угааж болно")],
    variants: [v("xs", "XS", "XS", "#A9C1E8"), v("s", "S", "S", "#A9C1E8"), v("m", "M", "M", "#A9C1E8")],
    stock: "in_stock", stockQty: 18, model: { kind: "tshirt" }, isNew: true,
  },
  {
    id: "fa-floral-maxi-dress", sku: "FA-DRS-004", slug: "floral-maxi-dress", category: "fashion",
    name: L("Floral Maxi Dress", "Цэцэгтэй урт даашинз"),
    description: L("A floor-length printed dress with wide bell sleeves.", "Өргөн хонх ханцуйтай, газар хүрэх урт хээтэй даашинз."),
    price: 279_000, priceSource: INDICATIVE,
    specs: [spec("Fabric", "Даавуу", "Viscose crepe", "Вискоз креп"), spec("Length", "Урт", "Floor length", "Газар хүрэх")],
    features: [L("Bell sleeves", "Хонх ханцуй")],
    variants: [v("s", "S", "S", "#B63A2B"), v("m", "M", "M", "#B63A2B")],
    stock: "in_stock", stockQty: 6, model: { kind: "dress" },
  },
  {
    id: "fa-western-hat", sku: "FA-HAT-005", slug: "western-hat", category: "fashion",
    name: L("Western Hat", "Ковбой малгай"),
    description: L("A wide-brim western hat, 3D-scanned from a real piece.", "Өргөн хүрээтэй ковбой малгай, бодит эдлэлээс 3D-скан хийсэн."),
    price: 129_000, priceSource: INDICATIVE,
    specs: [spec("Brim", "Хүрээ", "Wide, curved", "Өргөн, муруй"), spec("Sizes", "Хэмжээ", "56 – 60")],
    features: [L("Inner sweatband", "Дотор хөлсний тууз")],
    variants: [v("brown", "Brown stripe", "Хүрэн судал", "#6B4E3D")],
    stock: "in_stock", stockQty: 10, model: { kind: "hat" },
  },

  // ───────────────────────── Food & grocery ─────────────────────────
  {
    id: "fg-classic-burger", sku: "FG-HOT-001", slug: "classic-beef-burger", category: "food-grocery",
    name: L("Classic Beef Burger", "Сонгодог үхрийн бургер"),
    description: L("Grilled beef patty, cheddar, tomato, lettuce and pickles in a toasted bun.", "Шарсан үхрийн мах, чеддар бяслаг, улаан лооль, салат, даршилсан өргөст хэмх."),
    price: 24_900, priceSource: INDICATIVE,
    specs: [spec("Patty", "Мах", "150 g beef", "150 г үхрийн мах"), spec("Served", "Бэлтгэл", "Hot, made to order", "Захиалгаар халуунаар")],
    features: [L("Made to order", "Захиалгаар хийнэ")],
    variants: [v("single", "Single", "Нэг махтай", "#C98A3E"), v("double", "Double", "Давхар махтай", "#C98A3E", 9_000)],
    stock: "in_stock", stockQty: 40, model: { kind: "honey-jar" }, featured: true,
  },
  {
    id: "fg-cheese-pizza", sku: "FG-HOT-002", slug: "cheese-pizza", category: "food-grocery",
    name: L("Cheese Pizza", "Бяслагтай пицца"),
    description: L("Tomato sauce and mozzarella on a thin, stone-baked base.", "Чулуун зууханд жигнэсэн нимгэн суурь, улаан лоолийн соус, моцарелла."),
    price: 32_900, priceSource: INDICATIVE,
    specs: [spec("Size", "Хэмжээ", "30 cm"), spec("Slices", "Зүсэм", "8")],
    features: [L("Stone-baked", "Чулуун зууханд")],
    variants: [v("30", "30 cm", "30 см", "#E8C27A"), v("40", "40 cm", "40 см", "#E8C27A", 12_000)],
    stock: "in_stock", stockQty: 30, model: { kind: "orange" },
  },
  {
    id: "fg-bistecca-fiorentina", sku: "FG-MEAT-003", slug: "bistecca-alla-fiorentina", category: "food-grocery",
    name: L("Bistecca alla Fiorentina", "Флоренц стейк"),
    description: L("A thick-cut T-bone, grilled rare in the Florentine way and sliced to share.", "Флоренц аргаар шарсан зузаан T-bone стейк, хуваалцахаар зүссэн."),
    price: 129_000, priceSource: INDICATIVE,
    specs: [spec("Cut", "Зүсэлт", "T-bone, ~1.2 kg", "T-bone, ~1.2 кг"), spec("Serves", "Хүний тоо", "2 – 3")],
    features: [L("Charcoal grilled", "Нүүрсэнд шарсан")],
    variants: [v("rare", "Rare", "Бага шарсан", "#8E2B24")],
    stock: "low_stock", stockQty: 4, model: { kind: "coffee-bag" },
  },
  {
    id: "fg-country-loaf", sku: "FG-BAK-004", slug: "country-loaf", category: "food-grocery",
    name: L("Homemade Country Loaf", "Гэрийн талх"),
    description: L("A crusty round loaf, baked in small batches. Scanned from a real loaf.", "Шаржигнасан хальстай дугуй талх, бага хэмжээгээр жигнэдэг. Бодит талхаас скан хийсэн."),
    price: 9_900, priceSource: INDICATIVE,
    specs: [spec("Weight", "Жин", "800 g", "800 г"), spec("Flour", "Гурил", "Wheat + rye", "Улаан буудай + хөх тариа")],
    features: [L("Baked daily", "Өдөр бүр жигнэнэ")],
    variants: [v("whole", "Whole loaf", "Бүтэн", "#C79A63")],
    stock: "in_stock", stockQty: 25, model: { kind: "coffee-bag" },
  },
  {
    id: "fg-smoked-chicken", sku: "FG-MEAT-005", slug: "smoked-whole-chicken", category: "food-grocery",
    name: L("Smoked Whole Chicken", "Утсан бүтэн тахиа"),
    description: L("A whole chicken, slow-smoked and served on a bed of greens.", "Удаан утсан бүтэн тахиа, ногоотой."),
    price: 34_900, priceSource: INDICATIVE,
    specs: [spec("Weight", "Жин", "~1.4 kg", "~1.4 кг"), spec("Serves", "Хүний тоо", "3 – 4")],
    features: [L("Ready to eat", "Шууд идэхэд бэлэн")],
    variants: [v("whole", "Whole", "Бүтэн", "#B9783C")],
    stock: "in_stock", stockQty: 9, model: { kind: "apple" },
  },
  {
    id: "fg-steak-potatoes", sku: "FG-MEAT-006", slug: "steak-and-potatoes", category: "food-grocery",
    name: L("Steak & Roast Potatoes", "Стейк, шарсан төмс"),
    description: L("Sirloin steak with roast potatoes and vegetables. Scanned from a real plate.", "Үхрийн стейк, шарсан төмс, ногоо. Бодит хоолноос скан хийсэн."),
    price: 45_900, priceSource: INDICATIVE,
    specs: [spec("Steak", "Стейк", "250 g sirloin", "250 г"), spec("Sides", "Гарнир", "Potatoes, vegetables", "Төмс, ногоо")],
    features: [L("Cooked to order", "Захиалгаар шарна")],
    variants: [v("medium", "Medium", "Дунд шарсан", "#7A3B22")],
    stock: "in_stock", stockQty: 12, model: { kind: "coffee-bag" },
  },

  // ───────────────────────── Footwear ─────────────────────────
  {
    id: "fw-air-max-95-dark-army", sku: "FW-NK-DH4754", slug: "nike-air-max-95-dark-army", category: "footwear", brand: "Nike",
    name: L("Nike Air Max 95 \"Dark Army\"", "Nike Air Max 95 \"Dark Army\""),
    description: L("Sergio Lozano's layered, body-inspired upper with visible Max Air in the forefoot and heel.", "Серхио Лозаногийн давхарласан дээд хэсэг, урд ба өсгийд харагдах Max Air."),
    price: toMnt(175, "USD"),
    priceSource: src("official_launch", 175, "USD", L("Nike US webstore retail, style DH4754-300 (Feb 2022)", "Nike US-ийн жижиглэн үнэ, DH4754-300 (2022.02)"), "House of Heat", "https://houseofheat.co/nike/nike-air-max-95-dark-army-dh4754-300-release-date"),
    specs: [
      spec("Style", "Код", "DH4754-300"),
      spec("Colourway", "Өнгө", "Dark Army/Orange Blaze-Tweed-Cinder"),
      spec("Cushioning", "Зөөлрүүлэг", "Visible Max Air units", "Харагдах Max Air"),
      spec("Released", "Гарсан", "15 Feb 2022", "2022.02.15"),
    ],
    features: [L("Leather and mesh layered upper", "Арьс, торон давхарласан дээд хэсэг")],
    variants: [v("41", "EU 41", "EU 41", "#3B3A2B"), v("42", "EU 42", "EU 42", "#3B3A2B"), v("43", "EU 43", "EU 43", "#3B3A2B")],
    stock: "in_stock", stockQty: 7, model: { kind: "runner" }, featured: true,
  },
  {
    id: "fw-ysl-opyum-110", sku: "FW-YSL-OPY110", slug: "saint-laurent-opyum-110", category: "footwear", brand: "Saint Laurent",
    name: L("Saint Laurent Opyum 110 Sandals", "Saint Laurent Opyum 110 шаахай"),
    description: L("Patent-leather sandals on the sculpted YSL logo heel in gold-tone metal.", "Алтан өнгийн металл YSL лого өсгийтэй, гялгар арьсан шаахай."),
    price: toMnt(1_300, "EUR"),
    priceSource: src("authorized_retailer", 1_300, "EUR", L("Authorised retailer price (Brown Thomas, Ireland)", "Албан ёсны борлуулагчийн үнэ (Brown Thomas, Ирланд)"), "brownthomas.com", "https://www.brownthomas.com/women/shoes/heels/opyum-110-patent-leather-heeled-sandals/2000341342.html"),
    specs: [
      spec("Heel", "Өсгий", "110 mm YSL logo heel", "110 мм YSL лого өсгий"),
      spec("Material", "Материал", "Patent leather upper, lining and sole", "Гялгар арьс (дээд, доторлогоо, ул)"),
      spec("Made in", "Үйлдвэрлэсэн", "Italy", "Итали"),
    ],
    features: [L("Ankle strap with buckle", "Шагайн оосортой")],
    variants: [v("36", "EU 36", "EU 36", "#111111"), v("37", "EU 37", "EU 37", "#111111"), v("38", "EU 38", "EU 38", "#111111")],
    stock: "low_stock", stockQty: 2, model: { kind: "court" }, isNew: true,
  },
  {
    id: "fw-vans-old-skool", sku: "FW-VANS-OS", slug: "vans-old-skool", category: "footwear", brand: "Vans",
    name: L("Vans Old Skool", "Vans Old Skool"),
    description: L("The 1977 skate shoe that introduced the Vans Sidestripe, in navy.", "1977 оны скейт гутал, Vans-ын алдарт хажуугийн зураастай, хар хөх өнгөтэй."),
    price: toMnt(74.99, "USD"),
    priceSource: src("authorized_retailer", 74.99, "USD", L("Authorised retailer price (Journeys, USA)", "Албан ёсны борлуулагчийн үнэ (Journeys, АНУ)"), "journeys.com", "https://www.journeys.com/product/vans-old-skool-skate-shoe-navy-white-498978?c=3271"),
    specs: [
      spec("Upper", "Дээд хэсэг", "Suede and canvas, leather Sidestripe", "Илгэ, брезент, арьсан зураас"),
      spec("Sole", "Ул", "Vulcanised rubber waffle sole", "Резин вафли ул"),
      spec("Collar", "Зах", "Padded", "Зөөлөвчтэй"),
    ],
    features: [L("Lace-up", "Үдээстэй")],
    variants: [v("40", "EU 40", "EU 40", "#1F2E55"), v("41", "EU 41", "EU 41", "#1F2E55"), v("42", "EU 42", "EU 42", "#1F2E55")],
    stock: "in_stock", stockQty: 16, model: { kind: "sneaker" },
  },
  {
    id: "fw-cap-toe-derby", sku: "FW-DRB-004", slug: "cap-toe-derby", category: "footwear",
    name: L("Cap-Toe Leather Derby", "Арьсан дерби гутал"),
    description: L("Brown calf leather with a stitched toe cap and a stacked heel.", "Хүрэн тугалын арьс, оёдолтой хамартай, давхар өсгийтэй."),
    price: 459_000, priceSource: INDICATIVE,
    specs: [spec("Upper", "Дээд хэсэг", "Calf leather", "Тугалын арьс"), spec("Sole", "Ул", "Leather, rubber heel", "Арьс, резин өсгий")],
    features: [L("Leather lining", "Арьсан доторлогоо")],
    variants: [v("41", "EU 41", "EU 41", "#8B4A1E"), v("42", "EU 42", "EU 42", "#8B4A1E"), v("43", "EU 43", "EU 43", "#8B4A1E")],
    stock: "in_stock", stockQty: 9, model: { kind: "oxford" },
  },
  {
    id: "fw-air-jordan-1-low-dior", sku: "FW-NK-CN8608", slug: "air-jordan-1-low-dior", category: "footwear", brand: "Jordan × Dior",
    name: L("Air Jordan 1 Low Dior", "Air Jordan 1 Low Dior"),
    description: L("The 2020 Dior × Jordan collaboration: Italian leather and Dior Oblique Swooshes. A limited release; retail price shown.", "2020 оны Dior × Jordan хамтын бүтээл: Итали арьс, Dior Oblique Swoosh. Хязгаарлагдмал гаргалт; анхны үнийг харуулав."),
    price: toMnt(2_000, "USD"),
    priceSource: src("official_launch", 2_000, "USD", L("Retail price at release, 8 July 2020", "Гарах үеийн жижиглэн үнэ, 2020.07.08"), "Sole Retriever", "https://www.soleretriever.com/releases/air-jordan-1-retro-low-dior-cn8608-002"),
    discontinued: true,
    specs: [
      spec("Style", "Код", "CN8608-002"),
      spec("Colourway", "Өнгө", "Wolf Grey/Sail-Photon Dust-White"),
      spec("Upper", "Дээд хэсэг", "Premium leather, made in Italy", "Итали арьс"),
      spec("Outsole", "Ул", "Icy translucent", "Тунгалаг цэнхэр"),
    ],
    features: [L("\"Air Dior\" Wings logo", "\"Air Dior\" далавчин лого")],
    variants: [v("42", "EU 42", "EU 42", "#D9D9D9")],
    stock: "low_stock", stockQty: 1, model: { kind: "court" },
  },

  // ───────────────────────── Jewelry ─────────────────────────
  {
    id: "jw-steel-dress-watch", sku: "JW-WCH-001", slug: "steel-dress-watch", category: "jewelry",
    name: L("Steel Dress Watch", "Ган бугуйн цаг"),
    description: L("A slim black-dial watch on a polished three-link steel bracelet.", "Хар нүүртэй нимгэн цаг, гялалзсан гурван холбоостой ган бугуйвчтэй."),
    price: 1_450_000, priceSource: INDICATIVE,
    specs: [spec("Case", "Их бие", "Stainless steel, 40 mm", "Зэвэрдэггүй ган, 40 мм"), spec("Dial", "Нүүр", "Black sunray", "Хар"), spec("Water resistance", "Ус нэвтрэлт", "5 bar")],
    features: [L("Folding clasp", "Эвхэгддэг түгжээ")],
    variants: [v("steel", "Steel", "Ган", "#C8CCD0")],
    stock: "in_stock", stockQty: 6, model: { kind: "watch" }, featured: true,
  },
  {
    id: "jw-pave-diamond-band", sku: "JW-RNG-002", slug: "pave-diamond-band", category: "jewelry",
    name: L("Pavé Diamond Band", "Алмаазан эгнээтэй бөгж"),
    description: L("A white-gold band with a channel of small brilliant-cut stones.", "Жижиг алмаазан эгнээтэй цагаан алтан бөгж."),
    price: 4_900_000, priceSource: INDICATIVE,
    specs: [spec("Metal", "Металл", "18k white gold", "18 карат цагаан алт"), spec("Stones", "Чулуу", "Brilliant-cut diamonds", "Алмааз"), spec("Sizes", "Хэмжээ", "48 – 60")],
    features: [L("Certificate included", "Гэрчилгээтэй")],
    variants: [v("white", "White gold", "Цагаан алт", "#E5E4E2")],
    stock: "in_stock", stockQty: 4, model: { kind: "ring" },
  },
  {
    id: "jw-filigree-gold-ring", sku: "JW-RNG-003", slug: "filigree-gold-ring", category: "jewelry",
    name: L("Filigree Gold Ring", "Сийлбэртэй алтан бөгж"),
    description: L("A wide yellow-gold band with open filigree and a rope border.", "Нүхэн сийлбэртэй, олс хээтэй хүрээтэй өргөн шар алтан бөгж."),
    price: 1_290_000, priceSource: INDICATIVE,
    specs: [spec("Metal", "Металл", "14k yellow gold", "14 карат шар алт"), spec("Width", "Өргөн", "8 mm", "8 мм")],
    features: [L("Hand-finished", "Гараар өнгөлсөн")],
    variants: [v("yellow", "Yellow gold", "Шар алт", "#D4AF37")],
    stock: "in_stock", stockQty: 5, model: { kind: "ring" }, isNew: true,
  },
  {
    id: "jw-voronoi-bracelet", sku: "JW-BRC-004", slug: "voronoi-bracelet", category: "jewelry",
    name: L("Voronoi Cuff Bracelet", "Вороной бугуйвч"),
    description: L("An organic, cell-like lattice generated with a Voronoi pattern.", "Вороной хээгээр үүсгэсэн эсийн бүтэцтэй бугуйвч."),
    price: 690_000, priceSource: INDICATIVE,
    specs: [spec("Metal", "Металл", "Sterling silver", "Мөнгө"), spec("Diameter", "Диаметр", "62 mm", "62 мм")],
    features: [L("Generative design", "Генератив дизайн")],
    variants: [v("silver", "Silver", "Мөнгө", "#D7DADD")],
    stock: "in_stock", stockQty: 7, model: { kind: "bracelet" },
  },
  {
    id: "jw-sapphire-drop-earrings", sku: "JW-EAR-005", slug: "sapphire-drop-earrings", category: "jewelry",
    name: L("Sapphire Drop Earrings", "Индранил дусал ээмэг"),
    description: L("Pear-cut sapphires below a halo of pavé stones.", "Лийр хэлбэрийн индранил, жижиг чулуун хүрээтэй."),
    price: 4_500_000, priceSource: INDICATIVE,
    specs: [spec("Metal", "Металл", "18k white gold", "18 карат цагаан алт"), spec("Stone", "Чулуу", "Pear-cut sapphire", "Лийр хэлбэрийн индранил")],
    features: [L("Post and butterfly back", "Хадаас, эрвээхэй түгжээтэй")],
    variants: [v("white", "White gold", "Цагаан алт", "#E5E4E2")],
    stock: "low_stock", stockQty: 2, model: { kind: "earrings" },
  },
  {
    id: "jw-solitaire-studs", sku: "JW-EAR-006", slug: "solitaire-stud-earrings", category: "jewelry",
    name: L("Classic Solitaire Studs", "Сонгодог ганц чулуут ээмэг"),
    description: L("A single round stone in a four-claw basket on each ear.", "Дөрвөн сарвуутай суурин дээрх ганц дугуй чулуу."),
    price: 3_900_000, priceSource: INDICATIVE,
    specs: [spec("Metal", "Металл", "Platinum", "Цагаан алт (платин)"), spec("Stones", "Чулуу", "2 × round brilliant", "2 × дугуй алмааз")],
    features: [L("Screw backs", "Эрэг түгжээтэй")],
    variants: [v("platinum", "Platinum", "Платин", "#E5E4E2")],
    stock: "in_stock", stockQty: 3, model: { kind: "earrings" },
  },

  // ───────────────────────── Lifestyle ─────────────────────────
  {
    id: "ls-iphone-18-pro-max", sku: "LS-AP-IP18PM", slug: "iphone-18-pro-max", category: "lifestyle", brand: "Apple",
    name: L("iPhone 18 Pro Max", "iPhone 18 Pro Max"),
    description: L("Apple's largest Pro iPhone for 2026, with the A20 Pro chip and a four-camera Pro system.", "Apple-ийн 2026 оны хамгийн том Pro iPhone. A20 Pro чип, дөрвөн камертай Pro систем."),
    price: toMnt(1_299, "USD"),
    priceSource: src("official", 1_299, "USD", L("Apple US price, 256 GB (Sept 2026)", "Apple US-ийн үнэ, 256 GB (2026.09)"), "apple.com / MacRumors", "https://www.macrumors.com/2026/09/12/how-much-each-iphone-18-pro-model-costs/"),
    specs: [
      spec("Display", "Дэлгэц", "6.9″ Super Retina XDR OLED, 2868×1320, 460 ppi", "6.9″ Super Retina XDR OLED, 2868×1320"),
      spec("Chip", "Чип", "A20 Pro, 6-core CPU, 7-core GPU", "A20 Pro, 6 цөмт CPU, 7 цөмт GPU"),
      spec("Cameras", "Камер", "48 MP Main · 48 MP Ultra Wide · 48 MP 4× · 12 MP 8×", "48 MP үндсэн · 48 MP өргөн · 48 MP 4× · 12 MP 8×"),
      spec("Weight", "Жин", "249 g", "249 г"),
      spec("Battery", "Батарей", "Up to 45 h video playback", "45 цаг хүртэл видео"),
      spec("Water resistance", "Ус нэвтрэлт", "IP68 (6 m, 30 min)", "IP68 (6 м, 30 мин)"),
    ],
    features: [L("Colours: Black, Silver, Glacier, Burgundy", "Өнгө: Хар, Мөнгөлөг, Glacier, Бургунди"), L("Ceramic Shield 2 front", "Ceramic Shield 2 урд шил")],
    variants: [
      tier("256", "256 GB", "256 GB", "#6E1F2F", 1_299, 1_299, "USD"),
      tier("512", "512 GB", "512 GB", "#6E1F2F", 1_299, 1_499, "USD"),
      tier("1tb", "1 TB", "1 TB", "#6E1F2F", 1_299, 1_899, "USD"),
      tier("2tb", "2 TB", "2 TB", "#6E1F2F", 1_299, 2_499, "USD"),
    ],
    stock: "in_stock", stockQty: 20, model: { kind: "phone" }, isNew: true, featured: true,
  },
  {
    id: "ls-iphone-duo", sku: "LS-AP-IPDUO", slug: "iphone-duo", category: "lifestyle", brand: "Apple",
    name: L("iPhone Duo", "iPhone Duo"),
    description: L("Apple's first foldable iPhone: a 7.6-inch inner display that closes to a 5.4-inch phone.", "Apple-ийн анхны эвхэгддэг iPhone: 7.6 инчийн дотор дэлгэц, эвхэхэд 5.4 инчийн утас болно."),
    price: toMnt(1_999, "USD"),
    priceSource: src("official", 1_999, "USD", L("Apple US price, 256 GB (Oct 2026)", "Apple US-ийн үнэ, 256 GB (2026.10)"), "apple.com / MacRumors", "https://www.macrumors.com/2026/09/12/how-much-each-iphone-18-pro-model-costs/"),
    specs: [
      spec("Displays", "Дэлгэц", "7.6″ foldable OLED (inner) · 5.4″ OLED (outer)", "7.6″ эвхэгддэг OLED · 5.4″ OLED"),
      spec("Chip", "Чип", "A20 Pro"),
      spec("Cameras", "Камер", "48 MP Main · 12 MP 2× · 48 MP Ultra Wide", "48 MP үндсэн · 12 MP 2× · 48 MP өргөн"),
      spec("Thickness", "Зузаан", "5.2 mm open · 11.3 mm closed", "5.2 мм нээлттэй · 11.3 мм хаалттай"),
      spec("Weight", "Жин", "254 g", "254 г"),
      spec("Water resistance", "Ус нэвтрэлт", "IP68"),
    ],
    features: [L("Titanium foldable design", "Титан эвхэгддэг их бие"), L("Colours: Star White, Night Sky", "Өнгө: Star White, Night Sky")],
    variants: [
      tier("256", "256 GB", "256 GB", "#F1EFEA", 1_999, 1_999, "USD"),
      tier("512", "512 GB", "512 GB", "#F1EFEA", 1_999, 2_199, "USD"),
      tier("1tb", "1 TB", "1 TB", "#F1EFEA", 1_999, 2_599, "USD"),
      tier("2tb", "2 TB", "2 TB", "#F1EFEA", 1_999, 3_199, "USD"),
    ],
    stock: "low_stock", stockQty: 4, model: { kind: "phone" }, isNew: true,
  },
  {
    id: "ls-apple-vision-pro", sku: "LS-AP-AVP", slug: "apple-vision-pro", category: "lifestyle", brand: "Apple",
    name: L("Apple Vision Pro", "Apple Vision Pro"),
    description: L("Apple's spatial computer. The current model runs on the M5 chip; the 3D model shows the original design.", "Apple-ийн орон зайн компьютер. Одоогийн хувилбар M5 чиптэй; 3D загвар нь анхны дизайныг харуулна."),
    price: toMnt(3_699, "USD"),
    priceSource: src("official", 3_699, "USD", L("Apple US price, 256 GB (after the June 2026 change)", "Apple US-ийн үнэ, 256 GB (2026.06-ийн өөрчлөлтийн дараа)"), "MacRumors", "https://macrumors.com/2026/06/25/apple-vision-pro-just-got-even-more-expensive"),
    specs: [
      spec("Chip", "Чип", "M5 + R1"),
      spec("Storage", "Санах ой", "256 GB / 512 GB / 1 TB"),
      spec("Band", "Тууз", "Dual Knit Band", "Dual Knit тууз"),
    ],
    features: [L("Eye, hand and voice input", "Нүд, гар, дуугаар удирдана")],
    variants: [
      tier("256", "256 GB", "256 GB", "#D6D6D2", 3_699, 3_699, "USD"),
      tier("512", "512 GB", "512 GB", "#D6D6D2", 3_699, 3_899, "USD"),
      tier("1tb", "1 TB", "1 TB", "#D6D6D2", 3_699, 4_199, "USD"),
    ],
    stock: "in_stock", stockQty: 3, model: { kind: "headphones" },
  },
  {
    id: "ls-canon-eos-5d-mark-iv", sku: "LS-CN-5D4", slug: "canon-eos-5d-mark-iv", category: "lifestyle", brand: "Canon",
    name: L("Canon EOS 5D Mark IV", "Canon EOS 5D Mark IV"),
    description: L("Canon's full-frame DSLR workhorse with Dual Pixel CMOS AF and 4K video.", "Canon-ы бүтэн кадртай мэргэжлийн DSLR, Dual Pixel CMOS AF, 4K видео."),
    price: toMnt(2_499, "USD"),
    priceSource: src("official", 2_499, "USD", L("Canon USA regular price, body only (on sale for $1,999 when checked)", "Canon USA-ийн энгийн үнэ, зөвхөн их бие (шалгах үед $1,999 хямдралтай)"), "usa.canon.com", "https://www.usa.canon.com/shop/p/eos-5d-mark-iv"),
    specs: [
      spec("Sensor", "Мэдрэгч", "30.4 MP full-frame CMOS", "30.4 MP бүтэн кадр CMOS"),
      spec("Processor", "Процессор", "DIGIC 6+"),
      spec("Autofocus", "Фокус", "61 points (41 cross-type)", "61 цэг (41 загалмай)"),
      spec("ISO", "ISO", "100–32000 (50–102400 expanded)", "100–32000 (өргөтгөөд 50–102400)"),
      spec("Video", "Видео", "4K 30p/24p", "4K 30p/24p"),
      spec("Burst", "Цуврал", "7 fps", "7 кадр/сек"),
    ],
    features: [L("Weather-sealed body", "Чийг, тоосноос хамгаалсан их бие")],
    variants: [v("body", "Body only", "Зөвхөн их бие", "#1B1B1B")],
    stock: "in_stock", stockQty: 4, model: { kind: "speaker" },
  },
  {
    id: "ls-playstation-5", sku: "LS-SN-PS5", slug: "playstation-5", category: "lifestyle", brand: "Sony",
    name: L("PlayStation 5", "PlayStation 5"),
    description: L("Sony's console with an ultra-high-speed SSD and the DualSense wireless controller.", "Маш хурдан SSD, DualSense утасгүй удирдлагатай Sony-ийн консол."),
    price: toMnt(649.99, "USD"),
    priceSource: src("official", 649.99, "USD", L("Sony US price from 2 April 2026, standard edition with disc drive", "Sony US-ийн үнэ 2026.04.02-ноос, дисктэй стандарт хувилбар"), "blog.playstation.com", "https://blog.playstation.com/2026/03/27/new-price-changes-for-ps5-ps5-pro-and-playstation-portal-remote-player/"),
    specs: [
      spec("Edition", "Хувилбар", "Standard (Ultra HD Blu-ray drive)", "Стандарт (Ultra HD Blu-ray)"),
      spec("Controller", "Удирдлага", "DualSense wireless", "DualSense утасгүй"),
      spec("Output", "Гаралт", "Up to 4K, 120 Hz", "4K хүртэл, 120 Гц"),
    ],
    features: [L("Haptic feedback and adaptive triggers", "Хаптик чичиргээ, дасан зохицох гох")],
    variants: [
      tier("standard", "Standard", "Стандарт", "#F2F2F2", 649.99, 649.99, "USD"),
      tier("digital", "Digital Edition", "Digital хувилбар", "#F2F2F2", 649.99, 599.99, "USD"),
      tier("pro", "PS5 Pro", "PS5 Pro", "#F2F2F2", 649.99, 899.99, "USD"),
    ],
    stock: "in_stock", stockQty: 12, model: { kind: "speaker" }, featured: true,
  },
  {
    id: "ls-macbook-pro-2021", sku: "LS-AP-MBP21", slug: "macbook-pro-14-2021", category: "lifestyle", brand: "Apple",
    name: L("MacBook Pro 14″ (2021)", "MacBook Pro 14″ (2021)"),
    description: L("The 2021 redesign with M1 Pro, a Liquid Retina XDR display and the return of HDMI and MagSafe. Discontinued; launch price shown.", "2021 оны шинэчилсэн загвар: M1 Pro, Liquid Retina XDR дэлгэц, HDMI, MagSafe. Зогссон; анхны үнийг харуулав."),
    price: toMnt(1_999, "USD"),
    priceSource: src("official_launch", 1_999, "USD", L("Apple US launch price, 14-inch M1 Pro (Oct 2021)", "Apple US-ийн анхны үнэ, 14 инч M1 Pro (2021.10)"), "apple.com newsroom / MacRumors", "https://www.macrumors.com/2021/10/18/new-macbook-pro-pricing/"),
    discontinued: true,
    specs: [
      spec("Chip", "Чип", "M1 Pro, 8-core CPU, 14-core GPU", "M1 Pro, 8 цөмт CPU, 14 цөмт GPU"),
      spec("Display", "Дэлгэц", "14.2″ Liquid Retina XDR", "14.2″ Liquid Retina XDR"),
      spec("Memory / storage", "RAM / SSD", "16 GB / 512 GB"),
    ],
    features: [L("HDMI, SD card slot and MagSafe 3", "HDMI, SD карт, MagSafe 3")],
    variants: [v("silver", "Silver", "Мөнгөлөг", "#C9CACC")],
    stock: "low_stock", stockQty: 1, model: { kind: "laptop" },
  },
];

/** Every product, with the body colours its 3D preview offers (colors.ts). The public website leaves out products whose 3D file may not be shared. */
export const PRODUCTS: Product[] = BASE_PRODUCTS.filter((p) => !(PUBLIC_SITE && NOT_SHAREABLE.has(p.id))).map((p) =>
  PRODUCT_COLORS[p.id] ? { ...p, colors: PRODUCT_COLORS[p.id] } : p,
);

export function getProductsByCategory(slug: CategorySlug): Product[] {
  return PRODUCTS.filter((p) => p.category === slug);
}

export function getProduct(id: string): Product | undefined {
  return PRODUCTS.find((p) => p.id === id);
}

export function priceFor(product: Product, variantId?: string): number {
  const variant = product.variants.find((x) => x.id === variantId);
  return product.price + (variant?.priceDelta ?? 0);
}
