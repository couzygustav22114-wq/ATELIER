import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import type { ProceduralKind } from "@/types/catalog";
import { mat } from "../materials/materials";

/*
 * Procedural DEMO models. They are stylised stand-ins built from primitives so
 * the viewer works before real product GLB files exist. They are NOT accurate
 * representations of the products, and the UI labels them as demo models.
 * Real models replace them through the asset registry (features/catalog/assets.ts).
 */

type Builder = (color: string, accent: string) => THREE.Object3D;

const V2 = (x: number, y: number) => new THREE.Vector2(x, y);
const mesh = (g: THREE.BufferGeometry, m: THREE.Material, pos?: [number, number, number], rot?: [number, number, number]) => {
  const o = new THREE.Mesh(g, m);
  if (pos) o.position.set(...pos);
  if (rot) o.rotation.set(...rot);
  o.castShadow = true;
  o.receiveShadow = true;
  return o;
};
const group = (...children: THREE.Object3D[]) => {
  const g = new THREE.Group();
  children.forEach((c) => g.add(c));
  return g;
};
const lathe = (pts: [number, number][], segments = 64) => new THREE.LatheGeometry(pts.map(([x, y]) => V2(x, y)), segments);
const extrude = (shape: THREE.Shape, depth: number, bevel = 0.04) =>
  new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 4, curveSegments: 24 }).center();

// ───────────── Jewelry ─────────────
const ring: Builder = (c) => {
  const band = mesh(new THREE.TorusGeometry(0.8, 0.09, 32, 128), mat.metal(c), [0, 0, 0]);
  const setting = mesh(new THREE.CylinderGeometry(0.12, 0.08, 0.22, 24), mat.metal(c), [0, 0.92, 0]);
  const prongs = group(
    ...[0, 1, 2, 3].map((i) => {
      const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
      return mesh(new THREE.CylinderGeometry(0.018, 0.022, 0.32, 8), mat.metal(c), [Math.cos(a) * 0.15, 1.08, Math.sin(a) * 0.15], [Math.sin(a) * 0.3, 0, -Math.cos(a) * 0.3]);
    }),
  );
  const stone = mesh(new THREE.OctahedronGeometry(0.24, 0), mat.gem(), [0, 1.2, 0]);
  stone.scale.set(1, 0.85, 1);
  return group(band, setting, prongs, stone);
};

const necklace: Builder = (c) => {
  const curve = new THREE.CatmullRomCurve3(
    Array.from({ length: 24 }, (_, i) => {
      const a = (i / 24) * Math.PI * 2;
      return new THREE.Vector3(Math.sin(a) * 1.1, Math.cos(a) * 1.3 + 0.2, Math.sin(a * 2) * 0.05);
    }),
    true,
  );
  const chain = mesh(new THREE.TubeGeometry(curve, 240, 0.022, 8, true), mat.metal(c, 0.25));
  const drop = mesh(new THREE.SphereGeometry(0.2, 48, 32), mat.metal(c, 0.08), [0, -1.32, 0]);
  drop.scale.set(1, 1.45, 0.6);
  const bail = mesh(new THREE.TorusGeometry(0.06, 0.018, 12, 32), mat.metal(c), [0, -1.06, 0]);
  return group(chain, drop, bail);
};

const bracelet: Builder = (c) => {
  const g = new THREE.Group();
  const n = 40;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const link = mesh(new RoundedBoxGeometry(0.13, 0.1, 0.16, 2, 0.02), mat.metal(c), [Math.cos(a) * 0.9, 0, Math.sin(a) * 0.9], [0, -a, 0]);
    const stone = mesh(new THREE.OctahedronGeometry(0.05, 0), mat.gem(), [Math.cos(a) * 0.98, 0, Math.sin(a) * 0.98]);
    g.add(link, stone);
  }
  g.rotation.x = 0.5;
  return g;
};

const earrings: Builder = (c) => {
  const one = (x: number) => {
    const hook = mesh(new THREE.TorusGeometry(0.18, 0.018, 12, 48, Math.PI * 1.3), mat.metal("#D4AF37"), [x, 0.55, 0], [0, 0, -Math.PI * 0.15]);
    const pin = mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.3, 8), mat.metal("#D4AF37"), [x, 0.25, 0]);
    const pearl = mesh(new THREE.SphereGeometry(0.28, 48, 32), new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.18, iridescence: 0.8, iridescenceIOR: 1.6, clearcoat: 1 }), [x, -0.1, 0]);
    return group(hook, pin, pearl);
  };
  return group(one(-0.45), one(0.45));
};

