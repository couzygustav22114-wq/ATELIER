import * as THREE from "three";

/**
 * Walkable-floor map for a showroom scene, built once after the GLB loads.
 * Every triangle of the scene is projected onto a top-down grid of small cells:
 *  - upward-facing surfaces give each cell its possible standing levels;
 *  - anything between knee and head height above a level (walls, cases,
 *    furniture, closed doors) blocks that level;
 *  - only the floor one can reach by walking (no step higher than a stair)
 *    is kept, so table tops, beds and stages never count as floor;
 *  - the visitor keeps a body radius (round, not square) away from anything
 *    that is not floor, so walls cannot be walked through and small gaps in
 *    scanned walls stay closed.
 * Sky spheres and backdrop boxes that enclose the whole scene are left out.
 * No physics engine and no per-frame raycasting: walking only reads this map.
 */
export interface NavGrid {
  minX: number;
  minZ: number;
  cell: number;
  w: number;
  h: number;
  floorY: number;
  /** Standing height per cell (floorY where there is no floor). */
  height: Float32Array;
  /** 1 = the visitor can stand here. */
  free: Uint8Array;
  /** 1 = something above head height (indoors). */
  covered: Uint8Array;
  /** Distance to the nearest wall or edge, metres (0 off the floor). */
  clearance: Float32Array;
  /** True when the scene had no floor of its own (a single object): a virtual floor was assumed. */
  open: boolean;
  debug?: { walk: Uint8Array; levels: Float32Array };
}

export interface NavOptions {
  /** Known floor height; detected when left out. */
  floorY?: number;
  /** Highest step the visitor walks up or down (m). */
  step?: number;
  /** Obstacles are looked for up to this height above the feet (m). */
  head?: number;
  /** Distance kept from walls (m). */
  radius?: number;
  /** Mesh, node or material names (or parts of them) to leave out of the map, e.g. a sky dome. */
  ignore?: string[];
  onProgress?: (p: number) => void;
  /** Keep the intermediate maps on the result (tests only). */
  debug?: boolean;
}

type Tri = (ax: number, ay: number, az: number, bx: number, by: number, bz: number, cx: number, cy: number, cz: number, flip: boolean) => void;

const tick = () => new Promise<void>((r) => setTimeout(r, 0));

function meshesOf(root: THREE.Object3D) {
  const list: THREE.Mesh[] = [];
  root.traverseVisible((o) => {
    const m = o as THREE.Mesh;
    if (m.isMesh && m.geometry?.attributes.position) list.push(m);
  });
  return list;
}

function worldBox(m: THREE.Mesh) {
  const im = m as THREE.InstancedMesh;
  if (im.isInstancedMesh) {
    if (!im.boundingBox) im.computeBoundingBox();
    return im.boundingBox!.clone().applyMatrix4(m.matrixWorld);
  }
  if (!m.geometry.boundingBox) m.geometry.computeBoundingBox();
  return m.geometry.boundingBox!.clone().applyMatrix4(m.matrixWorld);
}

function namesOf(m: THREE.Object3D) {
  const out: string[] = [];
  for (let o: THREE.Object3D | null = m; o; o = o.parent) if (o.name) out.push(o.name.toLowerCase());
  const mats = (m as THREE.Mesh).material;
  for (const mat of Array.isArray(mats) ? mats : mats ? [mats] : []) if (mat.name) out.push(mat.name.toLowerCase());
  return out;
}

/** A sky dome or backdrop box: one simple mesh that wraps everything else, with room to spare below too. */
function isEnclosure(m: THREE.Mesh, box: THREE.Box3, rest: THREE.Box3) {
  const size = box.getSize(new THREE.Vector3());
  const margin = Math.max(0.5, 0.02 * Math.max(size.x, size.y, size.z));
  const wraps =
    box.min.x < rest.min.x - margin && box.max.x > rest.max.x + margin &&
    box.min.z < rest.min.z - margin && box.max.z > rest.max.z + margin &&
    box.min.y < rest.min.y - margin && box.max.y > rest.max.y + margin;
  if (!wraps) return false;
  const pos = m.geometry.attributes.position;
  if (pos.count > 60_000) return false;
  // Nearly all of it lies outside the space the rest of the scene takes up.
  const inner = rest.clone().expandByScalar(margin * 0.5);
  const v = new THREE.Vector3();
  const stride = Math.max(1, Math.floor(pos.count / 2000));
  let n = 0, inside = 0;
  for (let i = 0; i < pos.count; i += stride) {
    v.fromBufferAttribute(pos, i).applyMatrix4(m.matrixWorld);
    n++;
    if (inner.containsPoint(v)) inside++;
  }
  return inside / n < 0.1;
}

