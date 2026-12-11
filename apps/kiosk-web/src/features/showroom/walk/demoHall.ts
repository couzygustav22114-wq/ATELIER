import * as THREE from "three";

/**
 * Placeholder space shown until the owner's GLB scenes are added: a plain
 * gallery (University Rooms) or an empty room (Interior), built from boxes. It only
 * lets the walking work be tried; the page labels it as a placeholder.
 */
export function buildDemoHall(kind: "hall" | "interior", accent: string): THREE.Group {
  return kind === "hall" ? museum(accent) : interior(accent);
}

const std = (color: string, roughness = 0.85, metalness = 0) => new THREE.MeshStandardMaterial({ color, roughness, metalness });

/** Ceilings get a little glow of their own: lights above cannot reach their underside. */
const ceiling = (color: string) => new THREE.MeshStandardMaterial({ color, roughness: 0.95, emissive: color, emissiveIntensity: 0.32 });

function box(group: THREE.Group, mat: THREE.Material, w: number, h: number, d: number, x: number, y: number, z: number) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y + h / 2, z);
  group.add(m);
  return m;
}

/** Abstract colour-field painting (no real artwork). */
function paintingTexture(a: string, b: string, c: string, seed: number) {
  const cv = document.createElement("canvas");
  cv.width = 256;
  cv.height = 320;
  const g = cv.getContext("2d")!;
  g.fillStyle = a;
  g.fillRect(0, 0, 256, 320);
  const rnd = (n: number) => {
    const x = Math.sin(seed * 97.13 + n * 31.7) * 43758.5453;
    return x - Math.floor(x);
  };
  g.globalAlpha = 0.9;
  g.fillStyle = b;
  g.fillRect(24, 26 + rnd(1) * 20, 208, 120 + rnd(2) * 40);
  g.fillStyle = c;
  g.fillRect(24, 190 + rnd(3) * 10, 208, 100);
  g.globalAlpha = 0.25;
  g.fillStyle = "#ffffff";
  g.beginPath();
  g.arc(60 + rnd(4) * 140, 90 + rnd(5) * 140, 30 + rnd(6) * 40, 0, Math.PI * 2);
  g.fill();
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function frame(group: THREE.Group, w: number, h: number, x: number, y: number, z: number, rotY: number, tex: THREE.Texture) {
  const f = new THREE.Group();
  const border = std("#1c1a17", 0.5, 0.2);
  const t = 0.06;
  box(f, border, w + t * 2, t, 0.05, 0, -h / 2 - t, 0);
  box(f, border, w + t * 2, t, 0.05, 0, h / 2, 0);
  box(f, border, t, h + t * 2, 0.05, -w / 2 - t / 2, -h / 2 - t, 0);
  box(f, border, t, h + t * 2, 0.05, w / 2 + t / 2, -h / 2 - t, 0);
  const canvas = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9 }));
  canvas.position.z = 0.01;
  f.add(canvas);
  f.position.set(x, y, z);
  f.rotation.y = rotY;
  group.add(f);
}

function lightStrip(group: THREE.Group, w: number, d: number, x: number, y: number, z: number) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, 0.04, d), new THREE.MeshStandardMaterial({ color: "#ffffff", emissive: "#fff6e8", emissiveIntensity: 1.6 }));
  m.position.set(x, y, z);
  group.add(m);
}