const watch: Builder = (c) => {
  const steel = mat.metal("#C9CDD1", 0.22);
  const caseM = mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.2, 64), steel, [0, 0, 0], [Math.PI / 2, 0, 0]);
  const bezel = mesh(new THREE.TorusGeometry(0.6, 0.04, 16, 64), steel, [0, 0, 0.1]);
  const dial = mesh(new THREE.CircleGeometry(0.56, 64), new THREE.MeshPhysicalMaterial({ color: c, metalness: 0.6, roughness: 0.3 }), [0, 0, 0.102]);
  const crystal = mesh(new THREE.CircleGeometry(0.58, 64), mat.glass("#ffffff", 0.2), [0, 0, 0.12]);
  const hands = group(
    mesh(new THREE.BoxGeometry(0.03, 0.38, 0.01), steel, [0.06, 0.15, 0.11], [0, 0, -0.4]),
    mesh(new THREE.BoxGeometry(0.03, 0.28, 0.01), steel, [-0.1, 0.08, 0.112], [0, 0, 0.9]),
  );
  const indices = group(
    ...Array.from({ length: 12 }, (_, i) => {
      const a = (i / 12) * Math.PI * 2;
      return mesh(new THREE.BoxGeometry(0.03, 0.09, 0.01), steel, [Math.sin(a) * 0.46, Math.cos(a) * 0.46, 0.105], [0, 0, -a]);
    }),
  );
  const crown = mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.1, 16), steel, [0.68, 0, 0], [0, 0, Math.PI / 2]);
  const strap = (y: number) => mesh(new RoundedBoxGeometry(0.5, 0.9, 0.06, 2, 0.03), mat.leather("#3B2A1E"), [0, y, -0.04]);
  return group(caseM, bezel, dial, crystal, hands, indices, crown, strap(1.05), strap(-1.05));
};

// ───────────── Automotive ─────────────
const wheelMesh = (rimColor: string, r = 0.36) => {
  const tyre = mesh(new THREE.TorusGeometry(r, r * 0.38, 20, 48), mat.rubber());
  const rim = mesh(new THREE.CylinderGeometry(r * 0.75, r * 0.75, r * 0.5, 32), mat.metal(rimColor, 0.3), [0, 0, 0], [Math.PI / 2, 0, 0]);
  const spokes = group(
    ...Array.from({ length: 5 }, (_, i) => mesh(new THREE.BoxGeometry(r * 0.16, r * 1.4, r * 0.1), mat.metal(rimColor, 0.25), [0, 0, r * 0.26], [0, 0, (i / 5) * Math.PI * 2])),
  );
  return group(tyre, rim, spokes);
};

const carBody = (c: string, accent: string, profile: [number, number][], width: number, cabin: [number, number][], wheelR: number, wheelX: number, ride: number) => {
  const bodyShape = new THREE.Shape(profile.map(([x, y]) => V2(x, y)));
  const body = mesh(extrude(bodyShape, width, 0.08), mat.paint(c));
  const cabinShape = new THREE.Shape(cabin.map(([x, y]) => V2(x, y)));
  const glass = mesh(extrude(cabinShape, width * 0.82, 0.05), new THREE.MeshPhysicalMaterial({ color: "#0b1410", metalness: 0.2, roughness: 0.05, clearcoat: 1 }));
  const cabinBox = new THREE.Box3().setFromObject(glass);
  const bodyBox = new THREE.Box3().setFromObject(body);
  glass.position.y = bodyBox.max.y - 0.02 + (cabinBox.max.y - cabinBox.min.y) / 2 - 0.05;
  glass.position.x = (cabin[0][0] + cabin[2][0]) / 2 - (profile[0][0] + profile[2][0]) / 2;
  const wheels = group(
    ...[-1, 1].flatMap((sx) =>
      [-1, 1].map((sz) => {
        const w = wheelMesh("#C9CED2", wheelR);
        w.position.set(sx * wheelX, -ride, sz * (width / 2 + 0.02));
        return w;
      }),
    ),
  );
  const lightBar = mesh(new THREE.BoxGeometry(0.04, 0.05, width * 0.8), mat.emissive(accent, 2), [bodyBox.max.x + 0.01, bodyBox.max.y - 0.18, 0]);
  const tail = mesh(new THREE.BoxGeometry(0.04, 0.05, width * 0.86), mat.emissive("#ff2a2a", 1.5), [bodyBox.min.x - 0.01, bodyBox.max.y - 0.14, 0]);
  return group(body, glass, wheels, lightBar, tail);
};