/** The meshes that shape the walkable space. */
function solidMeshes(all: THREE.Mesh[], ignore: string[] = []) {
  const skip = ignore.map((s) => s.toLowerCase()).filter(Boolean);
  let list = skip.length ? all.filter((m) => !namesOf(m).some((n) => skip.some((s) => n.includes(s)))) : all;
  if (list.length < 2) return list;
  const boxes = list.map(worldBox);
  const whole = new THREE.Box3();
  for (const b of boxes) whole.union(b);
  const ws = whole.getSize(new THREE.Vector3());
  const drop = new Set<number>();
  boxes.forEach((b, i) => {
    const s = b.getSize(new THREE.Vector3());
    if (s.x < ws.x * 0.9 || s.y < ws.y * 0.9 || s.z < ws.z * 0.9) return;
    const rest = new THREE.Box3();
    boxes.forEach((o, j) => j !== i && !drop.has(j) && rest.union(o));
    if (!rest.isEmpty() && isEnclosure(list[i], b, rest)) drop.add(i);
  });
  if (drop.size) list = list.filter((_, i) => !drop.has(i));
  return list;
}

function triangleCount(meshes: THREE.Mesh[]) {
  let n = 0;
  for (const m of meshes) {
    const g = m.geometry;
    const count = g.index ? g.index.count : g.attributes.position.count;
    n += (count / 3) * ((m as THREE.InstancedMesh).isInstancedMesh ? (m as THREE.InstancedMesh).count : 1);
  }
  return n;
}

/** Calls fn for every triangle in world space, yielding to the page now and then. */
async function eachTriangle(meshes: THREE.Mesh[], fn: Tri, progress: (done: number) => void) {
  const mat = new THREE.Matrix4();
  const inst = new THREE.Matrix4();
  let done = 0;
  let sinceYield = 0;
  for (const mesh of meshes) {
    const g = mesh.geometry;
    const pos = g.attributes.position as THREE.BufferAttribute;
    const fast = pos.array instanceof Float32Array && !(pos as unknown as THREE.InterleavedBufferAttribute).isInterleavedBufferAttribute && pos.itemSize === 3 && !pos.normalized;
    const arr = pos.array as Float32Array;
    const index = g.index?.array;
    const count = g.index ? g.index.count : pos.count;
    const im = mesh as THREE.InstancedMesh;
    const copies = im.isInstancedMesh ? im.count : 1;
    for (let k = 0; k < copies; k++) {
      mat.copy(mesh.matrixWorld);
      if (im.isInstancedMesh) mat.multiply(im.getMatrixAt(k, inst));
      const e = mat.elements;
      const flip = mat.determinant() < 0;
      const vx = (i: number) => (fast ? arr[i * 3] : pos.getX(i));
      const vy = (i: number) => (fast ? arr[i * 3 + 1] : pos.getY(i));
      const vz = (i: number) => (fast ? arr[i * 3 + 2] : pos.getZ(i));
      for (let t = 0; t + 2 < count; t += 3) {
        const i0 = index ? index[t] : t;
        const i1 = index ? index[t + 1] : t + 1;
        const i2 = index ? index[t + 2] : t + 2;
        const x0 = vx(i0), y0 = vy(i0), z0 = vz(i0);
        const x1 = vx(i1), y1 = vy(i1), z1 = vz(i1);
        const x2 = vx(i2), y2 = vy(i2), z2 = vz(i2);
        fn(
          e[0] * x0 + e[4] * y0 + e[8] * z0 + e[12], e[1] * x0 + e[5] * y0 + e[9] * z0 + e[13], e[2] * x0 + e[6] * y0 + e[10] * z0 + e[14],
          e[0] * x1 + e[4] * y1 + e[8] * z1 + e[12], e[1] * x1 + e[5] * y1 + e[9] * z1 + e[13], e[2] * x1 + e[6] * y1 + e[10] * z1 + e[14],
          e[0] * x2 + e[4] * y2 + e[8] * z2 + e[12], e[1] * x2 + e[5] * y2 + e[9] * z2 + e[13], e[2] * x2 + e[6] * y2 + e[10] * z2 + e[14],
          flip,
        );
        done++;
        if (++sinceYield > 40_000) {
          sinceYield = 0;
          progress(done);
          await tick();
        }
      }
    }
  }
}

/** Upward component of a triangle's unit normal and its area. */
function normalY(ax: number, ay: number, az: number, bx: number, by: number, bz: number, cx: number, cy: number, cz: number) {
  const ux = bx - ax, uy = by - ay, uz = bz - az;
  const vx = cx - ax, vy = cy - ay, vz = cz - az;
  const nx = uy * vz - uz * vy;
  const ny = uz * vx - ux * vz;
  const nz = ux * vy - uy * vx;
  const len = Math.hypot(nx, ny, nz);
  return { ny: len ? ny / len : 0, area: len / 2 };
}

