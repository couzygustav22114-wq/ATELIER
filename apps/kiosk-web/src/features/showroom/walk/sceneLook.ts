import * as THREE from "three";

/**
 * Makes downloaded scenes look their best in the walk view.
 *
 * Scanned places (photogrammetry: a hall, an operating room) come as a few
 * huge meshes with the light already baked into their photo textures. Lit
 * again by our lamps they turn flat or washed out, and their thin parts
 * vanish when seen from behind. Those materials are shown unlit and
 * two-sided, the way scan viewers show them. Every texture also gets
 * anisotropic filtering, so floors and walls stay sharp at shallow angles.
 */
export function prepareSceneLook(root: THREE.Object3D, renderer: THREE.WebGLRenderer) {
  const tris = new Map<THREE.Material, number>();
  root.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh || !m.geometry) return;
    const g = m.geometry;
    const n = (g.index ? g.index.count : (g.attributes.position?.count ?? 0)) / 3;
    for (const mat of Array.isArray(m.material) ? m.material : [m.material]) tris.set(mat, (tris.get(mat) ?? 0) + n);
  });

  const scanned = new Map<THREE.Material, THREE.MeshBasicMaterial>();
  for (const [mat, n] of tris) {
    // Already unlit (KHR_materials_unlit) scan pieces: only make them two-sided.
    const flat = mat as THREE.MeshBasicMaterial;
    if (flat.isMeshBasicMaterial && flat.map && !flat.transparent && n >= 50_000) {
      flat.side = THREE.DoubleSide;
      continue;
    }
    const std = mat as THREE.MeshStandardMaterial;
    if (!std.isMeshStandardMaterial || std.transparent || n < 100_000) continue;
    // A baked scan: a photo texture over a big mesh (as colour, or as light with a black body).
    const photo = std.map ?? (std.color.getHex() === 0 ? std.emissiveMap : null);
    if (!photo) continue;
    const basic = new THREE.MeshBasicMaterial({ name: std.name, map: photo, side: THREE.DoubleSide, alphaTest: std.alphaTest });
    scanned.set(mat, basic);
  }
  if (scanned.size) {
    root.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh) return;
      if (Array.isArray(m.material)) m.material = m.material.map((x) => scanned.get(x) ?? x);
      else m.material = scanned.get(m.material) ?? m.material;
    });
    for (const [old, basic] of scanned) {
      const std = old as THREE.MeshStandardMaterial;
      // Keep the photo texture (now on the new material); free the rest.
      for (const v of Object.values(std)) if (v instanceof THREE.Texture && v !== basic.map) v.dispose();
      old.dispose();
    }
  }

  const aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  root.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh) return;
    for (const mat of Array.isArray(m.material) ? m.material : [m.material])
      for (const v of Object.values(mat)) if (v instanceof THREE.Texture && v.anisotropy < aniso) v.anisotropy = aniso;
  });
  return { scanned: scanned.size };
}