const carSport: Builder = (c, a) =>
  carBody(c, a, [[-2.1, -0.2], [2.2, -0.2], [2.25, 0.12], [1.2, 0.38], [-1.8, 0.42], [-2.15, 0.25]], 1.7, [[-1.2, 0], [0.9, 0], [0.2, 0.42], [-0.8, 0.4]], 0.36, 1.35, 0.18);
const carEv: Builder = (c, a) =>
  carBody(c, a, [[-2.2, -0.2], [2.2, -0.2], [2.3, 0.1], [1.4, 0.42], [-2.0, 0.45], [-2.25, 0.25]], 1.75, [[-1.6, 0], [1.2, 0], [0.3, 0.55], [-1.1, 0.5]], 0.36, 1.4, 0.18);
const carSuv: Builder = (c, a) =>
  carBody(c, a, [[-2.0, -0.25], [2.0, -0.25], [2.1, 0.3], [1.5, 0.6], [-2.0, 0.62], [-2.08, 0.2]], 1.85, [[-1.85, 0], [1.25, 0], [0.85, 0.62], [-1.8, 0.62]], 0.44, 1.3, 0.3);

const wheel: Builder = (c) => {
  const w = wheelMesh(c, 0.9);
  w.rotation.y = 0.5;
  return w;
};

const charger: Builder = (c, a) => {
  const body = mesh(new RoundedBoxGeometry(1.1, 1.6, 0.35, 6, 0.18), mat.plastic(c, 0.35));
  const panel = mesh(new RoundedBoxGeometry(0.8, 0.5, 0.04, 4, 0.08), mat.plastic("#111", 0.2), [0, 0.35, 0.18]);
  const led = mesh(new THREE.TorusGeometry(0.14, 0.02, 12, 48), mat.emissive(a, 2), [0, -0.25, 0.18]);
  const cablePath = new THREE.CatmullRomCurve3([new THREE.Vector3(0, -0.8, 0), new THREE.Vector3(0.1, -1.2, 0.2), new THREE.Vector3(0.8, -1.3, 0.4), new THREE.Vector3(0.9, -0.6, 0.35)]);
  const cable = mesh(new THREE.TubeGeometry(cablePath, 64, 0.045, 10), mat.rubber("#222"));
  const plug = mesh(new RoundedBoxGeometry(0.2, 0.35, 0.2, 3, 0.06), mat.plastic("#222"), [0.9, -0.45, 0.35]);
  return group(body, panel, led, cable, plug);
};

// ───────────── Food ─────────────
const apple: Builder = (c) => {
  const body = mesh(lathe([[0, -0.85], [0.45, -0.88], [0.85, -0.5], [0.95, 0.05], [0.8, 0.55], [0.4, 0.72], [0.12, 0.6], [0, 0.55]]), mat.skin(c));
  const stem = mesh(new THREE.CylinderGeometry(0.03, 0.04, 0.4, 8), mat.matte("#5A3A22"), [0.03, 0.75, 0], [0, 0, -0.2]);
  const leafShape = new THREE.Shape();
  leafShape.moveTo(0, 0);
  leafShape.quadraticCurveTo(0.2, 0.15, 0.45, 0);
  leafShape.quadraticCurveTo(0.2, -0.15, 0, 0);
  const leaf = mesh(new THREE.ShapeGeometry(leafShape), new THREE.MeshStandardMaterial({ color: "#4E9A2E", side: THREE.DoubleSide, roughness: 0.6 }), [0.08, 0.88, 0], [0.3, 0, 0.4]);
  return group(body, stem, leaf);
};