/** Exact squared Euclidean distance transform of one line (Felzenszwalb & Huttenlocher). */
function edt1d(f: Float64Array, n: number, d: Float64Array, v: Int32Array, z: Float64Array) {
  let k = 0;
  v[0] = 0;
  z[0] = -Infinity;
  z[1] = Infinity;
  for (let q = 1; q < n; q++) {
    let s = (f[q] + q * q - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]);
    while (s <= z[k]) {
      k--;
      s = (f[q] + q * q - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]);
    }
    k++;
    v[k] = q;
    z[k] = s;
    z[k + 1] = Infinity;
  }
  k = 0;
  for (let q = 0; q < n; q++) {
    while (z[k + 1] < q) k++;
    d[q] = (q - v[k]) * (q - v[k]) + f[v[k]];
  }
}

/** Distance (in cells) from every cell to the nearest cell where inside is 0. */
function distanceField(inside: Uint8Array, w: number, h: number) {
  const BIG = 1e12;
  const grid = new Float64Array(w * h);
  for (let c = 0; c < w * h; c++) grid[c] = inside[c] ? BIG : 0;
  const n = Math.max(w, h);
  const f = new Float64Array(n), d = new Float64Array(n), v = new Int32Array(n), z = new Float64Array(n + 1);
  for (let k = 0; k < h; k++) {
    for (let i = 0; i < w; i++) f[i] = grid[k * w + i];
    edt1d(f, w, d, v, z);
    for (let i = 0; i < w; i++) grid[k * w + i] = d[i];
  }
  const out = new Float32Array(w * h);
  for (let i = 0; i < w; i++) {
    for (let k = 0; k < h; k++) f[k] = grid[k * w + i];
    edt1d(f, h, d, v, z);
    for (let k = 0; k < h; k++) out[k * w + i] = Math.sqrt(d[k]);
  }
  return out;
}

/**
 * Model units → metres. Centimetre and millimetre exports are detected by size.
 * A tiny scene was usually shrunk by its exporter (Sketchfab wraps every model in
 * a scaled node); that scale is undone when it gives a room-sized result.
 */
export function guessSceneScale(root: THREE.Object3D) {
  root.updateMatrixWorld(true);
  const size = new THREE.Box3().setFromObject(root).getSize(new THREE.Vector3());
  const longest = Math.max(size.x, size.z);
  const unit = (l: number) => (l > 4000 ? 0.001 : l > 400 ? 0.01 : 1);
  if (!(longest > 0)) return 1;
  if (longest >= 2.5) return unit(longest);
  let wrap = 1;
  for (let o: THREE.Object3D = root; o.children.length === 1; ) {
    o = o.children[0];
    wrap *= Math.abs(o.scale.x);
  }
  if (wrap > 0 && Math.abs(wrap - 1) > 0.01) {
    const raw = longest / wrap;
    const metres = raw * unit(raw);
    if (metres >= 4 && metres <= 500) return unit(raw) / wrap;
  }
  return 12 / longest;
}

const LEVELS = 4;

