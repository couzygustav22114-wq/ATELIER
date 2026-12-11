// Run: start the app with NEXT_PUBLIC_GESTURE_TEST=true (pnpm dev), then
//   pnpm add -Dw playwright && node tests/e2e/verify.mjs   (BASE=http://localhost:3000 by default; uses installed Chrome)
// Gesture checks feed synthetic hand landmarks through the real gesture pipeline
// (everything after MediaPipe), so they run without a camera.
import { chromium } from "playwright";
const base = process.env.BASE ?? "http://localhost:3000";
const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL ?? "chrome" });
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
// Skip the opening animation so the checks start on a settled page.
await page.addInitScript(() => sessionStorage.setItem("atelier-intro-seen", "1"));
const errors = [];
page.on("pageerror", (e) => errors.push(String(e)));
page.on("response", (r) => r.status() >= 400 && errors.push(`${r.status()} ${r.url()}`));
const results = [];
const check = (name, ok, detail = "") => { results.push({ name, ok, detail }); console.log(ok ? "PASS" : "FAIL", name, detail); };

// ── synthetic hand helper injected in the page ──
const helper = () => {
  const R = { minX: 0.15, maxX: 0.85, minY: 0.15, maxY: 0.74 };
  window.__t = window.__t ?? performance.now() + 1e6;
  // bend: 0..1 how far the index finger curls down while pinching (real pinches do this);
  // scale: hand size (0.3 = someone far behind the visitor); shift: move the whole hand in the frame.
  // middle: thumb and middle fingertip meet in front of the palm (the Back gesture).
  // restThumb: the usual pointing fist with the thumb resting on the curled middle finger (must NOT be Back).
  // curl: 0..1 how far the index finger curls into the palm; fist: hand fully closed (the click).
  // two: index + middle finger up (scroll); open: index, middle, ring, little finger up;
  // ring: ring and little finger up (they must be ignored).
  window.__hand = (sx, sy, { pinch = false, open = false, two = false, ring = open, middle = false, restThumb = false, curl = 0, fist = false, handedness = "Right", bend = 0, scale = 1, shift = [0, 0], score = 0.95 } = {}) => {
    if (fist) curl = 1;
    const rx = 1 - (R.minX + sx * (R.maxX - R.minX));
    const ty = R.minY + sy * (R.maxY - R.minY);
    const p = (x, y) => ({ x, y, z: 0 });
    const L = new Array(21).fill(0).map(() => p(rx, ty + 0.15));
    L[0] = p(rx, ty + 0.25);
    L[1] = p(rx - 0.04, ty + 0.22); L[2] = p(rx - 0.06, ty + 0.19);
    L[3] = p(rx - 0.07, ty + 0.15);
    const by = 0.075 * bend;
    // The thumb closes in together with the curling finger.
    L[4] = pinch ? p(rx - 0.012, ty + by + 0.006) : p(rx - 0.13 + 0.118 * bend, ty + 0.1 + (by + 0.006 - 0.1) * bend);
    L[5] = p(rx - 0.02, ty + 0.13); L[6] = p(rx, ty + 0.06); L[7] = p(rx, ty + 0.03 + by * 0.6); L[8] = p(rx, ty + by);
    if (curl > 0) {
      // Index finger folding into the palm, the thumb wrapping over the fingers.
      const mix = (a, b) => p(a.x + (b.x - a.x) * curl, a.y + (b.y - a.y) * curl);
      L[6] = mix(L[6], p(rx - 0.01, ty + 0.09)); L[7] = mix(L[7], p(rx - 0.01, ty + 0.12)); L[8] = mix(L[8], p(rx - 0.01, ty + 0.16));
      L[3] = mix(L[3], p(rx - 0.04, ty + 0.15)); L[4] = mix(L[4], p(rx + 0.005, ty + 0.125));
    }
    L[9] = p(rx + 0.005, ty + 0.13);
    const curled = (pip, tip, dx) => { L[pip] = p(rx + dx, ty + 0.09); L[pip + 1] = p(rx + dx, ty + 0.12); L[tip] = p(rx + dx, ty + 0.16); };
    const ext = (pip, tip, dx) => { L[pip] = p(rx + dx, ty + 0.06); L[pip + 1] = p(rx + dx, ty + 0.03); L[tip] = p(rx + dx, ty - 0.01); };
    (open || two ? ext : curled)(10, 12, 0.02);
    L[13] = p(rx + 0.03, ty + 0.135); (ring ? ext : curled)(14, 16, 0.035);
    L[17] = p(rx + 0.05, ty + 0.14); (ring ? ext : curled)(18, 20, 0.05);
    if (middle) {
      // Middle finger half bent forward, its tip meeting the thumb; ring and little finger relaxed open.
      L[10] = p(rx + 0.02, ty + 0.07); L[11] = p(rx + 0.025, ty + 0.05); L[12] = p(rx + 0.03, ty + 0.06);
      L[4] = p(rx + 0.04, ty + 0.065);
    }
    if (restThumb) L[4] = p(L[12].x - 0.01, L[12].y + 0.005);
    const [w0x, w0y] = [L[0].x, L[0].y];
    const out = L.map((q) => p(w0x + (q.x - w0x) * scale - shift[0], w0y + (q.y - w0y) * scale + shift[1]));
    return { landmarks: out, handedness, score };
  };
  // A realistic click: the hand closes into a fist over a few frames, is held, then opens again.
  window.__realFist = (sx, sy, holdFrames, opts = {}) => {
    for (const c of [0.15, 0.3, 0.45, 0.6, 0.75, 0.9]) __feed([__hand(sx, sy, { ...opts, curl: c })], 1);
    __feed([__hand(sx, sy, { ...opts, fist: true })], holdFrames);
    for (const c of [0.75, 0.5, 0.25]) __feed([__hand(sx, sy, { ...opts, curl: c })], 1);
    __feed([__hand(sx, sy, opts)], 4);
  };
  window.__feed = (hands, frames = 1) => {
    for (let i = 0; i < frames; i++) { window.__t += 33; window.__atelierGesture.process(hands, window.__t); }
  };
};
const setup = async () => { await page.waitForFunction(() => !!window.__atelierGesture); await page.evaluate(helper); };
const centerOf = async (sel) => page.locator(sel).first().evaluate((el) => { const r = el.getBoundingClientRect(); return [(r.left + r.width / 2) / innerWidth, (r.top + r.height / 2) / innerHeight]; });
const gestureClick = async (sel) => {
  const [sx, sy] = await centerOf(sel);
  await page.evaluate(([sx, sy]) => {
    __feed([__hand(sx, sy)], 25);
    __feed([__hand(sx, sy, { fist: true })], 3);
    __feed([__hand(sx, sy)], 4);
  }, [sx, sy]);
};
const state = () => page.evaluate(() => document.documentElement.dataset.gestureState);
const productName = () => page.locator('[data-testid="product-name"]').innerText();
// The product swaps behind the 0.56 s colour sweep: wait for the name to change.
const nameChanged = (from) => page.waitForFunction((n) => document.querySelector('[data-testid="product-name"]')?.innerText !== n, from, { timeout: 6000 }).catch(() => {});