const orange: Builder = (c) => {
  const g = new THREE.Group();
  const geo = new THREE.IcosahedronGeometry(0.55, 6);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const v = new THREE.Vector3().fromBufferAttribute(pos, i);
    v.multiplyScalar(1 + (Math.sin(v.x * 40) * Math.sin(v.y * 40) * Math.sin(v.z * 40)) * 0.008);
    pos.setXYZ(i, v.x, v.y, v.z);
  }
  geo.computeVertexNormals();
  const spots: [number, number, number][] = [[0, 0, 0], [1.05, -0.1, 0.2], [-0.9, -0.15, 0.4], [0.3, 0.05, -0.95], [-0.45, 0.75, -0.3]];
  spots.forEach((p, i) => {
    const m = mesh(geo, mat.skin(i % 2 ? c : new THREE.Color(c).offsetHSL(0.02, 0, 0.04).getStyle()), p);
    m.scale.setScalar(i === 4 ? 0.8 : 1);
    g.add(m);
  });
  const box = mesh(new THREE.BoxGeometry(3, 0.5, 2.2), mat.matte("#C8A97A"), [0, -0.6, -0.1]);
  return group(g, box);
};

const waterPack: Builder = (c) => {
  const bottle = lathe([[0, -1], [0.3, -1], [0.33, -0.9], [0.33, 0.3], [0.2, 0.62], [0.12, 0.72], [0.12, 0.85], [0, 0.85]]);
  const g = new THREE.Group();
  for (let i = 0; i < 6; i++) {
    const x = (i % 3) * 0.7 - 0.7;
    const z = Math.floor(i / 3) * 0.7 - 0.35;
    g.add(mesh(bottle, mat.glass(c, 0.9), [x, 0, z]));
    g.add(mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.12, 16), mat.plastic("#2D6CDF"), [x, 0.9, z]));
    g.add(mesh(new THREE.CylinderGeometry(0.335, 0.335, 0.4, 32, 1, true), mat.plastic("#FFFFFF", 0.6), [x, -0.3, z]));
  }
  return g;
};

const honeyJar: Builder = (c) => {
  const jar = mesh(lathe([[0, -0.9], [0.6, -0.9], [0.7, -0.7], [0.7, 0.5], [0.55, 0.7], [0, 0.7]]), mat.glass("#ffffff", 0.35));
  const honey = mesh(lathe([[0, -0.86], [0.58, -0.86], [0.66, -0.68], [0.66, 0.35], [0, 0.35]]), new THREE.MeshPhysicalMaterial({ color: c, transmission: 0.6, roughness: 0.1, thickness: 1, ior: 1.5 }));
  const lid = mesh(new THREE.CylinderGeometry(0.6, 0.6, 0.25, 48), mat.metal("#C9A45C", 0.4), [0, 0.82, 0]);
  const label = mesh(new THREE.CylinderGeometry(0.705, 0.705, 0.55, 48, 1, true), mat.matte("#F4EEDF"), [0, -0.1, 0]);
  return group(honey, jar, lid, label);
};

const coffeeBag: Builder = (c, a) => {
  const shape = new THREE.Shape([V2(-0.7, -1), V2(0.7, -1), V2(0.75, 0.9), V2(-0.75, 0.9)]);
  const bag = mesh(extrude(shape, 0.45, 0.12), mat.matte(c, 0.7));
  const fold = mesh(new THREE.BoxGeometry(1.5, 0.12, 0.2), mat.matte(c, 0.7), [0, 1.05, 0]);
  const label = mesh(new THREE.PlaneGeometry(0.9, 0.7), mat.matte("#F4EEDF"), [0, -0.1, 0.36]);
  const valve = mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.04, 24), mat.plastic(a), [0, 0.45, 0.35], [Math.PI / 2, 0, 0]);
  return group(bag, fold, label, valve);
};

// ───────────── Fashion ─────────────
const garmentShape = (pts: [number, number][]) => new THREE.Shape(pts.map(([x, y]) => V2(x, y)));

const tshirt: Builder = (c) => {
  const s = garmentShape([[-0.75, -1.1], [0.75, -1.1], [0.75, 0.45], [1.25, 0.15], [1.45, 0.55], [0.75, 1.05], [0.3, 1.1], [0, 0.95], [-0.3, 1.1], [-0.75, 1.05], [-1.45, 0.55], [-1.25, 0.15], [-0.75, 0.45]]);
  const body = mesh(extrude(s, 0.22, 0.08), mat.fabric(c));
  const collar = mesh(new THREE.TorusGeometry(0.31, 0.04, 12, 48, Math.PI), mat.fabric(new THREE.Color(c).offsetHSL(0, 0, -0.06).getStyle()), [0, 1.04, 0.05], [0, 0, Math.PI]);
  return group(body, collar);
};

