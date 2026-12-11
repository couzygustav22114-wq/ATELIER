import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import type { ModelRef } from "@/types/catalog";
import type { ProductAsset } from "@/types/assets";
import { buildProceduralModel, fitToUnit } from "./procedural";
import { Recolorer } from "./recolor";
import { disposeObject, loadModel } from "../loaders/assetLoader";
import { prefersReducedMotion } from "../utilities/webgl";

export interface StageStyle {
  stage: string;
  accent: string;
}

export interface ModelResult {
  source: "glb" | "procedural";
  failed: boolean;
}

/** Frame-rate ceiling; the stage drops to 30 by itself if the device cannot keep up. */
const FPS = Number(process.env.NEXT_PUBLIC_VIEWER_FPS ?? 60);
const MAX_DPR = 1.5;

/**
 * One WebGL renderer (with its studio environment map) is kept for the whole
 * visit and handed from page to page, so a menu change does not create a new
 * GL context, rebuild the environment and recompile every shader. A second,
 * temporary renderer is made only if two stages are ever on screen at once.
 */
export interface GLKit {
  renderer: THREE.WebGLRenderer;
  envTex: THREE.Texture;
  busy: boolean;
}
let sharedKit: GLKit | null = null;

function makeKit(): GLKit {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  // Neutral tone mapping keeps product colours true; ACES made surfaces look glossy and over-contrasted.
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 0.95;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  // Shadows are redrawn on demand (at most every other frame), not on every frame.
  renderer.shadowMap.autoUpdate = false;
  renderer.domElement.style.display = "block";
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  envTex.userData.keep = true;
  pmrem.dispose();
  return { renderer, envTex, busy: true };
}

/** The page's WebGL renderer: the shared one when it is free, else a new one (see releaseKit). */
export function acquireKit(): { kit: GLKit; pooled: boolean } {
  if (sharedKit && !sharedKit.busy) {
    sharedKit.busy = true;
    return { kit: sharedKit, pooled: true };
  }
  const kit = makeKit();
  if (!sharedKit) {
    sharedKit = kit;
    return { kit, pooled: true };
  }
  return { kit, pooled: false };
}
/** Give a renderer back: the shared one is kept for the next page, others are destroyed. */
export function releaseKit(kit: GLKit, pooled: boolean) {
  kit.renderer.domElement.remove();
  if (pooled) {
    kit.renderer.renderLists.dispose();
    kit.busy = false;
    return;
  }
  kit.envTex.dispose();
  kit.renderer.dispose();
  kit.renderer.forceContextLoss();
}

const MIN_DIST = 3.2;
const MAX_DIST = 9;

const REST_TILT = 0;
const RING_DRAW_S = 0.9;

/**
 * A self-contained Three.js product stage: studio lighting (dimmed
 * environment, warm key, cool fill, soft contact shadow), gesture-driven
 * rotation with inertia and clamped zoom. OrbitControls is deliberately not
 * used. The product sits level just above the floor; the floor ring takes the
 * picked colour, drawing itself counter-clockwise.
 */