export async function buildNavGrid(root: THREE.Object3D, opts: NavOptions = {}): Promise<NavGrid> {
  const step = opts.step ?? 0.25;
  const head = opts.head ?? 1.75;
  const radius = opts.radius ?? 0.3;
  root.updateMatrixWorld(true);
  const meshes = solidMeshes(meshesOf(root), opts.ignore);
  const box = new THREE.Box3();
  for (const m of meshes) box.union(worldBox(m));
  if (box.isEmpty()) box.setFromObject(root);
  const size = box.getSize(new THREE.Vector3());
  const total = Math.max(1, triangleCount(meshes));
  const passes = opts.floorY === undefined ? 3 : 2;
  const report = (pass: number) => (done: number) => opts.onProgress?.(Math.min(1, (pass + done / total) / passes));

  // ── Main floor level: the lowest height with a large upward-facing area ──
  let floorY = opts.floorY ?? box.min.y;
  if (opts.floorY === undefined) {
    const BIN = 0.1;
    const bins = Math.max(1, Math.ceil(size.y / BIN) + 1);
    const up = new Float64Array(bins);
    const upY = new Float64Array(bins);
    const any = new Float64Array(bins);
    const anyY = new Float64Array(bins);
    await eachTriangle(
      meshes,
      (ax, ay, az, bx, by, bz, cx, cy, cz, flip) => {
        const { ny: n, area } = normalY(ax, ay, az, bx, by, bz, cx, cy, cz);
        const ny = flip ? -n : n;
        if (Math.abs(ny) < 0.8 || area <= 0) return;
        const y = (ay + by + cy) / 3;
        const b = Math.min(bins - 1, Math.max(0, Math.floor((y - box.min.y) / BIN)));
        any[b] += area;
        anyY[b] += area * y;
        if (ny > 0) {
          up[b] += area;
          upY[b] += area * y;
        }
      },
      report(0),
    );
    // Use upward faces only, unless the model's winding is unreliable.
    const sum = (a: Float64Array) => a.reduce((s, v) => s + v, 0);
    const [area, areaY] = sum(up) > sum(any) * 0.2 ? [up, upY] : [any, anyY];
    const max = Math.max(...area);
    if (max > 0) {
      const b = area.findIndex((v) => v >= max * 0.3);
      floorY = areaY[b] / area[b];
    }
  }

  // ── Grid ──
  const PAD = 3;
  const longest = Math.max(size.x, size.z, 1);
  const cell = Math.max(0.06, longest / 420);
  const minX = box.min.x - PAD;
  const minZ = box.min.z - PAD;
  const w = Math.ceil((size.x + PAD * 2) / cell);
  const h = Math.ceil((size.z + PAD * 2) / cell);
  const N = w * h;
  /** Surfaces one could stand on, per cell (up to LEVELS, NaN = none). */
  const levels = new Float32Array(N * LEVELS).fill(NaN);
  const nLevels = new Uint8Array(N);
  /** Bit j set: something blocks the body standing on level j. */
  const blocked = new Uint8Array(N);
  const covered = new Uint8Array(N);
  /** Anything at all from the lowest point up to head height (for a single object on a virtual floor). */
  const solid = new Uint8Array(N);
  /** Top of whatever starts below the highest standing level, per cell (posts, walls; not ceilings). */
  const reach = new Float32Array(N).fill(-Infinity);
  const deep = floorY - 0.8; // sunken areas a few steps down still count
  const top = floorY + 1.2; // and raised ones a few steps up
  const base = box.min.y;

  // Fill a convex polygon (xz) given as a flat list, cell centres only.
  const fillPoly = (p: number[], onCell: (idx: number, x: number, z: number) => void) => {
    let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
    for (let j = 0; j < p.length; j += 2) {
      x0 = Math.min(x0, p[j]); x1 = Math.max(x1, p[j]);
      z0 = Math.min(z0, p[j + 1]); z1 = Math.max(z1, p[j + 1]);
    }
    const i0 = Math.max(0, Math.ceil((x0 - minX) / cell - 0.5)), i1 = Math.min(w - 1, Math.floor((x1 - minX) / cell - 0.5));
    const k0 = Math.max(0, Math.ceil((z0 - minZ) / cell - 0.5)), k1 = Math.min(h - 1, Math.floor((z1 - minZ) / cell - 0.5));
    if (i0 > i1 || k0 > k1) return;
    // Orientation of the polygon, so the inside test works for either winding.
    let s = 0;
    for (let j = 0; j < p.length; j += 2) {
      const jn = (j + 2) % p.length;
      s += p[j] * p[jn + 1] - p[jn] * p[j + 1];
    }
    if (Math.abs(s) < 1e-12) return;
    const sign = s > 0 ? 1 : -1;
    for (let k = k0; k <= k1; k++) {
      const z = minZ + (k + 0.5) * cell;
      for (let i = i0; i <= i1; i++) {
        const x = minX + (i + 0.5) * cell;
        let inside = true;
        for (let j = 0; j < p.length && inside; j += 2) {
          const jn = (j + 2) % p.length;
          if (((p[jn] - p[j]) * (z - p[j + 1]) - (p[jn + 1] - p[j + 1]) * (x - p[j])) * sign < 0) inside = false;
        }
        if (inside) onCell(k * w + i, x, z);
      }
    }
  };

  const addLevel = (c: number, y: number) => {
    const at = c * LEVELS;
    const n = nLevels[c];
    for (let j = 0; j < n; j++) {
      // A rug on the floor, two coplanar faces: one level.
      if (Math.abs(levels[at + j] - y) < 0.04) {
        if (y > levels[at + j]) levels[at + j] = y;
        return;
      }
    }
    if (n < LEVELS) {
      levels[at + n] = y;
      nLevels[c] = n + 1;
      return;
    }
    let low = 0;
    for (let j = 1; j < LEVELS; j++) if (levels[at + j] < levels[at + low]) low = j;
    if (y > levels[at + low]) levels[at + low] = y;
  };

  // ── Pass: standing levels (upward faces) and roofs over head ──
  await eachTriangle(
    meshes,
    (ax, ay, az, bx, by, bz, cx, cy, cz, flip) => {
      const ymin = Math.min(ay, by, cy);
      const ymax = Math.max(ay, by, cy);
      if (ymin > floorY + head + 0.2 && ymin < floorY + 30) {
        fillPoly([ax, az, bx, bz, cx, cz], (idx) => (covered[idx] = 1));
        return;
      }
      if (ymax < deep || ymin > top) return;
      const { ny: n } = normalY(ax, ay, az, bx, by, bz, cx, cy, cz);
      const ny = flip ? -n : n;
      if (ny < 0.7) return;
      // Plane through the triangle: y = ay + gx·(x−ax) + gz·(z−az).
      const ux = bx - ax, uy = by - ay, uz = bz - az;
      const vx = cx - ax, vy = cy - ay, vz = cz - az;
      const det = ux * vz - uz * vx;
      if (Math.abs(det) < 1e-12) return;
      const gx = (uy * vz - vy * uz) / det;
      const gz = (ux * vy - vx * uy) / det;
      fillPoly([ax, az, bx, bz, cx, cz], (idx, x, z) => {
        const y = ay + gx * (x - ax) + gz * (z - az);
        if (y >= deep && y <= top) addLevel(idx, y);
      });
    },
    report(passes - 2),
  );

  // ── Pass: what stands in the way above each level ──
  // Each triangle is cut into its part over every cell (row strips, then cells), so a
  // sloping floor triangle never looks like a wall, and a thin wall marks only its own cells.
  const bufA = new Float64Array(48), bufB = new Float64Array(48), bufC = new Float64Array(48), bufD = new Float64Array(48);
  const clip = (src: Float64Array, n: number, axis: number, value: number, keepAbove: boolean, dst: Float64Array) => {
    let m = 0;
    for (let j = 0; j < n; j++) {
      const a = j * 3, b = ((j + 1) % n) * 3;
      const da = src[a + axis] - value, db = src[b + axis] - value;
      const ina = keepAbove ? da >= 0 : da <= 0;
      const inb = keepAbove ? db >= 0 : db <= 0;
      if (ina) {
        dst[m * 3] = src[a]; dst[m * 3 + 1] = src[a + 1]; dst[m * 3 + 2] = src[a + 2];
        m++;
      }
      if (ina !== inb) {
        const t = da / (da - db);
        dst[m * 3] = src[a] + (src[b] - src[a]) * t;
        dst[m * 3 + 1] = src[a + 1] + (src[b + 1] - src[a + 1]) * t;
        dst[m * 3 + 2] = src[a + 2] + (src[b + 2] - src[a + 2]) * t;
        m++;
      }
    }
    return m;
  };
  const span = (c: number, ya: number, yb: number) => {
    if (ya < base + head && yb > base - 0.05) solid[c] = 1;
    if (ya < top && yb > reach[c]) reach[c] = yb;
    const n = nLevels[c];
    if (!n) return;
    const at = c * LEVELS;
    for (let j = 0; j < n; j++) {
      const y = levels[at + j];
      if (yb > y + step && ya < y + head) blocked[c] |= 1 << j;
    }
  };
  await eachTriangle(
    meshes,
    (ax, ay, az, bx, by, bz, cx, cy, cz) => {
      const ymin = Math.min(ay, by, cy);
      const ymax = Math.max(ay, by, cy);
      if (ymax < Math.min(deep, base) + 0.05 || ymin > Math.max(top, base) + head) return;
      const i0 = Math.max(0, Math.floor((Math.min(ax, bx, cx) - minX) / cell));
      const i1 = Math.min(w - 1, Math.floor((Math.max(ax, bx, cx) - minX) / cell));
      const k0 = Math.max(0, Math.floor((Math.min(az, bz, cz) - minZ) / cell));
      const k1 = Math.min(h - 1, Math.floor((Math.max(az, bz, cz) - minZ) / cell));
      if (i0 > i1 || k0 > k1) return;
      if (i0 === i1 && k0 === k1) {
        span(k0 * w + i0, ymin, ymax);
        return;
      }
      bufA[0] = ax; bufA[1] = ay; bufA[2] = az;
      bufA[3] = bx; bufA[4] = by; bufA[5] = bz;
      bufA[6] = cx; bufA[7] = cy; bufA[8] = cz;
      for (let k = k0; k <= k1; k++) {
        const z0 = minZ + k * cell;
        let n = clip(bufA, 3, 2, z0, true, bufB);
        if (n < 2) continue;
        n = clip(bufB, n, 2, z0 + cell, false, bufC);
        if (n < 2) continue;
        let xa = Infinity, xb = -Infinity;
        for (let j = 0; j < n; j++) {
          xa = Math.min(xa, bufC[j * 3]);
          xb = Math.max(xb, bufC[j * 3]);
        }
        const ia = Math.max(i0, Math.floor((xa - minX) / cell));
        const ib = Math.min(i1, Math.floor((xb - minX) / cell));
        for (let i = ia; i <= ib; i++) {
          let src = bufC, m = n;
          if (ia !== ib) {
            const x0 = minX + i * cell;
            m = clip(bufC, n, 0, x0, true, bufB);
            if (m < 2) continue;
            m = clip(bufB, m, 0, x0 + cell, false, bufD);
            if (m < 2) continue;
            src = bufD;
          }
          let ya = Infinity, yb = -Infinity;
          for (let j = 0; j < m; j++) {
            ya = Math.min(ya, src[j * 3 + 1]);
            yb = Math.max(yb, src[j * 3 + 1]);
          }
          span(k * w + i, ya, yb);
        }
      }
    },
    report(passes - 1),
  );

  // ── Each cell's standing height: the highest level with room above it ──
  const height = new Float32Array(N).fill(NaN);
  for (let c = 0; c < N; c++) {
    const at = c * LEVELS;
    let best = NaN;
    for (let j = 0; j < nLevels[c]; j++) {
      const y = levels[at + j];
      if (!(blocked[c] & (1 << j)) && !(best >= y)) best = y;
    }
    height[c] = best;
  }

  // ── Close pinholes in scanned floors: an empty cell with floor all round and nothing standing in it ──
  for (let pass = 0; pass < 2; pass++) {
    const fill: number[] = [];
    for (let k = 1; k < h - 1; k++)
      for (let i = 1; i < w - 1; i++) {
        const c = k * w + i;
        if (height[c] === height[c]) continue;
        let n = 0, sum = 0, lo = Infinity, hi = -Infinity;
        for (let dk = -1; dk <= 1; dk++)
          for (let di = -1; di <= 1; di++) {
            const y = height[c + dk * w + di];
            if ((di || dk) && y === y) {
              n++;
              sum += y;
              lo = Math.min(lo, y);
              hi = Math.max(hi, y);
            }
          }
        if (n >= 6 && hi - lo <= step && reach[c] <= sum / n + step) fill.push(c, sum / n);
      }
    for (let j = 0; j < fill.length; j += 2) height[fill[j]] = fill[j + 1];
  }

  // ── Keep the floor one can walk on: connected areas, no step higher than a stair ──
  const comp = new Int32Array(N).fill(-1);
  const queue = new Int32Array(N);
  let bestComp = -1, bestScore = 0, bestArea = 0;
  let id = 0;
  for (let s0 = 0; s0 < N; s0++) {
    if (comp[s0] !== -1 || !(height[s0] === height[s0])) continue;
    let head0 = 0, tail = 0, area = 0, roofed = 0;
    queue[tail++] = s0;
    comp[s0] = id;
    while (head0 < tail) {
      const c = queue[head0++];
      area++;
      roofed += covered[c];
      const i = c % w, k = (c - i) / w;
      const y = height[c];
      for (let d = 0; d < 4; d++) {
        const ni = d === 0 ? i + 1 : d === 1 ? i - 1 : i;
        const nk = d === 2 ? k + 1 : d === 3 ? k - 1 : k;
        if (ni < 0 || nk < 0 || ni >= w || nk >= h) continue;
        const nc = nk * w + ni;
        if (comp[nc] !== -1) continue;
        const ny = height[nc];
        if (!(Math.abs(ny - y) <= step)) continue;
        comp[nc] = id;
        queue[tail++] = nc;
      }
    }
    // Indoors counts double: an interior scene starts inside, not on the lawn.
    const score = area + roofed;
    if (score > bestScore) {
      bestScore = score;
      bestComp = id;
      bestArea = area;
    }
    id++;
  }
  let walk = new Uint8Array(N);
  if (bestComp >= 0) for (let c = 0; c < N; c++) if (comp[c] === bestComp) walk[c] = 1;

  // A single object with no floor of its own: walk round it on a virtual floor.
  const open = bestArea * cell * cell < Math.max(4, size.x * size.z * 0.02);
  if (open) {
    floorY = opts.floorY ?? box.min.y;
    walk = new Uint8Array(N);
    for (let c = 0; c < N; c++) {
      if (!solid[c]) walk[c] = 1;
      height[c] = floorY;
    }
  }

  // Keep the body radius away from anything that is not floor (round, exact distance).
  const dist = distanceField(walk, w, h);
  const free = new Uint8Array(N);
  const clearance = new Float32Array(N);
  const need = radius / cell + 0.5;
  for (let c = 0; c < N; c++) {
    clearance[c] = walk[c] ? Math.max(0, (dist[c] - 0.5) * cell) : 0;
    if (walk[c] && dist[c] >= need) free[c] = 1;
  }
  const debug = opts.debug ? { walk, levels } : undefined;
  for (let c = 0; c < N; c++) if (!(height[c] === height[c])) height[c] = floorY;
  opts.onProgress?.(1);
  return { minX, minZ, cell, w, h, floorY, height, free, covered, clearance, open, debug };
}