const coat: Builder = (c) => {
  const s = garmentShape([[-0.85, -1.7], [0.85, -1.7], [0.8, 0.6], [1.2, 0.3], [1.35, -0.9], [1.6, -0.85], [1.45, 0.75], [0.8, 1.2], [0.25, 1.3], [0, 0.6], [-0.25, 1.3], [-0.8, 1.2], [-1.45, 0.75], [-1.6, -0.85], [-1.35, -0.9], [-1.2, 0.3], [-0.8, 0.6]]);
  const body = mesh(extrude(s, 0.32, 0.1), mat.fabric(c));
  const darker = new THREE.Color(c).offsetHSL(0, 0, -0.08).getStyle();
  const lapelL = mesh(new THREE.BoxGeometry(0.25, 0.9, 0.05), mat.fabric(darker), [-0.18, 0.75, 0.24], [0, 0, -0.35]);
  const lapelR = mesh(new THREE.BoxGeometry(0.25, 0.9, 0.05), mat.fabric(darker), [0.18, 0.75, 0.24], [0, 0, 0.35]);
  const buttons = group(...[0.1, -0.35, -0.8].map((y) => mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.04, 20), mat.plastic("#2a1d14", 0.3), [0.12, y, 0.25], [Math.PI / 2, 0, 0])));
  return group(body, lapelL, lapelR, buttons);
};

const dress: Builder = (c) => {
  const skirt = mesh(lathe([[0.32, 0.2], [0.45, -0.2], [0.8, -1.0], [1.05, -1.6], [0, -1.6]], 72), new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.9, sheen: 1, side: THREE.DoubleSide }));
  const pos = skirt.geometry.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i), y = pos.getY(i);
    const a = Math.atan2(z, x);
    const k = 1 + Math.sin(a * 10) * 0.05 * Math.max(0, -y);
    pos.setXYZ(i, x * k, y, z * k);
  }
  skirt.geometry.computeVertexNormals();
  const bodice = mesh(lathe([[0.32, 0.2], [0.3, 0.6], [0.38, 1.0], [0.3, 1.15], [0, 1.15]]), mat.fabric(c));
  const strapL = mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.35, 8), mat.fabric(c), [-0.2, 1.3, 0]);
  const strapR = mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.35, 8), mat.fabric(c), [0.2, 1.3, 0]);
  return group(skirt, bodice, strapL, strapR);
};

const tote: Builder = (c) => {
  const s = garmentShape([[-0.95, -0.8], [0.95, -0.8], [1.1, 0.75], [-1.1, 0.75]]);
  const bag = mesh(extrude(s, 0.45, 0.05), mat.leather(c));
  const handle = (x: number) => mesh(new THREE.TorusGeometry(0.32, 0.035, 12, 48, Math.PI), mat.leather(c), [x, 0.8, 0]);
  const stitching = mesh(new THREE.BoxGeometry(2.0, 0.02, 0.01), mat.matte("#EFE6D2"), [0, 0.6, 0.29]);
  return group(bag, handle(-0.45), handle(0.45), stitching);
};

const hat: Builder = (c) => {
  const crown = mesh(lathe([[0.62, 0], [0.64, 0.4], [0.58, 0.72], [0.3, 0.82], [0.0, 0.76]]), mat.fabric(c));
  const brim = mesh(lathe([[0.6, 0.02], [1.25, -0.02], [1.32, 0.05], [0.6, 0.04]], 96), mat.fabric(c));
  const band = mesh(new THREE.CylinderGeometry(0.645, 0.635, 0.14, 64, 1, true), mat.matte("#1a1a1a", 0.5), [0, 0.1, 0]);
  return group(crown, brim, band);
};