function museum(accent: string) {
  const g = new THREE.Group();
  const W = 26, D = 16, H = 5.2;
  const wall = std("#f1eee8", 0.92);
  const floor = std("#cfc9bf", 0.42);
  box(g, floor, W, 0.1, D, 0, -0.1, 0);
  box(g, ceiling("#e7e3dc"), W, 0.1, D, 0, H, 0);
  // Outer walls
  box(g, wall, W, H, 0.3, 0, 0, -D / 2);
  box(g, wall, W, H, 0.3, 0, 0, D / 2);
  box(g, wall, 0.3, H, D, -W / 2, 0, 0);
  box(g, wall, 0.3, H, D, W / 2, 0, 0);
  // Two free-standing partitions make three bays.
  box(g, wall, 0.24, 3.6, 7, -4.3, 0, -1.2);
  box(g, wall, 0.24, 3.6, 7, 4.3, 0, 1.2);
  // Skirting in the space colour
  const skirt = std(accent, 0.6);
  box(g, skirt, W - 0.4, 0.08, 0.04, 0, 0, -D / 2 + 0.17);
  box(g, skirt, W - 0.4, 0.08, 0.04, 0, 0, D / 2 - 0.17);
  // Paintings on the long walls and partitions
  const palettes = [
    ["#2b2a33", "#c9a46a", "#8c3b2e"],
    ["#e8e0d0", "#38506b", "#d9b66f"],
    ["#1f3a33", "#a7c4b5", "#e7d3a8"],
    ["#5a2232", "#e0a96d", "#2d2a26"],
    ["#d7d2c8", "#8a6f4d", "#3e5c4f"],
  ];
  let n = 0;
  const art = () => {
    const p = palettes[n % palettes.length];
    return paintingTexture(p[0], p[1], p[2], ++n);
  };
  for (const x of [-9.5, -6, 0, 6, 9.5]) frame(g, 1.6, 2, x, 1.65 + 1, -D / 2 + 0.17, 0, art());
  for (const x of [-9.5, -2, 2, 9.5]) frame(g, 1.6, 2, x, 1.65 + 1, D / 2 - 0.17, Math.PI, art());
  frame(g, 1.4, 1.8, -4.17, 2.6, -1.2, Math.PI / 2, art());
  frame(g, 1.4, 1.8, 4.17, 2.6, 1.2, -Math.PI / 2, art());
  frame(g, 2.2, 1.6, -W / 2 + 0.17, 2.6, 0, Math.PI / 2, art());
  frame(g, 2.2, 1.6, W / 2 - 0.17, 2.6, 0, -Math.PI / 2, art());
  // Plinths with abstract forms
  const plinth = std("#fbfaf7", 0.7);
  const forms: [THREE.BufferGeometry, THREE.Material, number, number][] = [
    [new THREE.TorusKnotGeometry(0.24, 0.08, 160, 20), std("#b5874a", 0.28, 1), -8.5, 3.5],
    [new THREE.IcosahedronGeometry(0.32, 0), std("#d9b66f", 0.22, 1), 0, -4.2],
    [new THREE.SphereGeometry(0.3, 48, 32), std("#efe9df", 0.35), 0, 4.2],
    [new THREE.TorusGeometry(0.28, 0.07, 24, 80), std("#7a8f86", 0.3, 1), 8.5, -3.5],
  ];
  for (const [geo, mat, x, z] of forms) {
    box(g, plinth, 0.7, 1, 0.7, x, 0, z);
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, 1.42, z);
    m.rotation.set(0.3, 0.6, 0);
    g.add(m);
  }
  // Benches
  const bench = std("#3a332b", 0.6);
  box(g, bench, 2.4, 0.42, 0.6, -8.5, 0, -2);
  box(g, bench, 2.4, 0.42, 0.6, 8.5, 0, 2);
  for (const x of [-9, -3, 3, 9]) lightStrip(g, 4, 0.18, x, H - 0.05, -3.5);
  for (const x of [-9, -3, 3, 9]) lightStrip(g, 4, 0.18, x, H - 0.05, 3.5);
  return g;
}

function interior(accent: string) {
  const g = new THREE.Group();
  const W = 14, D = 10, H = 3.2;
  const wall = std("#efe7dc", 0.95);
  const oak = std("#a9825a", 0.55);
  box(g, oak, W, 0.1, D, 0, -0.1, 0);
  box(g, ceiling("#f4efe8"), W, 0.1, D, 0, H, 0);
  box(g, wall, W, H, 0.25, 0, 0, D / 2);
  box(g, wall, 0.25, H, D, -W / 2, 0, 0);
  box(g, wall, 0.25, H, D, W / 2, 0, 0);
  // Window wall: piers between tall daylight openings
  const daylight = new THREE.MeshStandardMaterial({ color: "#ffffff", emissive: "#eef5ff", emissiveIntensity: 1.35 });
  for (const x of [-6.2, -2.1, 2.1, 6.2]) box(g, wall, 1.6, H, 0.25, x, 0, -D / 2);
  box(g, wall, W, 0.5, 0.25, 0, H - 0.5, -D / 2);
  box(g, wall, W, 0.4, 0.25, 0, 0, -D / 2);
  for (const x of [-4.15, 0, 4.15]) box(g, daylight, 2.5, H - 0.9, 0.05, x, 0.4, -D / 2 - 0.05);
  // An L-shaped partition and a column split the room into zones.
  box(g, wall, 0.2, H, 4, 2.6, 0, 2.4);
  box(g, wall, 3, H, 0.2, 4, 0, 0.5);
  const col = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, H, 40), std("#e2d8c9", 0.8));
  col.position.set(-2.4, H / 2, 0.4);
  g.add(col);
  // A rug (flat, walkable) and a built-in bench in the space colour.
  box(g, std(accent, 0.95), 4, 0.012, 2.6, -3.8, 0, 2.2);
  box(g, std("#d9cdbb", 0.8), 3.2, 0.42, 0.55, -3.8, 0, D / 2 - 0.4);
  box(g, std("#2d2a26", 0.5), 0.9, 0.04, 0.9, -3.8, 0, 2.2);
  lightStrip(g, 0.12, 6, -3.5, H - 0.04, 1.5);
  lightStrip(g, 0.12, 4, 4.5, H - 0.04, 2.8);
  return g;
}