export class ViewerScene {
  readonly renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100);
  private pivot = new THREE.Group();
  private current: THREE.Object3D | null = null;
  private mixer: THREE.AnimationMixer | null = null;
  private timer = new THREE.Timer();
  private raycaster = new THREE.Raycaster();
  private rim: THREE.PointLight;
  private halo: THREE.Mesh;
  private haloNext: THREE.Mesh;
  private ringColor = "";
  private ringDraw = 1;
  private envTex: THREE.Texture;
  /** Bounding-box corners of the current model (pivot space), to keep the floor just under it. */
  private corners: THREE.Vector3[] = [];
  private floorY = -1.45;
  private tmp = new THREE.Vector3();
  private floor: THREE.Mesh;

  private rotY = -0.6;
  private rotX = REST_TILT;
  private velY = 0;
  private velX = 0;
  private dist = 6.4;
  private distTarget = 6.4;
  private grabbing = false;
  private lastInteract = 0;
  private entrance = 1;
  private loadToken = 0;
  private recolorer: Recolorer | null = null;
  private bodyColor: string | null = null;

  private raf = 0;
  private lastFrame = 0;
  private kit: GLKit;
  private pooled: boolean;
  private frameNo = 0;
  // Adaptive quality: frame intervals are averaged over a window; slow windows
  // lower the pixel ratio (then the frame cap), fast ones may raise it again once.
  private dpr = 1;
  private maxDpr = 1;
  private fpsCap = FPS;
  private winSum = 0;
  private winN = 0;
  private goodWins = 0;
  private raisedOnce = false;
  private visible = true;
  private resizeObs: ResizeObserver;
  private interObs: IntersectionObserver;

  constructor(private container: HTMLElement, style: StageStyle) {
    const { kit, pooled } = acquireKit();
    this.kit = kit;
    this.pooled = pooled;
    this.renderer = kit.renderer;
    this.maxDpr = this.dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR);
    this.renderer.setPixelRatio(this.dpr);
    container.appendChild(this.renderer.domElement);

    this.envTex = kit.envTex;
    this.scene.environment = this.envTex;
    // Dimmed reflections: the studio room at full strength mirrored on every surface.
    this.scene.environmentIntensity = 0.55;

    const key = new THREE.DirectionalLight("#fff4e6", 2.3);
    key.position.set(3, 6, 4);
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    key.shadow.radius = 8;
    key.shadow.bias = -0.0004;
    key.shadow.camera.left = key.shadow.camera.bottom = -3;
    key.shadow.camera.right = key.shadow.camera.top = 3;
    const fill = new THREE.DirectionalLight("#e6eeff", 0.55);
    fill.position.set(-4, 2.5, 3);
    this.scene.add(key, fill, new THREE.HemisphereLight("#ffffff", "#2b2f2b", 0.3));

    this.rim = new THREE.PointLight(style.accent, 5, 12, 2);
    this.rim.position.set(-3, 2, -3);
    this.scene.add(this.rim);

    this.floor = new THREE.Mesh(new THREE.CircleGeometry(2.2, 64), new THREE.ShadowMaterial({ opacity: 0.3 }));
    this.floor.rotation.x = -Math.PI / 2;
    this.floor.position.y = this.floorY;
    this.floor.receiveShadow = true;
    this.halo = new THREE.Mesh(
      new THREE.RingGeometry(1.75, 1.8, 96),
      new THREE.MeshBasicMaterial({ color: style.accent, transparent: true, opacity: 0.6, depthWrite: false }),
    );
    this.halo.rotation.x = -Math.PI / 2;
    this.haloNext = new THREE.Mesh(
      new THREE.RingGeometry(1.75, 1.8, 96, 1, -Math.PI / 2, 0.0001),
      new THREE.MeshBasicMaterial({ color: style.accent, transparent: true, opacity: 0.85, depthWrite: false }),
    );
    this.haloNext.rotation.x = -Math.PI / 2;
    this.haloNext.visible = false;
    this.haloNext.renderOrder = 1;
    this.ringColor = style.accent;
    this.scene.add(this.floor, this.halo, this.haloNext, this.pivot);

    this.resizeObs = new ResizeObserver(() => this.resize());
    this.resizeObs.observe(container);
    this.interObs = new IntersectionObserver(([entry]) => (this.visible = entry.isIntersecting));
    this.interObs.observe(container);
    this.resize();
    this.loop();
  }

  setStyle(style: StageStyle) {
    this.rim.color.set(style.accent);
  }

  /** Floor ring colour. A change draws the new colour over the old one, counter-clockwise. */
  setRingColor(hex: string) {
    if (hex === this.ringColor) return;
    this.ringColor = hex;
    if (prefersReducedMotion()) {
      (this.halo.material as THREE.MeshBasicMaterial).color.set(hex);
      return;
    }
    (this.haloNext.material as THREE.MeshBasicMaterial).color.set(hex);
    this.ringDraw = 0;
    this.haloNext.visible = true;
  }

  /** Load the product's published GLB asset if it has one, else (or on failure) its procedural demo model. */
  async setModel(ref: ModelRef, color: string, accent: string, asset?: ProductAsset): Promise<ModelResult> {
    const token = ++this.loadToken;
    let obj: THREE.Object3D;
    let result: ModelResult = { source: "procedural", failed: false };
    let recolorer: Recolorer | null = null;
    if (asset) {
      try {
        const gltf = await loadModel(asset.assetUrl, this.renderer);
        if (token !== this.loadToken) {
          disposeObject(gltf.scene);
          return result;
        }
        gltf.scene.traverse((o) => {
          o.castShadow = true;
          o.receiveShadow = true;
          const mesh = o as THREE.Mesh;
          if (mesh.isMesh) mesh.material = Array.isArray(mesh.material) ? mesh.material.map((m) => this.tuneMaterial(m)) : this.tuneMaterial(mesh.material);
        });
        if (asset.recolor) {
          recolorer = new Recolorer(gltf.scene, asset.recolor);
          recolorer.apply(this.bodyColor);
        }
        if (asset.rotation) gltf.scene.rotation.set(...asset.rotation);
        obj = fitToUnit(gltf.scene, 2.3 * (asset.scale ?? 1));
        this.mixer = gltf.animations.length ? new THREE.AnimationMixer(gltf.scene) : null;
        gltf.animations.forEach((clip) => this.mixer?.clipAction(clip).play());
        result = { source: "glb", failed: false };
      } catch (err) {
        console.warn("[atelier] GLB failed, using demo model", asset.assetUrl, err);
        obj = buildProceduralModel(ref.kind, color, accent);
        result = { source: "procedural", failed: true };
      }
    } else {
      obj = buildProceduralModel(ref.kind, color, accent);
      this.mixer = null;
    }
    if (token !== this.loadToken) {
      disposeObject(obj);
      return result;
    }
    // Compile the model's shaders in the background (parallel shader compile)
    // so its first frame does not freeze the page.
    try {
      await this.renderer.compileAsync(obj, this.camera, this.scene);
      await this.uploadTextures(obj, token);
    } catch {}
    if (token !== this.loadToken) {
      disposeObject(obj);
      return result;
    }
    if (this.current) {
      this.pivot.remove(this.current);
      disposeObject(this.current);
    }
    this.current = obj;
    this.recolorer = recolorer;
    // Box in pivot space (measured before parenting, so the pivot's turn is not baked in).
    const box = new THREE.Box3().setFromObject(obj);
    this.corners = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => new THREE.Vector3(i & 1 ? box.max.x : box.min.x, i & 2 ? box.max.y : box.min.y, i & 4 ? box.max.z : box.min.z));
    this.pivot.add(obj);
    this.renderer.shadowMap.needsUpdate = true;
    this.entrance = prefersReducedMotion() ? 1 : 0;
    return result;
  }

  /** Send the model's textures to the GPU a few per frame, instead of all inside its first frame. */
  private async uploadTextures(obj: THREE.Object3D, token: number) {
    const seen = new Set<THREE.Texture>();
    obj.traverse((o) => {
      const mats = (o as THREE.Mesh).material;
      for (const m of Array.isArray(mats) ? mats : mats ? [mats] : [])
        for (const v of Object.values(m)) if (v instanceof THREE.Texture && !v.userData.keep) seen.add(v);
    });
    let n = 0;
    for (const tex of seen) {
      if (token !== this.loadToken) return;
      this.renderer.initTexture(tex);
      if (++n % 2 === 0) await new Promise((r) => requestAnimationFrame(r));
    }
  }

  /**
   * Realism pass on loaded materials. Gems with glass transmission render
   * empty in real time (they show the transparent canvas behind them), so
   * they become faceted, mirror-bright stones; very glossy non-metal surfaces
   * get a little roughness so they read as paint or plastic, not wet glass.
   */
  private tuneMaterial(m: THREE.Material): THREE.Material {
    const std = m as THREE.MeshPhysicalMaterial;
    if (!std.isMeshStandardMaterial) return m;
    // Opaque + transmissive = a cut stone (car windows etc. are alpha-blended and stay as they are).
    if (std.isMeshPhysicalMaterial && std.transmission > 0.5 && !std.transparent) {
      const clear = std.color.r + std.color.g + std.color.b > 2.7;
      const gem = new THREE.MeshPhysicalMaterial({
        name: std.name,
        color: clear ? new THREE.Color("#ffffff") : std.color.clone(),
        metalness: clear ? 1 : 0.55,
        roughness: 0.03,
        flatShading: true,
        envMap: this.envTex,
        envMapIntensity: clear ? 3.2 : 1.8,
        clearcoat: 1,
        clearcoatRoughness: 0.02,
        iridescence: clear ? 0.45 : 0.3,
        iridescenceIOR: 1.9,
        iridescenceThicknessRange: [180, 820],
      });
      m.dispose();
      return gem;
    }
    if (!std.transparent && !std.roughnessMap) {
      if (std.metalness < 0.6 && std.roughness < 0.18) std.roughness = 0.18 + std.roughness * 0.4;
      else if (std.metalness >= 0.6 && std.roughness < 0.06) std.roughness = 0.06;
    }
    return m;
  }

  /** Preview the model's body in another colour; null shows its own colours. */
  setBodyColor(hex: string | null) {
    this.bodyColor = hex;
    this.recolorer?.apply(hex);
  }

  // ── Gesture / pointer input ──
  grabStart() {
    this.grabbing = true;
    this.velX = this.velY = 0;
    this.lastInteract = performance.now();
  }
  /** dx/dy are fractions of the screen. */
  rotateBy(dx: number, dy: number) {
    const k = Math.PI * 2.4;
    this.rotY += dx * k;
    this.rotX = THREE.MathUtils.clamp(this.rotX + dy * k * 0.6, -1.1, 1.1);
    this.velY = dx * k;
    this.velX = dy * k * 0.6;
    this.lastInteract = performance.now();
  }
  grabEnd() {
    this.grabbing = false;
    this.lastInteract = performance.now();
  }
  /** factor > 1 means hands moved apart → zoom in. */
  zoomBy(factor: number) {
    this.distTarget = THREE.MathUtils.clamp(this.distTarget / factor, MIN_DIST, MAX_DIST);
    this.lastInteract = performance.now();
  }
  resetView() {
    this.rotY = -0.6;
    this.rotX = REST_TILT;
    this.velX = this.velY = 0;
    this.distTarget = 6.4;
  }
  /** Raycast against the current model. x/y in normalised device coordinates. */
  hitTest(ndcX: number, ndcY: number) {
    if (!this.current) return false;
    this.raycaster.setFromCamera(new THREE.Vector2(ndcX, ndcY), this.camera);
    return this.raycaster.intersectObject(this.current, true).length > 0;
  }

  dispose() {
    cancelAnimationFrame(this.raf);
    this.loadToken++;
    this.resizeObs.disconnect();
    this.interObs.disconnect();
    if (this.current) disposeObject(this.current);
    this.scene.traverse((o) => (o as THREE.DirectionalLight).shadow?.dispose());
    disposeObject(this.scene);
    this.scene.environment = null;
    this.renderer.domElement.remove();
    if (this.pooled) {
      // Keep the shared renderer (context, environment, compiled shaders) for the next page.
      this.renderer.renderLists.dispose();
      this.kit.busy = false;
      return;
    }
    this.envTex.dispose();
    this.renderer.dispose();
    this.renderer.forceContextLoss();
  }

  private resize() {
    const { clientWidth: w, clientHeight: h } = this.container;
    if (!w || !h) return;
    this.renderer.setSize(w, h, false);
    this.renderer.domElement.style.width = "100%";
    this.renderer.domElement.style.height = "100%";
    this.camera.aspect = w / h;
    // Keep the product fully in frame on tall or narrow layouts.
    this.camera.fov = w / h < 1 ? 32 / Math.max(0.6, w / h) : 32;
    this.camera.updateProjectionMatrix();
  }

  private loop = () => {
    this.raf = requestAnimationFrame(this.loop);
    const now = performance.now();
    if (!this.visible || document.hidden || now - this.lastFrame < 1000 / this.fpsCap - 2) return;
    this.timer.update();
    const dt = Math.min(0.1, this.timer.getDelta());
    this.adapt(now - this.lastFrame);
    this.lastFrame = now;
    this.frameNo++;

    if (!this.grabbing) {
      // Inertia after release, then a gentle idle turntable.
      this.rotY += this.velY;
      this.rotX += this.velX;
      this.velY *= 0.9;
      this.velX *= 0.9;
      this.rotX += (REST_TILT - this.rotX) * 0.02;
      if (now - this.lastInteract > 3500 && !prefersReducedMotion()) this.rotY += dt * 0.35;
    }
    this.pivot.rotation.set(this.rotX, this.rotY, 0);

    if (this.entrance < 1) {
      this.entrance = Math.min(1, this.entrance + dt * 2.2);
      const e = 1 - Math.pow(1 - this.entrance, 3);
      this.pivot.scale.setScalar(0.82 + 0.18 * e);
      this.pivot.position.y = (1 - e) * -0.25;
    }
    if (this.current && !prefersReducedMotion()) this.current.position.y = Math.sin(now / 1400) * 0.02;

    // Keep the floor (shadow + ring) just under the product's lowest point,
    // so it stands on the ground instead of floating high above it.
    if (this.corners.length) {
      this.pivot.updateMatrixWorld();
      let low = Infinity;
      for (const c of this.corners) low = Math.min(low, this.tmp.copy(c).applyMatrix4(this.pivot.matrixWorld).y);
      const target = Math.max(-1.6, low - 0.035);
      this.floorY += (target - this.floorY) * 0.18;
      this.floor.position.y = this.floorY;
      this.halo.position.y = this.floorY + 0.004;
      this.haloNext.position.y = this.floorY + 0.006;
    }
    if (this.ringDraw < 1) {
      this.ringDraw = Math.min(1, this.ringDraw + dt / RING_DRAW_S);
      const e = 1 - Math.pow(1 - this.ringDraw, 3);
      this.haloNext.geometry.dispose();
      this.haloNext.geometry = new THREE.RingGeometry(1.75, 1.8, 96, 1, -Math.PI / 2, Math.max(0.0001, e * Math.PI * 2));
      if (this.ringDraw === 1) {
        (this.halo.material as THREE.MeshBasicMaterial).color.copy((this.haloNext.material as THREE.MeshBasicMaterial).color);
        this.haloNext.visible = false;
      }
    }

    this.dist += (this.distTarget - this.dist) * 0.15;
    // Camera a little higher (≈12° down) now that the product stands level.
    this.camera.position.set(0, this.dist * 0.2, this.dist);
    this.camera.lookAt(0, -0.12, 0);
    this.mixer?.update(dt);
    // The model turns slowly, so its shadow is redrawn every other frame (every frame while held).
    if (this.grabbing || this.frameNo % 2 === 0 || this.entrance < 1) this.renderer.shadowMap.needsUpdate = true;
    this.renderer.render(this.scene, this.camera);
  };

  /** Adaptive quality from the interval between rendered frames. Hitches (> 120 ms, e.g. loading) are ignored. */
  private adapt(interval: number) {
    if (interval > 120 || interval <= 0) return;
    this.winSum += interval;
    this.winN++;
    if (this.winN < 40) return;
    const avg = this.winSum / this.winN;
    this.winSum = this.winN = 0;
    const budget = 1000 / this.fpsCap;
    if (avg > budget * 1.35) {
      this.goodWins = 0;
      if (this.dpr > 1) {
        this.dpr = Math.max(1, this.dpr - 0.25);
        this.renderer.setPixelRatio(this.dpr);
        this.resize();
      } else if (this.fpsCap > 30) this.fpsCap = 30;
    } else if (avg < budget * 1.08 && !this.raisedOnce && this.dpr < this.maxDpr) {
      if (++this.goodWins >= 4) {
        this.raisedOnce = true;
        this.dpr = Math.min(this.maxDpr, this.dpr + 0.25);
        this.renderer.setPixelRatio(this.dpr);
        this.resize();
      }
    }
  }
}