// ───────────── Footwear ─────────────
const shoe = (upperColor: string, soleColor: string, opts: { high?: number; toe?: number; sport?: boolean; formal?: boolean; accent?: string }) => {
  const h = opts.high ?? 0;
  const sole = mesh(new RoundedBoxGeometry(2.4, opts.sport ? 0.32 : 0.18, 0.9, 4, 0.12), opts.sport ? mat.plastic(soleColor, 0.6) : mat.rubber(soleColor), [0, 0, 0]);
  const upperShape = new THREE.Shape();
  upperShape.moveTo(-1.15, 0.1);
  upperShape.lineTo(1.15, 0.1);
  upperShape.quadraticCurveTo(1.25, 0.45 + (opts.toe ?? 0), 0.55, 0.62);
  upperShape.lineTo(-0.3, 0.75 + h * 0.4);
  upperShape.lineTo(-0.85, 0.85 + h);
  upperShape.quadraticCurveTo(-1.2, 0.8 + h, -1.15, 0.1);
  const upper = mesh(extrude(upperShape, 0.72, 0.12), opts.formal ? mat.leather(upperColor) : mat.fabric(upperColor));
  upper.position.y = 0.48 + h / 2;
  const parts: THREE.Object3D[] = [sole, upper];
  if (opts.accent) {
    const swoosh = mesh(new THREE.TorusGeometry(0.5, 0.05, 8, 48, Math.PI * 0.8), mat.plastic(opts.accent, 0.3), [0.1, 0.45, 0.47], [0, 0, Math.PI * 1.1]);
    const other = swoosh.clone();
    other.position.z = -0.47;
    parts.push(swoosh, other);
  }
  // laces
  for (let i = 0; i < (opts.formal ? 3 : 5); i++) {
    parts.push(mesh(new THREE.BoxGeometry(0.06, 0.03, 0.5), mat.matte(opts.formal ? "#111" : "#F4F4F2"), [0.35 - i * 0.18, 0.95 - i * 0.03 + (opts.formal ? -0.1 : 0) + h * 0.1, 0], [0, 0, 0.5]));
  }
  if (opts.sport) {
    for (let i = 0; i < 8; i++) parts.push(mesh(new THREE.BoxGeometry(0.12, 0.06, 0.8), mat.rubber("#111"), [-1.0 + i * 0.28, -0.17, 0]));
  }
  return group(...parts);
};

const sneaker: Builder = (c, a) => shoe(c, "#F4F4F2", { sport: true, accent: a });
const runner: Builder = (c) => shoe(c, "#F4F4F2", { sport: true, toe: -0.05, accent: "#0E2A1A" });
const court: Builder = (c) => shoe(c, "#F1EEE6", { toe: 0.05, accent: "#A7F000" });
const boot: Builder = (c) => shoe(c, "#2a2a2a", { high: 0.9, sport: true, formal: true });
const oxford: Builder = (c) => shoe(c, "#2a1a10", { formal: true, toe: -0.1 });

// ───────────── Lifestyle ─────────────
const headphones: Builder = (c, a) => {
  const bandCurve = new THREE.CatmullRomCurve3(Array.from({ length: 20 }, (_, i) => {
    const t = (i / 19) * Math.PI;
    return new THREE.Vector3(Math.cos(t) * 0.95, Math.sin(t) * 1.05, 0);
  }));
  const band = mesh(new THREE.TubeGeometry(bandCurve, 64, 0.07, 16), mat.plastic(c, 0.35));
  const cup = (x: number) =>
    group(
      mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.28, 48), mat.plastic(c, 0.3), [x, -0.1, 0], [0, 0, Math.PI / 2]),
      mesh(new THREE.TorusGeometry(0.38, 0.09, 16, 48), mat.leather("#1a1a1a"), [x - Math.sign(x) * 0.17, -0.1, 0], [0, Math.PI / 2, 0]),
      mesh(new THREE.TorusGeometry(0.46, 0.015, 8, 64), mat.emissive(a, 0.8), [x + Math.sign(x) * 0.14, -0.1, 0], [0, Math.PI / 2, 0]),
    );
  return group(band, cup(-0.95), cup(0.95));
};