// 1. Navigation
await page.goto(base + "/", { waitUntil: "networkidle" });
const navItems = await page.locator(".main-nav a").allInnerTexts();
check("Main nav has the 6 sections incl. Categories", JSON.stringify(navItems) === JSON.stringify(["Home", "Categories", "3D Showroom", "How It Works", "About ATELIER", "Help & Support"]), navItems.join(" | "));
await page.click('.main-nav a[href="/categories"]');
await page.waitForURL("**/categories");
check("Categories menu → /categories (pointer)", page.url().endsWith("/categories"));

// 2. Category cards
const cards = await page.locator('[data-testid^="category-card-"]').evaluateAll((els) => els.map((e) => e.getAttribute("href")));
check("6 category links with correct targets", cards.length === 6 && JSON.stringify(cards) === JSON.stringify(["/categories/jewelry", "/categories/automotive", "/categories/food-grocery", "/categories/fashion", "/categories/footwear", "/categories/lifestyle"]), cards.join(", "));
for (const href of cards) {
  await page.goto(base + "/categories", { waitUntil: "networkidle" });
  await page.click(`[data-testid^="category-card-"][href="${href}"]`);
  await page.waitForURL("**" + href);
  const tiles = await page.locator('[data-testid^="product-tile-"]').count();
  const first = await productName();
  await page.locator('[data-testid^="product-tile-"]').nth(2).click();
  await nameChanged(first);
  const third = await productName();
  await page.waitForSelector(".viewer__canvas canvas", { timeout: 15000 });
  await page.waitForSelector(".viewer__loading", { state: "detached", timeout: 30000 });
  check(`${href}: ${tiles} products, selection + 3D model load`, tiles >= 4 && tiles <= 8 && first !== third && (await page.locator("[data-testid=price-source]").count()) === 1, `${first} → ${third}`);
}

