import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import type { ProceduralKind } from "@/types/catalog";
import { buildProceduralModel as buildProceduralModel, fitToUnit } from "./procedural";
import { disposeObject, loadModel } from "../loaders/assetLoader";

/**
 * Renders product thumbnails from the 3D models with ONE shared offscreen
 * WebGL renderer, so grids of products don't each open a WebGL context.
 */
let renderer: THREE.WebGLRenderer | null = null;
let scene: THREE.Scene | null = null;
let camera: THREE.PerspectiveCamera | null = null;
const cache = new Map<string, string>();
const queue: (() => Promise<void>)[] = [];
let busy = false;

function setup() {
  if (renderer) return;
  renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  pmrem.dispose();
  const key = new THREE.DirectionalLight("#ffffff", 1.4);
  key.position.set(3, 5, 4);
  scene.add(key);
  camera = new THREE.PerspectiveCamera(30, 1, 0.1, 50);
  camera.position.set(0, 0.6, 5.6);
  camera.lookAt(0, 0, 0);
}

/** Render a thumbnail of a GLB asset (when `assetUrl` is given) or of the procedural demo model. */
export function renderThumbnail(kind: ProceduralKind, color: string, accent: string, size = 320, assetUrl?: string): Promise<string> {
  const key = `${assetUrl ?? kind}|${color}|${accent}|${size}`;
  const hit = cache.get(key);
  if (hit) return Promise.resolve(hit);
  return new Promise((resolve) => {
    queue.push(async () => {
      try {
        setup();
        let model: THREE.Object3D;
        if (assetUrl) {
          try {
            model = fitToUnit((await loadModel(assetUrl, renderer!)).scene, 2.6);
          } catch {
            model = buildProceduralModel(kind, color, accent, 2.6);
          }
        } else {
          model = buildProceduralModel(kind, color, accent, 2.6);
        }
        renderer!.setSize(size, size, false);
        model.rotation.set(0.15, -0.65, 0);
        scene!.add(model);
        renderer!.render(scene!, camera!);
        const url = renderer!.domElement.toDataURL("image/png");
        scene!.remove(model);
        disposeObject(model);
        cache.set(key, url);
        resolve(url);
      } catch {
        resolve("");
      }
    });
    pump();
  });
}

function pump() {
  if (busy) return;
  const job = queue.shift();
  if (!job) return;
  busy = true;
  // Spread work across frames to keep gesture tracking responsive.
  requestAnimationFrame(async () => {
    await job();
    busy = false;
    pump();
  });
}