/* ───────────── Queries ───────────── */

export const cellOf = (g: NavGrid, x: number, z: number) => {
  const i = Math.floor((x - g.minX) / g.cell);
  const k = Math.floor((z - g.minZ) / g.cell);
  return i < 0 || k < 0 || i >= g.w || k >= g.h ? -1 : k * g.w + i;
};

export const isFree = (g: NavGrid, x: number, z: number) => {
  const c = cellOf(g, x, z);
  return c >= 0 && g.free[c] === 1;
};

export const groundAt = (g: NavGrid, x: number, z: number) => {
  const c = cellOf(g, x, z);
  return c >= 0 ? g.height[c] : g.floorY;
};

const centre = (g: NavGrid, c: number) => ({ x: g.minX + ((c % g.w) + 0.5) * g.cell, z: g.minZ + (Math.floor(c / g.w) + 0.5) * g.cell });

/** True when a straight walk from a to b stays on free cells. */
export function clearLine(g: NavGrid, x0: number, z0: number, x1: number, z1: number) {
  const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, z1 - z0) / (g.cell * 0.5)));
  for (let s = 0; s <= n; s++) if (!isFree(g, x0 + ((x1 - x0) * s) / n, z0 + ((z1 - z0) * s) / n)) return false;
  return true;
}