// 3. Light / Night
await page.goto(base + "/categories/footwear", { waitUntil: "networkidle" });
const before = await page.evaluate(() => document.documentElement.dataset.theme);
await page.click('[data-testid="theme-toggle"]');
const after = await page.evaluate(() => document.documentElement.dataset.theme);
await page.goto(base + "/categories/jewelry", { waitUntil: "networkidle" });
const persisted = await page.evaluate(() => document.documentElement.dataset.theme);
const bg = await page.locator(".cat-scope").first().evaluate((el) => getComputedStyle(el).getPropertyValue("--cat-bg1").trim());
check("Theme toggles and persists across pages", before !== after && persisted === after, `${before} → ${after}, after navigation: ${persisted}, jewelry bg1=${bg}`);
await page.click('[data-testid="theme-toggle"]');

// 4. Add to cart (pointer)
await page.click('[data-testid="add-to-cart"]');
await page.waitForTimeout(200);
check("Add to Cart updates header count", (await page.locator('[data-testid="cart-count"]').innerText()) === "1");

// 5. Gesture engine (synthetic landmarks through the real pipeline)
await page.goto(base + "/", { waitUntil: "networkidle" });
await setup();
await gestureClick('.main-nav a[href="/categories"]');
await page.waitForURL("**/categories", { timeout: 5000 }).catch(() => {});
check("Gesture: point + close hand on Categories menu → /categories", page.url().endsWith("/categories"), page.url());
check("Categories page shows the product showcase", (await page.locator('[data-testid="product-showcase"] .sc-card--product').count()) > 10);
await setup();
await gestureClick('[data-testid="category-card-automotive"]');
await page.waitForURL("**/categories/automotive", { timeout: 5000 }).catch(() => {});
check("Gesture: close hand on a category chip → category page", page.url().endsWith("/categories/automotive"), page.url());
await setup();
await page.waitForSelector(".viewer__canvas canvas");
let n0 = await productName();
await gestureClick('[data-testid^="product-tile-"] >> nth=3');
await nameChanged(n0);
let n1 = await productName();
check("Gesture: close hand on a product tile selects it", n0 !== n1, `${n0} → ${n1}`);
// swipe (fast horizontal hand movement, no pinch)
await page.evaluate(() => { __feed([__hand(0.3, 0.5, { open: false })], 12); for (let i = 0; i <= 6; i++) __feed([__hand(0.3 + i * 0.09, 0.5)], 1); __feed([__hand(0.84, 0.5)], 6); });
await nameChanged(n1);
const n2 = await productName();
check("Gesture: swipe changes product", n2 !== n1, `${n1} → ${n2}`);
// grab-rotate
const [vx, vy] = await centerOf(".viewer__canvas");
const states = await page.evaluate(([vx, vy]) => {
  const seen = new Set();
  const rec = () => seen.add(document.documentElement.dataset.gestureState);
  __feed([__hand(vx, vy)], 30); rec();
  __feed([__hand(vx, vy, { fist: true })], 14); rec();
  for (let i = 0; i < 15; i++) { __feed([__hand(vx + i * 0.01, vy, { fist: true })], 1); rec(); }
  __feed([__hand(vx + 0.15, vy)], 3);
  return [...seen, "final:" + document.documentElement.dataset.gestureState];
}, [vx, vy]);
check("Gesture: fist held + moved → GRABBING/ROTATING, opening ends it", states.includes("ROTATING") && ["final:POINTING", "final:HOVER"].includes(states.at(-1)), states.join(" → "));
// a short fist must not rotate
const shortP = await page.evaluate(([vx, vy]) => { const seen = new Set(); __feed([__hand(vx, vy)], 10); __feed([__hand(vx, vy, { fist: true })], 3); seen.add(document.documentElement.dataset.gestureState); __feed([__hand(vx, vy)], 3); return [...seen]; }, [vx, vy]);
check("Gesture: short fist does not start rotation", !shortP.includes("ROTATING") && !shortP.includes("GRABBING"), shortP.join(","));
// two-hand zoom
const zoomStates = await page.evaluate(() => {
  const seen = new Set();
  __feed([__hand(0.6, 0.5, { handedness: "Right" }), __hand(0.4, 0.5, { handedness: "Left" })], 10);
  for (let i = 0; i < 12; i++) { __feed([__hand(0.6 + i * 0.015, 0.5, { fist: true, handedness: "Right" }), __hand(0.4 - i * 0.015, 0.5, { fist: true, handedness: "Left" })], 1); seen.add(document.documentElement.dataset.gestureState); }
  __feed([__hand(0.78, 0.5)], 4);
  return [...seen, "final:" + document.documentElement.dataset.gestureState];
});
check("Gesture: two fists pulled apart → ZOOMING, ends on release", zoomStates.includes("ZOOMING") && zoomStates.at(-1) !== "final:ZOOMING", zoomStates.join(" → "));
// hand loss during grab
const lost = await page.evaluate(([vx, vy]) => {
  __feed([__hand(vx, vy)], 10); __feed([__hand(vx, vy, { fist: true })], 15);
  const during = document.documentElement.dataset.gestureState;
  __feed([], 12);
  return [during, document.documentElement.dataset.gestureState];
}, [vx, vy]);
check("Gesture: hand loss stops an active grab", lost[0] === "GRABBING" || lost[0] === "ROTATING" ? lost[1] === "HAND_LOST" : false, lost.join(" → "));
// add to cart by gesture
await setup();
const countBefore = Number(await page.locator('[data-testid="cart-count"]').innerText());
await gestureClick('[data-testid="add-to-cart"]');
await page.waitForTimeout(200);
const countAfter = Number(await page.locator('[data-testid="cart-count"]').innerText());
check("Gesture: close hand on Add to Cart adds to the shared cart", countAfter === countBefore + 1, `${countBefore} → ${countAfter}`);
await page.goto(base + "/cart", { waitUntil: "networkidle" });
const rows = await page.locator(".cart-row").count();
check("Cart page lists the added items", rows >= 2, `${rows} rows, total ${await page.locator('[data-testid="cart-total"]').innerText()}`);

