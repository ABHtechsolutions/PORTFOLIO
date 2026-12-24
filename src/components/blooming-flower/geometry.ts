import * as THREE from "three";

export type PetalKind = "petal" | "sepal" | "leaf";

export interface PetalShape {
  kind: PetalKind;
  /** max width / length */
  widthRatio: number;
  /** 0 round tip .. 1 pointed tip */
  pointiness: number;
  /** edge frill amount */
  ruffle: number;
  /** cross-section curvature */
  cup: number;
  phase: number;
  /** lopsided widest point */
  skew: number;
  thickness: number;
}

const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/**
 * Procedural petal / sepal / leaf surface. The blade grows along +Y (0..1) and is
 * cupped towards -Z. It is a closed shell: a front and a back surface that meet at
 * the edges, so petals have a real, tapering thickness.
 */
export function buildPetalGeometry(s: PetalShape, nu = 30, nv = 14): THREE.BufferGeometry {
  const pos: number[] = [];
  const uvs: number[] = [];
  const idx: number[] = [];
  const rows = nu + 1;
  const cols = nv + 1;

  const profile = (u: number) => {
    const round = Math.pow(Math.max(Math.sin(Math.PI * Math.pow(u, s.kind === "leaf" ? 0.85 : 0.7)), 0), s.kind === "leaf" ? 0.9 : 0.6);
    const tri = Math.pow(Math.max(Math.min(u / 0.55, 1) * Math.min((1 - u) / 0.45, 1), 0), 0.85);
    return round * (1 - s.pointiness) + tri * s.pointiness;
  };

  const point = (u: number, v: number, side: number): [number, number, number] => {
    const halfW = 0.5 * s.widthRatio * profile(u);
    const x = v * halfW + s.skew * (u - 0.5) * halfW * 0.3;
    const av = Math.abs(v);
    let z: number;
    if (s.kind === "leaf") {
      z = -s.cup * av * halfW * 1.1 + 0.1 * u * u;
      z += s.ruffle * Math.sin(u * 9 + s.phase) * av * halfW * 0.4;
    } else {
      z = -s.cup * v * v * halfW * smooth(0, 0.35, u) * 1.6;
      z += s.ruffle * Math.sin(u * 11 + s.phase + v * 2.2) * Math.pow(av, 2.5) * halfW * smooth(0.3, 0.8, u);
      z += 0.07 * u * u * u;
    }
    const t = s.thickness * (0.35 + 0.65 * (1 - Math.pow(av, 2.2))) * (1 - u * 0.65) * smooth(0, 0.06, u) * (1 - smooth(0.96, 1, u));
    return [x, u, z + side * t];
  };

  for (const side of [1, -1]) {
    const off = pos.length / 3;
    for (let i = 0; i < rows; i++) {
      const u = i / nu;
      for (let j = 0; j < cols; j++) {
        const v = (j / nv) * 2 - 1;
        const p = point(u, v, side);
        pos.push(p[0], p[1], p[2]);
        uvs.push(v * 0.5 + 0.5, u);
      }
    }
    for (let i = 0; i < nu; i++) {
      for (let j = 0; j < nv; j++) {
        const a = off + i * cols + j;
        const b = a + 1;
        const c = a + cols;
        const d = c + 1;
        if (side === 1) idx.push(a, b, c, b, d, c);
        else idx.push(a, c, b, b, c, d);
      }
    }
  }

  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  g.computeBoundingSphere();
  return g;
}

export interface PetalUniforms {
  uBend: { value: number };
  uTime: { value: number };
  uWind: { value: number };
  uSeed: { value: number };
  uBase: { value: THREE.Color };
  uTip: { value: THREE.Color };
}

/**
 * One material per petal (its own colours and bend). They share a single compiled
 * program through customProgramCacheKey, so the GPU cost is one shader.
 */
export function createPetalMaterial(base: THREE.Color, tip: THREE.Color, seed: number, kind: PetalKind) {
  const uniforms: PetalUniforms = {
    uBend: { value: 0 },
    uTime: { value: 0 },
    uWind: { value: 0 },
    uSeed: { value: seed },
    uBase: { value: base.clone() },
    uTip: { value: tip.clone() },
  };
  const mat = new THREE.MeshPhysicalMaterial({
    color: "#ffffff",
    roughness: kind === "leaf" ? 0.5 : 0.58,
    metalness: 0,
    side: THREE.DoubleSide,
    sheen: kind === "leaf" ? 0.3 : 1,
    sheenRoughness: 0.45,
    sheenColor: tip.clone().lerp(new THREE.Color("#ffffff"), 0.35),
    clearcoat: kind === "leaf" ? 0.25 : 0.08,
    clearcoatRoughness: 0.5,
  });
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace(
        "#include <common>",
        `#include <common>
         uniform float uBend; uniform float uTime; uniform float uWind; uniform float uSeed;
         varying vec2 vP;`,
      )
      .replace(
        "#include <beginnormal_vertex>",
        `#include <beginnormal_vertex>
         float uu = clamp(position.y, 0.0, 1.0);
         float bAng = uBend * uu * uu;
         float bc = cos(bAng); float bs = sin(bAng);
         objectNormal = vec3(objectNormal.x, objectNormal.y * bc - objectNormal.z * bs, objectNormal.y * bs + objectNormal.z * bc);`,
      )
      .replace(
        "#include <begin_vertex>",
        `vec3 transformed = vec3(position.x, position.y * bc - position.z * bs, position.y * bs + position.z * bc);
         float fl = sin(uTime * 1.6 + uu * 3.0 + uSeed) + 0.5 * sin(uTime * 2.7 + uu * 5.0 + uSeed * 1.7);
         transformed.z += fl * uWind * uu * uu;
         transformed.x += sin(uTime * 1.2 + uSeed * 2.0 + uu * 2.0) * uWind * 0.35 * uu * uu;
         vP = uv;`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", `#include <common>\n uniform vec3 uBase; uniform vec3 uTip; varying vec2 vP;`)
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>
         float gU = smoothstep(0.0, 1.0, vP.y);
         vec3 pc = mix(uBase, uTip, pow(gU, 1.15));
         float edge = smoothstep(0.55, 1.0, abs(vP.x * 2.0 - 1.0));
         pc = mix(pc, uTip * 1.05, edge * 0.3);
         float fan = (vP.x * 2.0 - 1.0) / (0.12 + vP.y * 0.9);
         float vein = smoothstep(0.8, 1.0, abs(sin(fan * 9.0)));
         pc *= 1.0 - 0.075 * vein * (1.0 - gU * 0.5);
         diffuseColor.rgb = pc;`,
      );
  };
  mat.customProgramCacheKey = () => "valt-bloom-petal";
  return { mat, uniforms };
}