/** Nearest free cell to a point (breadth-first, limited radius). */
export function nearestFree(g: NavGrid, x: number, z: number, maxM = 6) {
  const start = cellOf(g, Math.min(Math.max(x, g.minX), g.minX + g.w * g.cell - 1e-6), Math.min(Math.max(z, g.minZ), g.minZ + g.h * g.cell - 1e-6));
  if (start < 0) return null;
  if (g.free[start]) return centre(g, start);
  const limit = Math.ceil(maxM / g.cell);
  const seen = new Uint8Array(g.w * g.h);
  let frontier = [start];
  seen[start] = 1;
  for (let d = 0; d < limit && frontier.length; d++) {
    const next: number[] = [];
    for (const c of frontier) {
      const i = c % g.w, k = (c - i) / g.w;
      for (const [di, dk] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const ni = i + di, nk = k + dk;
        if (ni < 0 || nk < 0 || ni >= g.w || nk >= g.h) continue;
        const nc = nk * g.w + ni;
        if (seen[nc]) continue;
        if (g.free[nc]) return centre(g, nc);
        seen[nc] = 1;
        next.push(nc);
      }
    }
    frontier = next;
  }
  return null;
}

/** Clear walking distance from a point along each of n directions (stops at a door to the outside when starting indoors). */
function rays(g: NavGrid, x: number, z: number, n: number, max: number) {
  const c0 = cellOf(g, x, z);
  const indoor = c0 >= 0 && g.covered[c0] === 1;
  const out = new Float32Array(n);
  for (let a = 0; a < n; a++) {
    const yaw = (a / n) * Math.PI * 2;
    const dx = -Math.sin(yaw), dz = -Math.cos(yaw);
    let l = 0;
    for (;;) {
      const c = cellOf(g, x + dx * l, z + dz * l);
      if (l >= max || c < 0 || !g.free[c] || (indoor && !g.covered[c])) break;
      l += g.cell;
    }
    out[a] = l;
  }
  return out;
}

