import * as THREE from "three";
import { acquireKit, releaseKit, type GLKit } from "@/features/viewer/scene/ViewerScene";
import { disposeObject, loadModel } from "@/features/viewer/loaders/assetLoader";
import { prefersReducedMotion } from "@/features/viewer/utilities/webgl";
import type { SceneAsset } from "../spaces";
import { buildDemoHall } from "./demoHall";
import { prepareSceneLook } from "./sceneLook";
import { buildNavGrid, findPath, groundAt, guessSceneScale, isFree, longestView, nearestFree, openestSpot, type NavGrid } from "./navGrid";

export type WalkSource = { kind: "glb"; asset: SceneAsset } | { kind: "demo"; space: "hall" | "interior" };
export type LoadStage = "download" | "prepare";
export interface Pose {
  x: number;
  z: number;
  yaw: number;
}

interface VRState {
  session: XRSession;
  rig: THREE.Group;
  cam: THREE.PerspectiveCamera;
  rays: THREE.XRTargetRaySpace[];
  selects: [THREE.XRTargetRaySpace, () => void][];
  marker: THREE.Mesh;
  /** Extra height when the headset has no floor-level tracking (seated 'local' space). */
  lift: number;
  /** Thumbstick turn must return to the centre before the next snap turn. */
  turnArmed: Map<XRInputSource, boolean>;
  last: number;
  onEnd?: () => void;
}

const SNAP_TURN = Math.PI / 6;

const WALK = 1.45; // m/s
const RUN = 2.9;
const TURN = 1.6; // rad/s
const MAX_DPR = 1.5;

/**
 * First-person walk through a showroom scene (Three.js, no physics engine).
 * Look around by dragging (or a gesture grab), walk with W A S D / arrow
 * keys or the on-screen pad, or tap / pinch a spot to walk there along a
 * path that avoids walls. Height and walls come from a top-down map built
 * once per scene (see navGrid.ts). Frames are drawn only while something
 * moves, so a still view costs nothing.
 */
export class WalkScene {
  readonly renderer: THREE.WebGLRenderer;
  private kit: GLKit;
  private pooled: boolean;
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(70, 1, 0.05, 900);
  private root: THREE.Object3D | null = null;
  private ground: THREE.Mesh | null = null;
  private mixer: THREE.AnimationMixer | null = null;
  private grid: NavGrid | null = null;
  private raycaster = new THREE.Raycaster();
  private loadToken = 0;

  private x = 0;
  private z = 0;
  private y = 1.6;
  private eye = 1.6;
  private yaw = 0;
  private yawGoal = 0;
  private pitch = 0;
  private pitchGoal = 0;
  private vx = 0;
  private vz = 0;
  private path: { x: number; z: number }[] | null = null;
  private strideSign = 0;
  /** Keys / pad: forward, strafe (right +), turn (left +), run. */
  private input = { f: 0, s: 0, t: 0, run: false };
  private keys = new Set<string>();

  private raf = 0;
  private last = 0;
  private dirty = true;
  private dpr = 1;
  private slow = 0;
  private visible = true;
  private resizeObs: ResizeObserver;
  private interObs: IntersectionObserver;
  private poseListener: ((p: Pose) => void) | null = null;
  private lastPose = 0;
  private vr: VRState | null = null;

  constructor(private container: HTMLElement, private theme: "light" | "night") {
    const { kit, pooled } = acquireKit();
    this.kit = kit;
    this.pooled = pooled;
    this.renderer = kit.renderer;
    this.dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR);
    this.renderer.setPixelRatio(this.dpr);
    container.appendChild(this.renderer.domElement);
    this.camera.rotation.order = "YXZ";

    this.scene.environment = kit.envTex;
    this.scene.environmentIntensity = 0.7;
    this.scene.background = new THREE.Color(theme === "night" ? "#060807" : "#e9ede6");
    // Sky light from above, a warm bounce from the floor (so ceilings are not grey), and a key light.
    this.scene.add(new THREE.HemisphereLight("#ffffff", "#bdb5a8", 0.85));
    const sun = new THREE.DirectionalLight("#fff4e6", 1.05);
    sun.position.set(4, 10, 6);
    const fill = new THREE.DirectionalLight("#eef3ff", 0.55);
    fill.position.set(-6, 7, -5);
    this.scene.add(sun, fill);