// Real-hand cases: a hand closing slowly into a fist, a hand raised past the
// top of the screen, extra/duplicate hands, a pinch (no longer a click) and the ring / little finger (ignored).
await page.goto(base + "/", { waitUntil: "networkidle" });
await setup();
{
  const [sx, sy] = await centerOf('.main-nav a[href="/showroom"]');
  const r = await page.evaluate(([sx, sy]) => {
    const xs = [], ys = [];
    const off = __atelierGesture.on((e) => { if (e.type === "cursor" && e.visible) { xs.push(e.x); ys.push(e.y); } });
    __feed([__hand(sx, sy)], 25);
    xs.length = 0; ys.length = 0;
    // Closing very slowly (3 s): the fingertip travels ~0.16 of the frame, the cursor must not.
    for (let i = 1; i <= 90; i++) __feed([__hand(sx, sy, { curl: i / 90 })], 1);
    __feed([__hand(sx, sy, { fist: true })], 20);
    off();
    for (const c of [0.75, 0.5, 0.25]) __feed([__hand(sx, sy, { curl: c })], 1);
    __feed([__hand(sx, sy)], 4);
    return (Math.max(...ys) - Math.min(...ys)) * innerHeight;
  }, [sx, sy]);
  await page.waitForURL("**/showroom", { timeout: 5000 }).catch(() => {});
  check("Gesture: hand closing very slowly into a fist (3 s) on a menu item opens it, cursor stays put", page.url().endsWith("/showroom") && r < 16, `${page.url()}, cursor moved ${r.toFixed(1)} px while closing`);
}
await setup();
{
  const [sx] = await centerOf('.main-nav a[href="/how-it-works"]');
  await page.evaluate((sx) => { __feed([__hand(sx, -0.08)], 25); __realFist(sx, -0.08, 6); }, sx);
  await page.waitForURL("**/how-it-works", { timeout: 5000 }).catch(() => {});
  check("Gesture: hand raised past the top edge still presses the menu item", page.url().endsWith("/how-it-works"), page.url());
}
await setup();
{
  const res = await page.evaluate(() => {
    let count = -1;
    const off = __atelierGesture.on((e) => { if (e.type === "hands") count = e.count; });
    const xs = [];
    const cur = () => { const m = /translate3d\(([\d.]+)px/.exec(document.querySelector(".gesture-cursor").style.transform); return m ? Number(m[1]) : NaN; };
    // The visitor's hand, the same hand detected twice, and a small hand far behind (all labelled "Right").
    const frame = (dup) => [__hand(0.5, 0.5), ...(dup ? [__hand(0.5, 0.5, { shift: [0.01, 0.005], score: 0.8 })] : []), __hand(0.15, 0.4, { scale: 0.25 })];
    __feed([__hand(0.5, 0.5)], 20);
    for (let i = 0; i < 20; i++) { __feed(frame(i % 2 === 0), 1); xs.push(cur()); }
    off();
    return { count, spread: Math.max(...xs) - Math.min(...xs) };
  });
  check("Gesture: duplicate and far-away hands are ignored, cursor holds still", res.count === 1 && res.spread < 6, `hands ${res.count}, cursor spread ${res.spread.toFixed(1)} px`);
  await page.evaluate(() => __feed([], 15));
}
await page.goto(base + "/", { waitUntil: "networkidle" });
await setup();
{
  // Thumb + index pinch is no longer a click (the fist is).
  const [sx, sy] = await centerOf('.main-nav a[href="/about"]');
  const clicks = await page.evaluate(([sx, sy]) => {
    let n = 0;
    const off = __atelierGesture.on((e) => { if (e.type === "click" || e.type === "press") n++; });
    __feed([__hand(sx, sy)], 25);
    __feed([__hand(sx, sy, { pinch: true, bend: 1 })], 10);
    __feed([__hand(sx, sy)], 6);
    off();
    return n;
  }, [sx, sy]);
  await page.waitForTimeout(600);
  check("Gesture: thumb + index pinch does not click any more", clicks === 0 && new URL(page.url()).pathname === "/", `${clicks} clicks, ${page.url()}`);
  // Ring and little finger are ignored: pointing with them up still moves the cursor, a fist with them up still clicks.
  const r = await page.evaluate(([sx, sy]) => {
    const seen = new Set();
    const cur = () => Number(/translate3d\(([\d.]+)px/.exec(document.querySelector(".gesture-cursor").style.transform)?.[1]);
    __feed([__hand(0.2, 0.5, { ring: true })], 10);
    const x0 = cur();
    for (let i = 1; i <= 20; i++) { __feed([__hand(0.2 + i * 0.01, 0.5, { ring: true })], 1); seen.add(document.documentElement.dataset.gestureState); }
    const moved = cur() - x0;
    __feed([__hand(sx, sy, { ring: true })], 25);
    __realFist(sx, sy, 8, { ring: true });
    return { moved, states: [...seen] };
  }, [sx, sy]);
  await page.waitForURL("**/about", { timeout: 5000 }).catch(() => {});
  check("Gesture: ring and little finger are ignored (cursor moves, fist clicks)", r.moved > 200 && !r.states.includes("SCROLLING") && page.url().endsWith("/about"), `moved ${Math.round(r.moved)} px, ${r.states.join(",")}, ${page.url()}`);
}
// Mouse-like gestures: thumb + middle = Back, index + middle up/down = wheel, two index fingers = zoom.
await page.goto(base + "/", { waitUntil: "networkidle" });
await page.click('.main-nav a[href="/help"]');
await page.waitForURL("**/help");
await setup();
{
  // Pointing with the thumb tucked on the curled middle finger is just pointing: the cursor moves, nothing goes Back.
  const r = await page.evaluate(() => {
    let backs = 0;
    const off = __atelierGesture.on((e) => { if (e.type === "back") backs++; });
    const cur = () => Number(/translate3d\(([\d.]+)px/.exec(document.querySelector(".gesture-cursor").style.transform)?.[1]);
    __feed([__hand(0.3, 0.5, { restThumb: true })], 10);
    const x0 = cur();
    for (let i = 1; i <= 20; i++) __feed([__hand(0.3 + i * 0.01, 0.5, { restThumb: true })], 1);
    const x1 = cur();
    off();
    return { backs, moved: x1 - x0, path: location.pathname };
  });
  check("Gesture: pointing (thumb resting on the middle finger) moves the cursor and never goes Back", r.backs === 0 && r.moved > 200 && r.path === "/help", `backs ${r.backs}, moved ${Math.round(r.moved)} px, ${r.path}`);
}
await page.evaluate(() => { __feed([__hand(0.5, 0.5)], 10); __feed([__hand(0.5, 0.5, { middle: true })], 8); __feed([__hand(0.5, 0.5)], 6); });
await page.waitForURL((u) => !u.pathname.startsWith("/help"), { timeout: 5000 }).catch(() => {});
check("Gesture: thumb + middle finger goes Back", new URL(page.url()).pathname === "/", page.url());
await page.goto(base + "/help", { waitUntil: "networkidle" });
await setup();
{
  const res = await page.evaluate(() => {
    const seen = new Set();
    const y0 = window.scrollY;
    __feed([__hand(0.5, 0.25)], 10);
    __feed([__hand(0.5, 0.25, { two: true })], 5);
    for (let i = 1; i <= 16; i++) { __feed([__hand(0.5, 0.25 + i * 0.03, { two: true })], 1); seen.add(document.documentElement.dataset.gestureState); }
    const y1 = window.scrollY;
    for (let i = 15; i >= 0; i--) { __feed([__hand(0.5, 0.25 + i * 0.03, { two: true })], 1); }
    const y2 = window.scrollY;
    __feed([__hand(0.5, 0.25)], 4);
    return { y0, y1, y2, states: [...seen], final: document.documentElement.dataset.gestureState };
  });
  check("Gesture: index + middle finger down/up scrolls like a mouse wheel", res.states.includes("SCROLLING") && res.y1 > res.y0 + 150 && res.y2 < res.y1 - 100 && res.final !== "SCROLLING", `${res.y0} → ${res.y1} → ${res.y2} (${res.states.join(",")})`);
}
await page.goto(base + "/categories/automotive", { waitUntil: "networkidle" });
await setup();
await page.waitForSelector(".viewer__canvas canvas");
{
  const res = await page.evaluate(() => {
    const seen = new Set();
    let zoomIn = 0, zoomOut = 0;
    const off = __atelierGesture.on((e) => { if (e.type === "zoom") e.factor > 1 ? zoomIn++ : zoomOut++; });
    __feed([__hand(0.56, 0.5, { handedness: "Right" }), __hand(0.44, 0.5, { handedness: "Left" })], 6);
    for (let i = 0; i < 10; i++) { __feed([__hand(0.56 + i * 0.015, 0.5), __hand(0.44 - i * 0.015, 0.5)], 1); seen.add(document.documentElement.dataset.gestureState); }
    for (let i = 10; i >= 0; i--) { __feed([__hand(0.56 + i * 0.015, 0.5), __hand(0.44 - i * 0.015, 0.5)], 1); }
    __feed([__hand(0.56, 0.5)], 4);
    off();
    return { zoomIn, zoomOut, states: [...seen], final: document.documentElement.dataset.gestureState };
  });
  check("Gesture: two index fingers apart / together zoom in / out", res.states.includes("ZOOMING") && res.zoomIn > 3 && res.zoomOut > 3 && res.final !== "ZOOMING", `in ${res.zoomIn}, out ${res.zoomOut}, ${res.states.join(",")} → ${res.final}`);
}
await page.click('[data-testid="gesture-status"]');
await page.click('[data-testid="camera-preview-toggle"]');
check("Camera check panel opens from the gesture menu", await page.locator('[data-testid="camera-preview"]').isVisible());
await page.click('[data-testid="camera-preview-toggle"]');
await page.click('[data-testid="gesture-status"]');

// Picking a body colour turns Add to Cart (and the accent) into that colour.
await page.goto(base + "/categories/footwear", { waitUntil: "networkidle" });
await page.click('[data-testid="color-blue"]');
await page.waitForTimeout(1600);
const buyBg = await page.locator('[data-testid="add-to-cart"]').evaluate((el) => getComputedStyle(el).backgroundColor);
const near = (rgb, [r, g, b]) => { const m = rgb.match(/\d+/g)?.map(Number) ?? []; return Math.abs(m[0] - r) + Math.abs(m[1] - g) + Math.abs(m[2] - b) < 12; };
check("Picked colour recolours Add to Cart", near(buyBg, [47, 95, 191]), buyBg);

// 3D Showroom: the ring menu, a walkable space and the "Coming soon" pages.
await page.goto(base + "/showroom", { waitUntil: "networkidle" });
const spaces = await page.$$eval('[data-testid^="space-card-"]', (els) => els.map((e) => e.getAttribute("href")));
check("Showroom menu: University Rooms, Interior, Event, Show & Concert", JSON.stringify(spaces) === JSON.stringify(["/showroom/university-rooms", "/showroom/interior", "/showroom/event", "/showroom/concert"]) && (await page.locator(".sr-slot").count()) === 32, spaces.join(", "));
await page.click('[data-testid="space-card-university-rooms"]');
await page.waitForURL("**/showroom/university-rooms");
await page.waitForSelector('[data-testid="walk-view"][data-ready]', { timeout: 90000 }).catch(() => {});
const pose0 = await page.locator('[data-testid="walk-map"]').getAttribute("data-pose").catch(() => null);
await page.click('[data-testid="walk-forward"]');
await page.waitForTimeout(2500);
const pose1 = await page.locator('[data-testid="walk-map"]').getAttribute("data-pose").catch(() => null);
check("University Rooms: 3D space loads and the visitor walks", !!pose0 && !!pose1 && pose0 !== pose1, `${pose0} → ${pose1}`);
await page.click('[data-testid="walk-vr"]');
await page.waitForSelector('[data-testid="vr-card"]', { timeout: 5000 }).catch(() => {});
const vrState = await page.locator('[data-testid="walk-vr"]').getAttribute("data-vr");
check("Walk view: VR button opens the VR card (no headset here → setup help)", (await page.locator('[data-testid="vr-card"]').isVisible()) && vrState === "no", vrState ?? "");
await page.goto(base + "/showroom", { waitUntil: "networkidle" });
await page.click('[data-testid="showroom-vr"]');
await page.waitForURL("**/showroom/vr");
await page.waitForFunction(() => document.querySelector('[data-testid="vr-status"]')?.getAttribute("data-vr") !== "checking", null, { timeout: 5000 }).catch(() => {});
const vrLinks = await page.$$eval('[data-testid^="vr-space-"]', (els) => els.map((e) => e.getAttribute("href")));
check("Showroom menu → View in VR page lists the walkable spaces", JSON.stringify(vrLinks) === JSON.stringify(["/showroom/university-rooms?vr=1", "/showroom/interior?vr=1"]), vrLinks.join(", "));
const moved = await page.goto(base + "/showroom/museum", { waitUntil: "domcontentloaded" });
check("Old /showroom/museum link opens University Rooms", page.url().endsWith("/showroom/university-rooms") && moved?.ok(), page.url());
for (const s of ["event", "concert"]) {
  await page.goto(base + "/showroom/" + s, { waitUntil: "networkidle" });
  const label = await page.locator('[data-testid="coming-soon"] h1').getAttribute("aria-label");
  check(`/showroom/${s} says Coming soon`, label === "Coming soon" || label === "Тун удахгүй", label ?? "");
}

for (const p of ["/showroom", "/how-it-works", "/about", "/help"]) {
  const r = await page.goto(base + p);
  check(`${p} loads`, r.status() === 200);
}
check("No page errors / failed requests", errors.length === 0, errors.slice(0, 5).join(" | "));
console.log(`\n${results.filter((r) => r.ok).length}/${results.length} passed`);
await browser.close();