/**
 * Where to start: the free spot that sees the most of the space around it
 * (indoors when the scene has a roof), not pressed against anything.
 */
export function openestSpot(g: NavGrid) {
  const { w, h } = g;
  let anyCovered = false;
  let maxClear = 0;
  for (let c = 0; c < w * h; c++) {
    if (!g.free[c]) continue;
    if (g.covered[c]) anyCovered = true;
    if (g.clearance[c] > maxClear) maxClear = g.clearance[c];
  }
  const minClear = Math.min(0.7, maxClear * 0.6);
  const candidates: number[] = [];
  for (let c = 0; c < w * h; c++) if (g.free[c] && g.clearance[c] >= minClear && (!anyCovered || g.covered[c])) candidates.push(c);
  if (!candidates.length) return null;
  const stride = Math.max(1, Math.floor(candidates.length / 400));
  let best = -1;
  let score = -Infinity;
  for (let j = 0; j < candidates.length; j += stride) {
    const c = candidates[j];
    const p = centre(g, c);
    const r = rays(g, p.x, p.z, 36, 15);
    let s = 0;
    for (const v of r) s += v;
    s += Math.min(g.clearance[c], 1.5) * 8;
    if (s > score) {
      score = s;
      best = c;
    }
  }
  return best < 0 ? null : centre(g, best);
}

