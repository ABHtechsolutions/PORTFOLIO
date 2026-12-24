import * as THREE from "three";
import { GRIP, J } from "./body";
import { EYE, HEAD } from "./head";
import { makePaint } from "./paint";
import { BONES, type Bone, type P3 } from "./sculpt";
import { sculptPerson, type PersonSpec, type Shape } from "./shape";
export type { PersonSpec } from "./shape";


/** The shop owner. */
export const SHOP: PersonSpec = {
  id: "shop-owner", look: { skin: "#CF9C7C", freckles: 46, iris: ["#d98a3c", "#8a4a1c", "#3a1a0a"] }, face: { width: 1, jaw: 0.33, nose: 1, cheek: 1 }, hair: ["#2A1610", "#7A4527"], lip: "#C5625A", brow: "#2A1711", lash: 1,
  outfit: { shirt: "#F4EADB", stripe: "#C9B79E", apron: "#EE6A22", trim: "#FFD9A8", trousers: "#3C5474", shoe: "#FBF6EC", sole: "#FFFFFF", lace: "#FFFFFF", sock: "#F2B33D" },
};
const mirror = (p: P3): P3 => [-p[0], p[1], p[2]];
const REST: Record<Bone, [Bone | null, P3]> = {
  root: [null, [0, 0, 0]], hips: ["root", [0, J.hips, 0]], spine: ["hips", [0, J.spine, 0]], chest: ["spine", [0, J.chest, 0]], neck: ["chest", [0, J.neck, -0.012]], head: ["neck", [0, J.head, 0]],
  lidL: ["head", [EYE.x, HEAD[1] + EYE.y, HEAD[2] + EYE.z]], lidR: ["head", [-EYE.x, HEAD[1] + EYE.y, HEAD[2] + EYE.z]], browL: ["head", [0.09, HEAD[1] + 0.09, HEAD[2] + 0.18]], browR: ["head", [-0.09, HEAD[1] + 0.09, HEAD[2] + 0.18]], bun: ["head", [0, 2.0, -0.13]], lockL: ["head", [0.17, 1.92, 0.07]], lockR: ["head", [-0.17, 1.92, 0.07]],
  armL: ["chest", J.arm], foreL: ["armL", J.fore], handL: ["foreL", J.hand], armR: ["chest", mirror(J.arm)], foreR: ["armR", mirror(J.fore)], handR: ["foreR", mirror(J.hand)],
  legL: ["hips", J.leg], shinL: ["legL", J.shin], footL: ["shinL", J.foot], toeL: ["footL", J.toe], legR: ["hips", mirror(J.leg)], shinR: ["legR", mirror(J.shin)], footR: ["shinR", mirror(J.foot)], toeR: ["footR", mirror(J.toe)], hem: ["hips", [0, 0.95, 0]], bag: ["spine", [-0.19, 1.1, 0]], carry: ["handL", GRIP],
};

export type Person = { root: THREE.Group; bone: Record<Bone, THREE.Bone>; rest: Record<Bone, THREE.Vector3>; mood: (smile: number, open: number, round?: number) => void; gaze: (x: number, y: number) => void; triangles: number; dispose: () => void };

/** Builds one person: every surface is sculpted (here, or beforehand by the worker), joined into five meshes and hung on one skeleton. `fine` is 1 up close, less far away. */
export function makePerson(spec: PersonSpec, fine = 1, shape: Shape = sculptPerson(spec, fine)): Person {
  const paint = makePaint(spec.look, fine < 0.4 ? 0.25 : 1), root = new THREE.Group(), bone = {} as Record<Bone, THREE.Bone>, rest = {} as Record<Bone, THREE.Vector3>;
  for (const b of BONES) { const [up, p] = REST[b], o = (bone[b] = new THREE.Bone()); o.name = b; const q = up ? REST[up][1] : [0, 0, 0]; o.position.set(p[0] - q[0], p[1] - q[1], p[2] - q[2]); rest[b] = o.position.clone(); if (up) bone[up].add(o); else root.add(o); }
  root.updateMatrixWorld(true); const skeleton = new THREE.Skeleton(BONES.map((b) => bone[b])), meshes: THREE.SkinnedMesh[] = []; let triangles = 0;
  for (const [slot, g] of shape) { const m = new THREE.SkinnedMesh(g, paint[slot]); m.bind(skeleton, new THREE.Matrix4()); m.frustumCulled = false; m.castShadow = m.receiveShadow = slot !== "eye"; m.receiveShadow = true; root.add(m); meshes.push(m); triangles += g.index!.count / 3; }
  const shine = [-1, 1].map((k) => { const g = new THREE.Group(), glow = new THREE.MeshBasicMaterial({ color: "#ffffff", toneMapped: false }); for (const [x, y, r] of [[0.021, 0.026, 0.0112], [-0.02, -0.022, 0.0052]]) { const m = new THREE.Mesh(new THREE.CircleGeometry(r, 20), glow), z = Math.sqrt((EYE.r * 1.012) ** 2 - x * x - y * y); m.position.set(x, y, z); m.lookAt(x * 2, y * 2, z * 2); g.add(m); } const h = REST.head[1]; g.position.set(k * EYE.x - h[0], HEAD[1] + EYE.y - h[1], HEAD[2] + EYE.z - h[2]); bone.head.add(g); return g; });
  const iris = paint.textures[1];
  return {
    root, bone, rest, triangles, mood: (a, b, c = 0) => { for (const m of meshes) if (m.morphTargetInfluences?.length) { m.morphTargetInfluences[0] = a; m.morphTargetInfluences[1] = b; m.morphTargetInfluences[2] = c; } },
    gaze: (x, y) => { iris.offset.set(-x * 0.16, -y * 0.12); },
    dispose: () => { meshes.forEach((m) => m.geometry.dispose()); shine.forEach((g) => g.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) { m.geometry.dispose(); (m.material as THREE.Material).dispose(); } })); paint.textures.forEach((t) => t.dispose()); for (const k of ["skin", "cloth", "hair", "gloss", "eye"] as const) paint[k].dispose(); skeleton.dispose(); },
  };
}