    this.resizeObs = new ResizeObserver(() => this.resize());
    this.resizeObs.observe(container);
    this.interObs = new IntersectionObserver(([e]) => (this.visible = e.isIntersecting));
    this.interObs.observe(container);
    this.resize();
    window.addEventListener("keydown", this.onKey);
    window.addEventListener("keyup", this.onKey);
    window.addEventListener("blur", this.clearKeys);
    this.last = performance.now();
    this.loop();
  }

  get navGrid() {
    return this.grid;
  }

  /** Load details, for checking a new scene (scale used, map build time). */
  readonly info: { scale: number; gridMs: number; scanned: number } = { scale: 1, gridMs: 0, scanned: 0 };

  get pose(): Pose & { y: number; pitch: number } {
    return { x: this.x, z: this.z, yaw: this.yaw, y: this.y, pitch: this.pitch };
  }

  onPose(fn: ((p: Pose) => void) | null) {
    this.poseListener = fn;
    fn?.({ x: this.x, z: this.z, yaw: this.yaw });
  }

  /** Loads a scene (or the placeholder hall) and places the visitor in it. */
  async load(source: WalkSource, accent: string, progress: (stage: LoadStage, p: number) => void): Promise<{ open: boolean }> {
    const token = ++this.loadToken;
    this.clearScene();
    let root: THREE.Object3D;
    let asset: SceneAsset | null = null;
    let clips: THREE.AnimationClip[] = [];
    if (source.kind === "glb") {
      asset = source.asset;
      progress("download", 0);
      const gltf = await loadModel(asset.url, this.renderer, 10 * 60_000, (e) => {
        if (e.lengthComputable && e.total) progress("download", e.loaded / e.total);
      });
      if (token !== this.loadToken) {
        disposeObject(gltf.scene);
        return { open: false };
      }
      root = gltf.scene;
      clips = gltf.animations;
      root.scale.setScalar(asset.scale ?? guessSceneScale(root));
      this.info.scale = root.scale.x;
    } else {
      root = buildDemoHall(source.space, accent);
    }
    this.eye = asset?.eyeHeight ?? 1.6;
    if (source.kind === "glb") this.info.scanned = prepareSceneLook(root, this.renderer).scanned;
    root.traverse((o) => {
      o.castShadow = o.receiveShadow = false;
    });
    root.updateMatrixWorld(true);
    // Static scenes: no per-frame matrix work for their (often thousands of) nodes.
    if (!clips.length) root.traverse((o) => (o.matrixAutoUpdate = false));

    progress("prepare", 0);
    const t0 = performance.now();
    // Keep 30 cm from walls (plus the near plane), so the view never presses against a surface.
    const grid = await buildNavGrid(root, { floorY: asset?.floorY, ignore: asset?.ignore, radius: 0.3, onProgress: (p) => progress("prepare", p * 0.85) });
    if (token !== this.loadToken) {
      disposeObject(root);
      return { open: false };
    }
    this.grid = grid;
    this.info.gridMs = Math.round(performance.now() - t0);

    const bounds = new THREE.Box3().setFromObject(root);
    const size = bounds.getSize(new THREE.Vector3());
    const mid = bounds.getCenter(new THREE.Vector3());
    let spot: { x: number; z: number } | null = asset?.spawn ? nearestFree(grid, asset.spawn[0], asset.spawn[1]) : null;
    let yaw: number | null = asset?.yawDeg !== undefined ? THREE.MathUtils.degToRad(asset.yawDeg) : null;
    if (grid.open) {
      // A single object: give it a soft floor, and start a few steps in front of it, facing it.
      const r = Math.max(size.x, size.z) * 0.5 + 6;
      const mat = new THREE.MeshStandardMaterial({ color: this.theme === "night" ? "#151a17" : "#dfe3dc", roughness: 0.95 });
      this.ground = new THREE.Mesh(new THREE.CircleGeometry(r, 96), mat);
      this.ground.rotation.x = -Math.PI / 2;
      this.ground.position.set(mid.x, grid.floorY - 0.002, mid.z);
      this.scene.add(this.ground);
      spot ??= nearestFree(grid, mid.x + size.x * 0.35, mid.z + Math.max(size.x, size.z) * 0.5 + 2.4, 8);
      if (spot && yaw === null) yaw = Math.atan2(-(mid.x - spot.x), -(mid.z - spot.z));
    }

    // Where to start (the most open spot), and which way to look (the longest view).
    spot ??= openestSpot(grid) ?? { x: grid.minX + (grid.w * grid.cell) / 2, z: grid.minZ + (grid.h * grid.cell) / 2 };
    this.x = spot.x;
    this.z = spot.z;
    this.yaw = this.yawGoal = yaw ?? longestView(grid, spot.x, spot.z);
    this.pitch = this.pitchGoal = 0;
    this.y = groundAt(grid, this.x, this.z) + this.eye;
    this.vx = this.vz = 0;
    this.path = null;

    // Compile shaders and upload textures before the first frame shows the scene.
    try {
      await this.renderer.compileAsync(root, this.camera, this.scene);
      const textures = new Set<THREE.Texture>();
      root.traverse((o) => {
        const mats = (o as THREE.Mesh).material;
        for (const m of Array.isArray(mats) ? mats : mats ? [mats] : [])
          for (const v of Object.values(m)) if (v instanceof THREE.Texture && !v.userData.keep) textures.add(v);
      });
      let n = 0;
      for (const tex of textures) {
        if (token !== this.loadToken) break;
        this.renderer.initTexture(tex);
        if (++n % 3 === 0) {
          progress("prepare", 0.85 + 0.15 * (n / textures.size));
          await new Promise((r) => requestAnimationFrame(r));
        }
      }
    } catch {
      /* compileAsync is an optimisation only */
    }
    if (token !== this.loadToken) {
      disposeObject(root);
      return { open: false };
    }
    this.root = root;
    this.scene.add(root);
    if (clips.length) {
      this.mixer = new THREE.AnimationMixer(root);
      for (const clip of clips) this.mixer.clipAction(clip).play();
    }
    progress("prepare", 1);
    this.dirty = true;
    this.emitPose(true);
    return { open: grid.open };
  }

  /* ───────────── Input ───────────── */

  /** Continuous movement from the on-screen pad (-1..1). */
  setPad(f: number, s: number, t: number) {
    this.input.f = f;
    this.input.s = s;
    this.input.t = t;
    if (f || s) this.path = null;
  }

  /** Look around; dx, dy are fractions of the view (drag right turns the view left, like grabbing it). */
  look(dx: number, dy: number) {
    this.yaw += dx * 2.4;
    this.yawGoal = this.yaw;
    this.pitch = this.pitchGoal = THREE.MathUtils.clamp(this.pitch + dy * 1.6, -1.2, 1.2);
    this.dirty = true;
  }

  /** One step for a tap on the pad (pinch on a kiosk): walk 1.5 m, or turn 30°. */
  nudge(kind: "forward" | "back" | "left" | "right") {
    if (kind === "left" || kind === "right") {
      this.yawGoal += (kind === "left" ? 1 : -1) * (Math.PI / 6);
      this.dirty = true;
      return;
    }
    this.stride(kind === "forward" ? 1.5 : -1.2);
  }

  /** Two-hand zoom or the mouse wheel: walk forward (factor > 1) or back. */
  zoom(factor: number) {
    this.stride(Math.log(factor) * 4);
  }

  /** A swipe turns the visitor by 40°. */
  turn(direction: "left" | "right") {
    this.yawGoal += (direction === "left" ? 1 : -1) * THREE.MathUtils.degToRad(40);
    this.dirty = true;
  }

  /** Walk straight ahead (or back) by dist metres, stopping at walls; repeated calls add up (wheel, zoom gesture). */
  private stride(dist: number) {
    if (!this.grid || !dist) return;
    const sign = Math.sign(dist);
    const dx = -Math.sin(this.yaw) * sign;
    const dz = -Math.cos(this.yaw) * sign;
    // Continue from the end of the current stride when it goes the same way.
    const goal = this.path?.length === 1 && this.strideSign === sign ? this.path[0] : null;
    const bx = goal ? goal.x : this.x;
    const bz = goal ? goal.z : this.z;
    const ahead = Math.hypot(bx - this.x, bz - this.z);
    const want = Math.min(Math.abs(dist), Math.max(0, 6 - ahead));
    const stepLen = this.grid.cell * 0.5;
    let d = 0;
    while (d + stepLen <= want && isFree(this.grid, bx + dx * (d + stepLen), bz + dz * (d + stepLen))) d += stepLen;
    if (d > 0.01) {
      this.path = [{ x: bx + dx * d, z: bz + dz * d }];
      this.strideSign = sign;
      this.dirty = true;
    }
  }

  setTheme(theme: "light" | "night") {
    this.theme = theme;
    (this.scene.background as THREE.Color).set(theme === "night" ? "#060807" : "#e9ede6");
    if (this.ground) (this.ground.material as THREE.MeshStandardMaterial).color.set(theme === "night" ? "#151a17" : "#dfe3dc");
    this.dirty = true;
  }

  /** Tap / pinch at a point of the view (page pixels): walk to the floor there, or up to the object hit. */
  tapAt(clientX: number, clientY: number) {
    if (!this.root || !this.grid) return;
    const r = this.renderer.domElement.getBoundingClientRect();
    const ndc = new THREE.Vector2(((clientX - r.left) / r.width) * 2 - 1, -((clientY - r.top) / r.height) * 2 + 1);
    this.raycaster.setFromCamera(ndc, this.camera);
    const targets: THREE.Object3D[] = [this.root];
    if (this.ground) targets.push(this.ground);
    const hit = this.raycaster.intersectObjects(targets, true)[0];
    if (!hit) return;
    const p = hit.point;
    const n = hit.face ? hit.face.normal.clone().transformDirection(hit.object.matrixWorld) : new THREE.Vector3(0, 1, 0);
    const floorHit = n.y > 0.6 && p.y < this.y - this.eye + 0.4;
    let dest: { x: number; z: number } | null = null;
    if (floorHit) {
      dest = isFree(this.grid, p.x, p.z) ? { x: p.x, z: p.z } : nearestFree(this.grid, p.x, p.z, 1.5);
    } else {
      // Walk up to the object (a painting, a sculpture) and stop about 1.4 m before it, facing it.
      const ax = this.x - p.x, az = this.z - p.z;
      const len = Math.hypot(ax, az) || 1;
      for (let d = 1.4; d < len && !dest; d += 0.1) {
        const cx = p.x + (ax / len) * d, cz = p.z + (az / len) * d;
        if (isFree(this.grid, cx, cz)) dest = { x: cx, z: cz };
      }
      dest ??= nearestFree(this.grid, p.x, p.z, 3);
      if (dest) this.yawGoal = this.yaw + wrap(Math.atan2(-(p.x - dest.x), -(p.z - dest.z)) - this.yaw);
    }
    if (dest) this.walkTo(dest.x, dest.z);
  }

  /** Walk to a point (metres) along a path round obstacles. */
  walkTo(x: number, z: number) {
    if (!this.grid) return;
    const dest = isFree(this.grid, x, z) ? { x, z } : nearestFree(this.grid, x, z, 2);
    if (!dest) return;
    const path = findPath(this.grid, { x: this.x, z: this.z }, dest);
    if (path?.length) {
      this.path = path;
      this.strideSign = 0;
      this.dirty = true;
    }
  }

  private onKey = (e: KeyboardEvent) => {
    const el = e.target as HTMLElement | null;
    if (el && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName))) return;
    const code = e.code;
    const known = ["KeyW", "KeyA", "KeyS", "KeyD", "KeyQ", "KeyE", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "ShiftLeft", "ShiftRight"];
    if (!known.includes(code)) return;
    if (code.startsWith("Arrow")) e.preventDefault();
    if (e.type === "keydown") this.keys.add(code);
    else this.keys.delete(code);
    if (e.type === "keydown" && !code.startsWith("Shift")) this.path = null;
    this.dirty = true;
  };

  private clearKeys = () => this.keys.clear();

  /* ───────────── VR (WebXR) ───────────── */

  get inVR() {
    return !!this.vr;
  }

  /**
   * Enters the space in a VR headset (WebXR immersive-vr). Must be called from
   * a click. The visitor starts where they stand on screen; pointing a
   * controller (or a pinching hand) at the floor and pulling the trigger jumps
   * there, the thumbstick turns by 30°. Walls come from the same nav map.
   */
  async enterVR(onEnd?: () => void): Promise<boolean> {
    if (this.vr || !navigator.xr || !this.grid) return false;
    const session = await navigator.xr.requestSession("immersive-vr", { optionalFeatures: ["local-floor", "bounded-floor", "hand-tracking"] });
    const r = this.renderer;
    const floorTracked = !session.enabledFeatures || session.enabledFeatures.includes("local-floor");
    r.xr.enabled = true;
    r.xr.setReferenceSpaceType(floorTracked ? "local-floor" : "local");

    const rig = new THREE.Group();
    const cam = new THREE.PerspectiveCamera(70, 1, 0.05, 900);
    rig.add(cam);
    this.scene.add(rig);

    const rays: THREE.XRTargetRaySpace[] = [];
    const selects: [THREE.XRTargetRaySpace, () => void][] = [];
    const rayGeo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 0, -1)]);
    const rayMat = new THREE.LineBasicMaterial({ color: "#a6ff7a", transparent: true, opacity: 0.8 });
    for (let i = 0; i < 2; i++) {
      const c = r.xr.getController(i);
      const line = new THREE.Line(rayGeo, rayMat);
      line.scale.z = 6;
      c.add(line);
      const onSelect = () => this.vrTeleport(c);
      c.addEventListener("select", onSelect);
      selects.push([c, onSelect]);
      rig.add(c);
      rays.push(c);
    }
    const marker = new THREE.Mesh(
      new THREE.RingGeometry(0.22, 0.3, 40).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: "#a6ff7a", transparent: true, opacity: 0.85, depthTest: false }),
    );
    marker.renderOrder = 10;
    marker.visible = false;
    this.scene.add(marker);

    // With floor tracking the rig sits on the scene floor (real head height on top);
    // without it the headset's origin is the head, so lift the rig by eye height.
    const lift = floorTracked ? 0 : this.eye;
    rig.position.set(this.x, groundAt(this.grid, this.x, this.z) + lift, this.z);
    rig.rotation.y = this.yaw;
    this.vr = { session, rig, cam, rays, marker, lift, selects, turnArmed: new Map(), last: performance.now(), onEnd };
    this.path = null;
    this.vx = this.vz = 0;

    cancelAnimationFrame(this.raf);
    session.addEventListener("end", this.leaveVR);
    await r.xr.setSession(session);
    r.setAnimationLoop(this.vrFrame);
    return true;
  }

  exitVR() {
    void this.vr?.session.end();
  }

  private leaveVR = () => {
    const v = this.vr;
    if (!v) return;
    this.vr = null;
    const r = this.renderer;
    r.setAnimationLoop(null);
    r.xr.enabled = false;
    // Carry on on screen from where the visitor stood in VR, facing the same way.
    const head = new THREE.Vector3();
    v.cam.getWorldPosition(head);
    const dir = new THREE.Vector3();
    v.cam.getWorldDirection(dir);
    if (this.grid && isFree(this.grid, head.x, head.z)) {
      this.x = head.x;
      this.z = head.z;
    }
    this.yaw = this.yawGoal = Math.atan2(-dir.x, -dir.z);
    this.pitch = this.pitchGoal = 0;
    for (const [c, fn] of v.selects) c.removeEventListener("select", fn);
    for (const c of v.rays) {
      c.clear();
      v.rig.remove(c);
    }
    this.scene.remove(v.rig, v.marker);
    disposeObject(v.marker);
    this.renderer.setPixelRatio(this.dpr);
    this.resize();
    this.dirty = true;
    this.last = performance.now();
    this.loop();
    this.emitPose(true);
    v.onEnd?.();
  };

  /** Where a controller ray meets the floor the visitor stands on (cheap plane test, then the nav map). */
  private vrAim(c: THREE.Object3D): { x: number; z: number } | null {
    if (!this.grid || !this.vr) return null;
    const origin = new THREE.Vector3().setFromMatrixPosition(c.matrixWorld);
    const dir = new THREE.Vector3(0, 0, -1).transformDirection(c.matrixWorld);
    if (dir.y > -0.05) return null;
    const floor = this.vr.rig.position.y - this.vr.lift;
    const t = (floor - origin.y) / dir.y;
    if (t <= 0 || t > 25) return null;
    const x = origin.x + dir.x * t;
    const z = origin.z + dir.z * t;
    return isFree(this.grid, x, z) ? { x, z } : nearestFree(this.grid, x, z, 0.8);
  }

  private vrTeleport(c: THREE.Object3D) {
    const v = this.vr;
    if (!v || !this.grid) return;
    const dest = this.vrAim(c);
    if (!dest) return;
    // Put the head (not the play-area centre) on the chosen spot.
    const head = v.cam.position.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), v.rig.rotation.y);
    v.rig.position.set(dest.x - head.x, groundAt(this.grid, dest.x, dest.z) + v.lift, dest.z - head.z);
    this.x = dest.x;
    this.z = dest.z;
  }

  private vrSnapTurn(dir: 1 | -1) {
    const v = this.vr;
    if (!v) return;
    // Turn round the head, so the view does not swing sideways.
    const before = new THREE.Vector3();
    v.cam.getWorldPosition(before);
    v.rig.rotation.y += dir * SNAP_TURN;
    v.rig.updateMatrixWorld(true);
    const after = new THREE.Vector3();
    v.cam.getWorldPosition(after);
    v.rig.position.x += before.x - after.x;
    v.rig.position.z += before.z - after.z;
  }

  private vrFrame = (_time: number, frame?: XRFrame) => {
    const v = this.vr;
    if (!v) return;
    const now = performance.now();
    const dt = Math.min(0.05, (now - v.last) / 1000);
    v.last = now;
    if (this.mixer) this.mixer.update(dt);
    // Thumbstick: left / right snaps 30°.
    for (const src of frame?.session.inputSources ?? []) {
      const axes = src.gamepad?.axes;
      if (!axes || axes.length < 4) continue;
      const ax = axes[2];
      const armed = v.turnArmed.get(src) ?? true;
      if (armed && Math.abs(ax) > 0.7) {
        this.vrSnapTurn(ax > 0 ? -1 : 1);
        v.turnArmed.set(src, false);
      } else if (Math.abs(ax) < 0.3) v.turnArmed.set(src, true);
    }
    // Floor marker where the first controller that points at the floor aims.
    let aim: { x: number; z: number } | null = null;
    for (const c of v.rays) {
      if (!c.visible) continue;
      aim = this.vrAim(c);
      if (aim) break;
    }
    v.marker.visible = !!aim;
    if (aim && this.grid) v.marker.position.set(aim.x, groundAt(this.grid, aim.x, aim.z) + 0.02, aim.z);
    this.renderer.render(this.scene, v.cam);
  };

  /* ───────────── Frame loop ───────────── */

  private loop = () => {
    this.raf = requestAnimationFrame(this.loop);
    const now = performance.now();
    const dt = Math.min(0.05, (now - this.last) / 1000);
    if (now - this.last < 1000 / 60 - 2) return;
    this.last = now;
    if (!this.visible || document.hidden) return;
    const moved = this.step(dt);
    if (this.mixer) this.mixer.update(dt);
    if (!moved && !this.dirty && !this.mixer) return;
    this.dirty = false;
    this.camera.position.set(this.x, this.y, this.z);
    this.camera.rotation.set(this.pitch, this.yaw, 0);
    const t0 = performance.now();
    this.renderer.render(this.scene, this.camera);
    this.adapt(performance.now() - t0, dt);
    this.emitPose(false);
  };

  /** Moves the visitor; true while anything changes. */
  private step(dt: number) {
    const k = this.keys;
    const f = this.input.f + (k.has("KeyW") || k.has("ArrowUp") ? 1 : 0) - (k.has("KeyS") || k.has("ArrowDown") ? 1 : 0);
    const s = this.input.s + (k.has("KeyD") ? 1 : 0) - (k.has("KeyA") ? 1 : 0);
    const t = this.input.t + (k.has("ArrowLeft") || k.has("KeyQ") ? 1 : 0) - (k.has("ArrowRight") || k.has("KeyE") ? 1 : 0);
    const run = k.has("ShiftLeft") || k.has("ShiftRight");
    if (t) this.yawGoal += t * TURN * dt;

    // Target velocity: keys / pad, else the path.
    let tx = 0, tz = 0;
    const sin = Math.sin(this.yaw), cos = Math.cos(this.yaw);
    if (f || s) {
      const speed = run ? RUN : WALK;
      const len = Math.hypot(f, s) || 1;
      tx = ((-sin * f + cos * s) / len) * speed;
      tz = ((-cos * f - sin * s) / len) * speed;
    } else if (this.path?.length) {
      const wp = this.path[0];
      const dx = wp.x - this.x, dz = wp.z - this.z;
      const dist = Math.hypot(dx, dz);
      const last = this.path.length === 1;
      if (dist < (last ? 0.04 : 0.25)) {
        this.path.shift();
        if (!this.path.length) this.path = null;
      } else {
        const speed = Math.min(WALK * 1.15, last ? Math.max(0.25, dist * 2.2) : WALK * 1.15);
        tx = (dx / dist) * speed;
        tz = (dz / dist) * speed;
      }
    }
    const ease = 1 - Math.exp(-dt * 9);
    this.vx += (tx - this.vx) * ease;
    this.vz += (tz - this.vz) * ease;
    if (Math.abs(this.vx) < 1e-3 && !tx) this.vx = 0;
    if (Math.abs(this.vz) < 1e-3 && !tz) this.vz = 0;

    let moved = false;
    if ((this.vx || this.vz) && this.grid) {
      const nx = this.x + this.vx * dt;
      const nz = this.z + this.vz * dt;
      // Slide along walls: try the full move, then each axis on its own.
      if (isFree(this.grid, nx, nz)) {
        this.x = nx;
        this.z = nz;
      } else if (isFree(this.grid, nx, this.z)) {
        this.x = nx;
        this.vz = 0;
      } else if (isFree(this.grid, this.x, nz)) {
        this.z = nz;
        this.vx = 0;
      } else {
        this.vx = this.vz = 0;
        this.path = null;
      }
      moved = true;
    }
    const yawEase = prefersReducedMotion() ? 1 : 1 - Math.exp(-dt * 8);
    const dy = this.yawGoal - this.yaw;
    if (Math.abs(dy) > 1e-4) {
      this.yaw += dy * yawEase;
      moved = true;
    } else this.yaw = this.yawGoal;
    if (Math.abs(this.pitchGoal - this.pitch) > 1e-4) {
      this.pitch += (this.pitchGoal - this.pitch) * yawEase;
      moved = true;
    }
    if (this.grid) {
      const goalY = groundAt(this.grid, this.x, this.z) + this.eye;
      if (Math.abs(goalY - this.y) > 1e-3) {
        this.y += (goalY - this.y) * (1 - Math.exp(-dt * 10));
        moved = true;
      }
    }
    return moved;
  }

  private emitPose(force: boolean) {
    const now = performance.now();
    if (!this.poseListener || (!force && now - this.lastPose < 66)) return;
    this.lastPose = now;
    this.poseListener({ x: this.x, z: this.z, yaw: this.yaw });
  }

  /** Lowers the pixel ratio while frames take too long (big scenes on slow GPUs). */
  private adapt(renderMs: number, dt: number) {
    const slowFrame = renderMs > 14 || dt > 0.03;
    this.slow = slowFrame ? this.slow + 1 : Math.max(0, this.slow - 1);
    // Never below 1: under that, scanned textures turn to mush.
    if (this.slow > 24 && this.dpr > 1) {
      this.slow = 0;
      this.dpr = Math.max(1, this.dpr - 0.25);
      this.renderer.setPixelRatio(this.dpr);
      this.resize();
    }
  }

  private resize() {
    if (this.renderer.xr.isPresenting) return; // the headset sets the size while in VR
    const { clientWidth: w, clientHeight: h } = this.container;
    if (!w || !h) return;
    this.renderer.setSize(w, h, false);
    this.renderer.domElement.style.width = "100%";
    this.renderer.domElement.style.height = "100%";
    this.camera.aspect = w / h;
    // About 90° across, like a person's natural view; wider made near things balloon at the edges.
    this.camera.fov = THREE.MathUtils.clamp(THREE.MathUtils.radToDeg(2 * Math.atan(1 / (w / h))), 50, 78);
    this.camera.updateProjectionMatrix();
    this.dirty = true;
  }

  private clearScene() {
    if (this.root) {
      this.scene.remove(this.root);
      disposeObject(this.root);
      this.root = null;
    }
    if (this.ground) {
      this.scene.remove(this.ground);
      disposeObject(this.ground);
      this.ground = null;
    }
    this.mixer?.stopAllAction();
    this.mixer = null;
    this.grid = null;
    this.path = null;
  }

  dispose() {
    if (this.vr) {
      const s = this.vr.session;
      this.vr.onEnd = undefined;
      this.leaveVR();
      void s.end().catch(() => {});
    }
    cancelAnimationFrame(this.raf);
    this.loadToken++;
    window.removeEventListener("keydown", this.onKey);
    window.removeEventListener("keyup", this.onKey);
    window.removeEventListener("blur", this.clearKeys);
    this.resizeObs.disconnect();
    this.interObs.disconnect();
    this.clearScene();
    disposeObject(this.scene);
    this.scene.environment = null;
    releaseKit(this.kit, this.pooled);
  }
}

const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