/** The direction (radians, three.js yaw) with the most open view from a point: long, and nothing close across a 50° fan. */
export function longestView(g: NavGrid, x: number, z: number) {
  const RAYS = 72;
  const run = rays(g, x, z, RAYS, 25);
  let best = 0;
  let bestScore = -1;
  for (let a = 0; a < RAYS; a++) {
    let sum = 0;
    for (let o = -5; o <= 5; o++) sum += run[(a + o + RAYS) % RAYS];
    if (sum > bestScore) {
      bestScore = sum;
      best = (a / RAYS) * Math.PI * 2;
    }
  }
  return best;
}

/** A* over free cells (8 neighbours, no corner cutting), then shortened to straight segments. */
export function findPath(g: NavGrid, from: { x: number; z: number }, to: { x: number; z: number }): { x: number; z: number }[] | null {
  const s = cellOf(g, from.x, from.z);
  const t = cellOf(g, to.x, to.z);
  if (s < 0 || t < 0 || !g.free[t]) return null;
  if (clearLine(g, from.x, from.z, to.x, to.z)) return [to];
  const { w, h } = g;
  const gScore = new Float32Array(w * h).fill(Infinity);
  const came = new Int32Array(w * h).fill(-1);
  const closed = new Uint8Array(w * h);
  const ti = t % w, tk = Math.floor(t / w);
  const heur = (c: number) => {
    const dx = Math.abs((c % w) - ti), dz = Math.abs(Math.floor(c / w) - tk);
    return Math.max(dx, dz) + 0.414 * Math.min(dx, dz);
  };
  // Binary heap of [f, cell].
  const heap: number[] = [];
  const push = (f: number, c: number) => {
    heap.push(f, c);
    let j = heap.length / 2 - 1;
    while (j > 0) {
      const p = (j - 1) >> 1;
      if (heap[p * 2] <= heap[j * 2]) break;
      [heap[p * 2], heap[j * 2]] = [heap[j * 2], heap[p * 2]];
      [heap[p * 2 + 1], heap[j * 2 + 1]] = [heap[j * 2 + 1], heap[p * 2 + 1]];
      j = p;
    }
  };
  const pop = () => {
    const c = heap[1];
    const lf = heap.pop()!;
    const lc = heap.pop()!;
    // after the two pops, (lc, lf) are in reverse order: pop() returned c then f
    if (heap.length) {
      heap[0] = lc;
      heap[1] = lf;
      let j = 0;
      const n = heap.length / 2;
      for (;;) {
        const a = j * 2 + 1, b = a + 1;
        let m = j;
        if (a < n && heap[a * 2] < heap[m * 2]) m = a;
        if (b < n && heap[b * 2] < heap[m * 2]) m = b;
        if (m === j) break;
        [heap[m * 2], heap[j * 2]] = [heap[j * 2], heap[m * 2]];
        [heap[m * 2 + 1], heap[j * 2 + 1]] = [heap[j * 2 + 1], heap[m * 2 + 1]];
        j = m;
      }
    }
    return c;
  };
  const start = g.free[s] ? s : t;
  gScore[start] = 0;
  push(heur(start), start);
  let found = false;
  let guard = 0;
  while (heap.length && guard++ < w * h) {
    const c = pop();
    if (c === t) {
      found = true;
      break;
    }
    if (closed[c]) continue;
    closed[c] = 1;
    const i = c % w, k = (c - i) / w;
    for (let dk = -1; dk <= 1; dk++)
      for (let di = -1; di <= 1; di++) {
        if (!di && !dk) continue;
        const ni = i + di, nk = k + dk;
        if (ni < 0 || nk < 0 || ni >= w || nk >= h) continue;
        const nc = nk * w + ni;
        if (!g.free[nc] || closed[nc]) continue;
        if (di && dk && (!g.free[k * w + ni] || !g.free[nk * w + i])) continue;
        const ng = gScore[c] + (di && dk ? 1.414 : 1);
        if (ng < gScore[nc]) {
          gScore[nc] = ng;
          came[nc] = c;
          push(ng + heur(nc), nc);
        }
      }
  }
  if (!found) return null;
  const cells: number[] = [];
  for (let c = t; c !== -1 && c !== start; c = came[c]) cells.push(c);
  cells.reverse();
  // Keep only the turns: skip every point that can be reached in a straight line.
  const pts = cells.map((c) => centre(g, c));
  pts[pts.length - 1] = to;
  const out: { x: number; z: number }[] = [];
  let cur = from;
  let j = 0;
  while (j < pts.length) {
    let far = j;
    for (let m = pts.length - 1; m > j; m--) {
      if (clearLine(g, cur.x, cur.z, pts[m].x, pts[m].z)) {
        far = m;
        break;
      }
    }
    out.push(pts[far]);
    cur = pts[far];
    j = far + 1;
  }
  return out;
}
