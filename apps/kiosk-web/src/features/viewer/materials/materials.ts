import * as THREE from "three";

/** Physically based material presets used by the procedural demo models. */
export const mat = {
  metal: (color: string, roughness = 0.18) =>
    new THREE.MeshPhysicalMaterial({ color, metalness: 1, roughness, clearcoat: 0.4, clearcoatRoughness: 0.1 }),
  gem: () =>
    new THREE.MeshPhysicalMaterial({
      color: "#ffffff",
      metalness: 0,
      roughness: 0,
      transmission: 1,
      thickness: 0.6,
      ior: 2.4,
      dispersion: 3,
      iridescence: 0.3,
      envMapIntensity: 2.2,
    }),
  paint: (color: string) =>
    new THREE.MeshPhysicalMaterial({ color, metalness: 0.55, roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.06 }),
  plastic: (color: string, roughness = 0.45) => new THREE.MeshStandardMaterial({ color, roughness, metalness: 0.05 }),
  matte: (color: string, roughness = 0.85) => new THREE.MeshStandardMaterial({ color, roughness, metalness: 0 }),
  fabric: (color: string) =>
    new THREE.MeshPhysicalMaterial({ color, roughness: 0.95, sheen: 1, sheenRoughness: 0.6, sheenColor: new THREE.Color(color).lerp(new THREE.Color("#ffffff"), 0.35) }),
  leather: (color: string) => new THREE.MeshPhysicalMaterial({ color, roughness: 0.5, clearcoat: 0.35, clearcoatRoughness: 0.4 }),
  glass: (tint = "#ffffff", opacity = 1) =>
    new THREE.MeshPhysicalMaterial({ color: tint, roughness: 0.05, transmission: 0.95, thickness: 0.3, ior: 1.5, transparent: opacity < 1, opacity }),
  rubber: (color = "#1a1a1a") => new THREE.MeshStandardMaterial({ color, roughness: 0.92 }),
  emissive: (color: string, intensity = 1.5) => new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: intensity }),
  skin: (color: string) => new THREE.MeshPhysicalMaterial({ color, roughness: 0.38, clearcoat: 0.6, clearcoatRoughness: 0.25 }),
};