const speaker: Builder = (c, a) => {
  const orb = mesh(new THREE.SphereGeometry(0.95, 64, 48, 0, Math.PI * 2, 0.25, Math.PI - 0.25), mat.fabric(c));
  const top = mesh(new THREE.CylinderGeometry(0.24, 0.3, 0.06, 48), mat.plastic("#111", 0.3), [0, 0.93, 0]);
  const ringLed = mesh(new THREE.TorusGeometry(0.26, 0.02, 12, 64), mat.emissive(a, 2), [0, 0.96, 0], [Math.PI / 2, 0, 0]);
  const base = mesh(new THREE.CylinderGeometry(0.4, 0.45, 0.1, 48), mat.plastic("#222", 0.5), [0, -0.95, 0]);
  return group(orb, top, ringLed, base);
};

const lamp: Builder = (c, a) => {
  const base = mesh(new THREE.CylinderGeometry(0.5, 0.55, 0.12, 48), mat.plastic(c, 0.3), [0, -1.2, 0]);
  const arm1 = mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.4, 16), mat.metal("#C9CDD1", 0.3), [0.25, -0.55, 0], [0, 0, -0.35]);
  const joint = mesh(new THREE.SphereGeometry(0.08, 24, 16), mat.metal("#C9CDD1", 0.3), [0.5, 0.1, 0]);
  const arm2 = mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.2, 16), mat.metal("#C9CDD1", 0.3), [0.05, 0.4, 0], [0, 0, 1.0]);
  const head = mesh(new THREE.CylinderGeometry(0.12, 0.38, 0.4, 48, 1, true), new THREE.MeshStandardMaterial({ color: c, roughness: 0.4, side: THREE.DoubleSide }), [-0.45, 0.55, 0], [0, 0, 0.5]);
  const bulb = mesh(new THREE.CircleGeometry(0.34, 48), mat.emissive("#FFF3D6", 2.5), [-0.52, 0.44, 0], [Math.PI / 2 + 0.5, 0, 0]);
  bulb.rotation.set(0, 0, 0);
  bulb.lookAt(-1, -1.5, 0);
  const touch = mesh(new THREE.TorusGeometry(0.1, 0.015, 8, 32), mat.emissive(a, 1.5), [0, -1.13, 0.3], [Math.PI / 2, 0, 0]);
  return group(base, arm1, joint, arm2, head, bulb, touch);
};

const mug: Builder = (c, a) => {
  const body = mesh(lathe([[0, -0.8], [0.62, -0.8], [0.66, -0.7], [0.66, 0.75], [0.6, 0.75], [0.6, -0.65], [0, -0.65]]), mat.plastic(c, 0.25));
  const handle = mesh(new THREE.TorusGeometry(0.33, 0.07, 16, 48, Math.PI), mat.plastic(c, 0.25), [0.66, 0, 0], [0, 0, -Math.PI / 2]);
  const coffee = mesh(new THREE.CircleGeometry(0.6, 48), mat.matte("#3b2416", 0.2), [0, 0.6, 0], [-Math.PI / 2, 0, 0]);
  const led = mesh(new THREE.CircleGeometry(0.04, 16), mat.emissive(a, 2), [0, -0.6, 0.665]);
  const coaster = mesh(new THREE.CylinderGeometry(0.85, 0.85, 0.08, 48), mat.plastic("#1b1b1b", 0.4), [0, -0.86, 0]);
  return group(body, handle, coffee, led, coaster);
};

const smartwatch: Builder = (c, a) => {
  const body = mesh(new RoundedBoxGeometry(0.9, 1.05, 0.25, 6, 0.2), mat.metal("#3A3F44", 0.3));
  const screen = mesh(new RoundedBoxGeometry(0.78, 0.92, 0.02, 4, 0.16), new THREE.MeshStandardMaterial({ color: "#050505", roughness: 0.1 }), [0, 0, 0.13]);
  const ring1 = mesh(new THREE.TorusGeometry(0.26, 0.035, 12, 64, Math.PI * 1.5), mat.emissive(a, 2), [0, 0.05, 0.145]);
  const ring2 = mesh(new THREE.TorusGeometry(0.18, 0.03, 12, 64, Math.PI), mat.emissive("#A7F000", 1.6), [0, 0.05, 0.145]);
  const crown = mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.1, 20), mat.metal("#C9CDD1", 0.3), [0.5, 0.15, 0], [0, 0, Math.PI / 2]);
  const strap = (y: number) => mesh(new RoundedBoxGeometry(0.7, 0.9, 0.1, 3, 0.05), mat.plastic(c, 0.6), [0, y, -0.02]);
  return group(body, screen, ring1, ring2, crown, strap(0.95), strap(-0.95));
};

