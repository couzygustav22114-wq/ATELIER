import * as THREE from "three";
import { GLTFLoader, type GLTF, type GLTFLoaderPlugin, type GLTFParser } from "three/examples/jsm/loaders/GLTFLoader.js";
import { DRACOLoader } from "three/examples/jsm/loaders/DRACOLoader.js";
import { KTX2Loader } from "three/examples/jsm/loaders/KTX2Loader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { assetPath } from "@/lib/assetPath";

/**
 * GLB / GLTF loader with Draco, Meshopt and KTX2 (Basis) support. Decoders are
 * served locally from /public/decoders. Models are loaded lazily, one product
 * at a time, and never all at once.
 */
let loader: GLTFLoader | null = null;
let ktx2: KTX2Loader | null = null;

function getLoader(renderer: THREE.WebGLRenderer) {
  if (loader) return loader;
  const draco = new DRACOLoader().setDecoderPath(assetPath("/decoders/draco/"));
  ktx2 = new KTX2Loader().setTranscoderPath(assetPath("/decoders/basis/")).detectSupport(renderer);
  // Decode meshopt-compressed geometry in background workers, off the main thread.
  try {
    MeshoptDecoder.useWorkers?.(2);
  } catch {}
  loader = new GLTFLoader().setDRACOLoader(draco).setKTX2Loader(ktx2).setMeshoptDecoder(MeshoptDecoder).register((p) => new SpecularGlossiness(p));
  return loader;
}

/**
 * KHR_materials_pbrSpecularGlossiness, which three.js no longer reads. Older
 * Sketchfab exports (scanned rooms and halls) still use it; without this they
 * load as plain white metal. Mapped to the nearest metal/rough material.
 */
class SpecularGlossiness implements GLTFLoaderPlugin {
  readonly name = "KHR_materials_pbrSpecularGlossiness";
  constructor(private parser: GLTFParser) {}
  extendMaterialParams(index: number, params: { [key: string]: unknown }) {
    const def = this.parser.json.materials?.[index];
    const ext = def?.extensions?.[this.name];
    if (!ext) return null;
    const d: number[] = ext.diffuseFactor ?? [1, 1, 1, 1];
    params.color = new THREE.Color().setRGB(d[0], d[1], d[2], THREE.LinearSRGBColorSpace);
    params.opacity = d[3];
    params.metalness = 0;
    params.roughness = 1 - (ext.glossinessFactor ?? 1);
    if (!ext.diffuseTexture) return null;
    return this.parser.assignTexture(params, "map", ext.diffuseTexture, THREE.SRGBColorSpace);
  }
}

const ALLOWED = /\.(glb|gltf)(\?.*)?$/i;

export async function loadModel(url: string, renderer: THREE.WebGLRenderer, timeoutMs = 20_000, onProgress?: (e: ProgressEvent) => void): Promise<GLTF> {
  if (!ALLOWED.test(url)) throw new Error(`Unsupported model format: ${url}`);
  const l = getLoader(renderer);
  return await Promise.race([
    l.loadAsync(url, onProgress),
    new Promise<never>((_, reject) => setTimeout(() => reject(new Error("Model load timed out")), timeoutMs)),
  ]);
}

/** Free GPU memory held by an object tree. */
export function disposeObject(root: THREE.Object3D) {
  root.traverse((o) => {
    const m = o as THREE.Mesh;
    if (m.geometry) m.geometry.dispose();
    const mats = Array.isArray(m.material) ? m.material : m.material ? [m.material] : [];
    for (const material of mats) {
      // Textures marked keep (the shared studio environment) outlive the model.
      for (const v of Object.values(material)) if (v instanceof THREE.Texture && !v.userData.keep) v.dispose();
      material.dispose();
    }
  });
}
