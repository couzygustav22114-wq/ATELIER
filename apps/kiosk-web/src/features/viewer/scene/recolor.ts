import * as THREE from "three";
import type { RecolorSpec } from "@/types/assets";

/**
 * Body-colour preview for a loaded GLB. Only the materials named in the
 * asset's RecolorSpec change; trims, glass, tyres, soles and so on keep their
 * original look. Untextured materials simply take the new colour. Textured
 * ones are recoloured in the shader so their texture detail survives:
 *   paint – the texture's light and shade, re-tinted to the new colour;
 *   hue   – only coloured areas take the new hue; whites, greys and blacks stay.
 * Passing null restores the original colours.
 */
/** Lit (standard/physical) and unlit (basic) glTF materials both have a colour and a map. */
type ColourMaterial = THREE.MeshStandardMaterial | THREE.MeshBasicMaterial;
const isColourMaterial = (m: THREE.Material): m is ColourMaterial =>
  (m as THREE.MeshStandardMaterial).isMeshStandardMaterial === true || (m as THREE.MeshBasicMaterial).isMeshBasicMaterial === true;

interface Target {
  mat: ColourMaterial;
  original: THREE.Color;
  uniforms?: { uTint: { value: THREE.Color }; uOn: { value: number } };
}

const LUMA = new THREE.Vector3(0.2126, 0.7152, 0.0722);

function averageOfTexture(tex: THREE.Texture | null): THREE.Color | null {
  const img = tex?.image as CanvasImageSource & { width?: number; height?: number } | undefined;
  if (!img || !img.width) return null;
  try {
    const n = 24;
    const cv = document.createElement("canvas");
    cv.width = cv.height = n;
    const ctx = cv.getContext("2d", { willReadFrequently: true });
    if (!ctx) return null;
    ctx.drawImage(img, 0, 0, n, n);
    const d = ctx.getImageData(0, 0, n, n).data;
    const sum = new THREE.Color(0, 0, 0);
    const c = new THREE.Color();
    let count = 0;
    for (let i = 0; i < d.length; i += 4) {
      if (d[i + 3] < 16) continue;
      c.setRGB(d[i] / 255, d[i + 1] / 255, d[i + 2] / 255, THREE.SRGBColorSpace);
      sum.r += c.r; sum.g += c.g; sum.b += c.b;
      count++;
    }
    return count ? sum.multiplyScalar(1 / count) : null;
  } catch {
    return null;
  }
}

const HSV = /* glsl */ `
vec3 atl_rgb2hsv(vec3 c) {
  vec4 K = vec4(0.0, -1.0 / 3.0, 2.0 / 3.0, -1.0);
  vec4 p = mix(vec4(c.bg, K.wz), vec4(c.gb, K.xy), step(c.b, c.g));
  vec4 q = mix(vec4(p.xyw, c.r), vec4(c.r, p.yzx), step(p.x, c.r));
  float d = q.x - min(q.w, q.y);
  float e = 1.0e-10;
  return vec3(abs(q.z + (q.w - q.y) / (6.0 * d + e)), d / (q.x + e), q.x);
}
vec3 atl_hsv2rgb(vec3 c) {
  vec4 K = vec4(1.0, 2.0 / 3.0, 1.0 / 3.0, 3.0);
  vec3 p = abs(fract(c.xxx + K.xyz) * 6.0 - K.www);
  return c.z * mix(K.xxx, clamp(p - K.xxx, 0.0, 1.0), c.y);
}
`;

export class Recolorer {
  private targets: Target[] = [];

  constructor(root: THREE.Object3D, private spec: RecolorSpec) {
    const names = new Set(spec.materials);
    const done = new Set<THREE.Material>();
    root.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (!mesh.isMesh) return;
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      for (const m of mats) {
        if (!isColourMaterial(m) || done.has(m) || !names.has(m.name)) continue;
        done.add(m);
        this.targets.push(this.prepare(m));
      }
    });
  }

  get size() {
    return this.targets.length;
  }

  private prepare(mat: ColourMaterial): Target {
    const target: Target = { mat, original: mat.color.clone() };
    if (!mat.map) return target;
    const avg = averageOfTexture(mat.map) ?? new THREE.Color(0.5, 0.5, 0.5);
    const avgLum = Math.max(0.004, avg.r * LUMA.x + avg.g * LUMA.y + avg.b * LUMA.z);
    const avgV = Math.max(0.02, Math.max(avg.r, avg.g, avg.b));
    const uniforms = {
      uTint: { value: new THREE.Color(1, 1, 1) },
      uOn: { value: 0 },
    };
    const mode = this.spec.mode === "hue" ? 2 : 1;
    const strength = this.spec.strength ?? 1;
    const keepDark = !!this.spec.keep?.dark;
    const keepColor = !!this.spec.keep?.color;
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uTint = uniforms.uTint;
      shader.uniforms.uOn = uniforms.uOn;
      shader.fragmentShader = shader.fragmentShader
        .replace(
          "#include <common>",
          `#include <common>
uniform vec3 uTint;
uniform float uOn;
${HSV}`,
        )
        .replace(
          "#include <map_fragment>",
          `#ifdef USE_MAP
  vec4 sampledDiffuseColor = texture2D( map, vMapUv );
  vec3 atlC = sampledDiffuseColor.rgb;
  if ( uOn > 0.5 ) {
    ${mode === 1
      ? `float atlLum = dot( atlC, vec3( 0.2126, 0.7152, 0.0722 ) );
    float atlK = clamp( atlLum / ${avgLum.toFixed(5)}, 0.55, 1.6 );
    float atlMask = ${strength.toFixed(3)};
    ${keepDark ? "atlMask *= smoothstep( 0.025, 0.11, atlLum );" : ""}
    ${keepColor ? "atlMask *= 1.0 - smoothstep( 0.2, 0.42, atl_rgb2hsv( atlC ).y );" : ""}
    atlC = mix( atlC, uTint * atlK, atlMask );`
      : `vec3 atlH = atl_rgb2hsv( atlC );
    vec3 atlT = atl_rgb2hsv( uTint );
    float atlMask = smoothstep( 0.10, 0.28, atlH.y ) * ${strength.toFixed(3)};
    vec3 atlN = atl_hsv2rgb( vec3( atlT.x, mix( atlH.y, atlT.y, 0.55 ), atlH.z * mix( 1.0, atlT.z / ${avgV.toFixed(5)}, 0.45 ) ) );
    atlC = mix( atlC, atlN, atlMask );`}
  }
  sampledDiffuseColor.rgb = atlC;
  diffuseColor *= sampledDiffuseColor;
#endif`,
        );
    };
    mat.customProgramCacheKey = () => `atelier-recolor-${mode}-${avgLum.toFixed(4)}-${avgV.toFixed(4)}-${strength}-${keepDark}-${keepColor}`;
    mat.needsUpdate = true;
    target.uniforms = uniforms;
    return target;
  }

  /** hex = new body colour; null = the model's original colours. */
  apply(hex: string | null) {
    for (const t of this.targets) {
      if (t.uniforms) {
        t.uniforms.uOn.value = hex ? 1 : 0;
        if (hex) t.uniforms.uTint.value.set(hex);
      } else {
        if (hex) t.mat.color.set(hex);
        else t.mat.color.copy(t.original);
      }
    }
  }
}