/** Generic slab phone: no brand details, so it can stand in for any handset. */
const phone: Builder = (c, a) => {
  const body = mesh(new RoundedBoxGeometry(0.78, 1.62, 0.09, 6, 0.1), mat.metal(c, 0.35));
  const glass = mesh(new RoundedBoxGeometry(0.72, 1.56, 0.012, 4, 0.08), new THREE.MeshStandardMaterial({ color: "#07090a", roughness: 0.08, metalness: 0.2 }), [0, 0, 0.048]);
  const glow = mesh(new THREE.PlaneGeometry(0.6, 1.3), new THREE.MeshBasicMaterial({ color: a, transparent: true, opacity: 0.12 }), [0, 0, 0.0545]);
  const island = mesh(new RoundedBoxGeometry(0.2, 0.05, 0.01, 2, 0.024), mat.plastic("#000", 0.2), [0, 0.7, 0.056]);
  const camera = mesh(new RoundedBoxGeometry(0.32, 0.32, 0.03, 3, 0.07), mat.metal(c, 0.25), [-0.18, 0.56, -0.058]);
  const lens = (x: number, y: number) => mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.03, 24), mat.plastic("#0c0c0c", 0.1), [x, y, -0.078], [Math.PI / 2, 0, 0]);
  return group(body, glass, glow, island, camera, lens(-0.25, 0.63), lens(-0.11, 0.63), lens(-0.25, 0.49));
};

/** Generic clamshell laptop, lid open. */
const laptop: Builder = (c, a) => {
  const base = mesh(new RoundedBoxGeometry(2.2, 0.08, 1.5, 4, 0.03), mat.metal(c, 0.35), [0, -0.5, 0]);
  const keys = mesh(new THREE.PlaneGeometry(1.8, 0.62), mat.plastic("#1c1d1f", 0.6), [0, -0.458, -0.2], [-Math.PI / 2, 0, 0]);
  const pad = mesh(new THREE.PlaneGeometry(0.8, 0.46), mat.metal(c, 0.2), [0, -0.458, 0.42], [-Math.PI / 2, 0, 0]);
  const lid = new THREE.Group();
  lid.add(mesh(new RoundedBoxGeometry(2.2, 1.42, 0.05, 4, 0.03), mat.metal(c, 0.35), [0, 0.71, 0]));
  lid.add(mesh(new THREE.PlaneGeometry(2.06, 1.3), new THREE.MeshStandardMaterial({ color: "#07090a", roughness: 0.1 }), [0, 0.72, 0.027]));
  lid.add(mesh(new THREE.PlaneGeometry(1.9, 1.16), new THREE.MeshBasicMaterial({ color: a, transparent: true, opacity: 0.12 }), [0, 0.72, 0.029]));
  lid.position.set(0, -0.46, -0.74);
  lid.rotation.x = -0.28;
  return group(base, keys, pad, lid);
};

const BUILDERS: Record<ProceduralKind, Builder> = {
  ring, necklace, bracelet, earrings, watch,
  "car-sport": carSport, "car-ev": carEv, "car-suv": carSuv, wheel, charger,
  apple, orange, "water-pack": waterPack, "honey-jar": honeyJar, "coffee-bag": coffeeBag,
  tshirt, coat, dress, tote, hat,
  sneaker, runner, boot, oxford, court,
  headphones, speaker, lamp, mug, smartwatch, phone, laptop,
};

/** Build a demo model, centred at the origin and scaled to fit a `size`-unit box. */
export function buildProceduralModel(kind: ProceduralKind, color: string, accent: string, size = 2.3): THREE.Object3D {
  const obj = (BUILDERS[kind] ?? ring)(color, accent);
  return fitToUnit(obj, size);
}

export function fitToUnit(obj: THREE.Object3D, size: number) {
  const box = new THREE.Box3().setFromObject(obj);
  const dims = box.getSize(new THREE.Vector3());
  const center = box.getCenter(new THREE.Vector3());
  const wrapper = new THREE.Group();
  obj.position.sub(center);
  wrapper.add(obj);
  const s = size / Math.max(dims.x, dims.y, dims.z, 1e-3);
  wrapper.scale.setScalar(s);
  return wrapper;
}
