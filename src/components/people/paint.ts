import * as THREE from "three";
import { dice } from "./sculpt";

const draw = (w: number, h: number, f: (g: CanvasRenderingContext2D) => void, color = true, k = 1) => { const c = document.createElement("canvas"); c.width = w * k; c.height = h * k; const x = c.getContext("2d")!; x.scale(k, k); f(x); const t = new THREE.CanvasTexture(c); if (color) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
const blot = (g: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, c: string, hard = 0) => { g.save(); g.translate(x, y); g.scale(rx, ry); const r = g.createRadialGradient(0, 0, hard, 0, 0, 1); r.addColorStop(0, c); r.addColorStop(1, c.replace(/[\d.]+\)$/, "0)")); g.fillStyle = r; g.beginPath(); g.arc(0, 0, 1, 0, 7); g.fill(); g.restore(); };

/** Colour that sits in the skin: blush on the cheeks, nose and chin, soft lids and a few freckles. White means "plain skin". */
export function facePaint(freckles: number, seed = 3, size = 1) {
  return draw(1024, 1024, (g) => {
    const X = (x: number) => (x / 0.5 + 0.5) * 1024, Y = (y: number) => (0.5 - y / 0.6) * 1024, R = dice(seed); g.fillStyle = "#fff"; g.fillRect(0, 0, 1024, 1024);
    for (const k of [-1, 1]) { blot(g, X(k * 0.112), Y(-0.078), 118, 92, "rgba(255,140,122,.27)"); blot(g, X(k * 0.12), Y(-0.07), 60, 46, "rgba(255,128,112,.08)"); blot(g, X(k * 0.09), Y(0.052), 130, 34, "rgba(214,120,92,.26)"); blot(g, X(k * 0.092), Y(-0.062), 110, 24, "rgba(206,120,96,.16)"); blot(g, X(k * 0.0105), Y(-0.0705), 11, 7, "rgba(120,45,32,.75)", 0.25); g.save(); g.lineCap = "round"; g.strokeStyle = "rgba(150,78,58,.5)"; g.lineWidth = 5; g.filter = "blur(1.6px)"; g.beginPath(); for (let i = 0; i <= 14; i++) { const t = (i / 14 - 0.5) * 2; g.lineTo(X(k * 0.09 + t * 0.058), Y(0.067 - 0.02 * t * t)); } g.stroke(); g.restore(); blot(g, X(k * 0.054), Y(-0.126), 16, 18, "rgba(190,95,75,.14)"); }
    blot(g, X(0), Y(-0.05), 62, 46, "rgba(255,128,108,.28)"); blot(g, X(0), Y(-0.225), 90, 50, "rgba(255,130,105,.2)"); blot(g, X(0), Y(-0.166), 60, 14, "rgba(170,85,65,.22)"); blot(g, X(0), Y(0.2), 420, 70, "rgba(160,85,60,.18)");
    for (let i = 0; i < freckles; i++) { const k = i % 2 ? 1 : -1, x = k * (0.02 + R() * 0.12), y = -0.045 - R() * 0.05 + (Math.abs(x) - 0.07) * 0.12; blot(g, X(x), Y(y), 3 + R() * 3, 3 + R() * 2.6, `rgba(140,72,44,${(0.25 + R() * 0.3).toFixed(2)})`, 0.4); }
  }, true, size);
}
/** A large iris made of fine fibres, with a dark ring, a wide pupil and a warm glow at the bottom. */
export function irisPaint(light: string, mid: string, deep: string, size = 1) {
  return draw(512, 512, (g) => {
    const R = dice(11), c = 256, I = 170, P = 80; g.fillStyle = "#f7f2ec"; g.fillRect(0, 0, 512, 512); const v = g.createRadialGradient(c, c, 150, c, c, 256); v.addColorStop(0, "rgba(255,255,255,0)"); v.addColorStop(0.7, "rgba(206,170,158,.16)"); v.addColorStop(1, "rgba(180,120,108,.55)"); g.fillStyle = v; g.fillRect(0, 0, 512, 512);
    g.save(); g.beginPath(); g.arc(c, c, I, 0, 7); g.clip(); const b = g.createRadialGradient(c, c + 40, 20, c, c, I); b.addColorStop(0, mid); b.addColorStop(0.62, mid); b.addColorStop(1, deep); g.fillStyle = b; g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 620; i++) { const a = R() * 6.283, r0 = P * (0.86 + R() * 0.3), r1 = I * (0.6 + R() * 0.38), low = 0.5 + 0.5 * Math.sin(a), k = R(); g.strokeStyle = k < 0.62 ? light : k < 0.8 ? "#ffe2a8" : deep; g.globalAlpha = (0.1 + 0.4 * R()) * (0.45 + 0.75 * low); g.lineWidth = 0.8 + R() * 2; g.beginPath(); g.moveTo(c + Math.cos(a) * r0, c + Math.sin(a) * r0); const m = a + (R() - 0.5) * 0.09; g.quadraticCurveTo(c + Math.cos(m) * (r0 + r1) * 0.5, c + Math.sin(m) * (r0 + r1) * 0.5, c + Math.cos(a) * r1, c + Math.sin(a) * r1); g.stroke(); }
    g.globalAlpha = 1; blot(g, c, c + 86, 108, 62, "rgba(255,196,110,.5)"); blot(g, c, c - 130, 190, 110, "rgba(20,8,4,.62)"); g.lineWidth = 17; g.strokeStyle = "rgba(24,10,5,.72)"; g.filter = "blur(5px)"; g.beginPath(); g.arc(c, c, I - 3, 0, 7); g.stroke(); g.filter = "none"; blot(g, c, c, P * 1.35, P * 1.35, "rgba(20,8,4,.85)", 0.55); g.fillStyle = "#0b0504"; g.beginPath(); g.arc(c, c, P, 0, 7); g.fill(); g.restore();
  }, true, size);
}
/** Woven cloth, as a bump texture that repeats. */
export function weave() {
  const t = draw(256, 256, (g) => { const im = g.createImageData(256, 256), R = dice(5); for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) { const u = (x / 256) * Math.PI * 2 * 32, w = (y / 256) * Math.PI * 2 * 32, over = Math.sin(u / 2) * Math.sin(w / 2) > 0, h = over ? Math.abs(Math.sin(u)) : Math.abs(Math.sin(w)), v = 120 + h * 95 + R() * 34; im.data.set([v, v, v, 255], (y * 256 + x) * 4); } g.putImageData(im, 0, 0); }, false);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1.6, 1.6); return t;
}
/** Fine streaks that run along each lock, so it catches the light like many hairs. */
export function strands() {
  const t = draw(256, 16, (g) => { const R = dice(9); for (let x = 0; x < 256; x++) { const v = Math.round(90 + 60 * Math.sin(x * 0.42) * Math.sin(x * 0.17 + 1) + R() * 95); g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(x, 0, 1, 16); } }, false); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
export type Look = { skin: string; freckles: number; iris: [string, string, string] };
let shared: { cloth: THREE.Texture; hair: THREE.Texture } | null = null; // every person wears the same weave, so it is drawn once and kept
export function makePaint(l: Look, size = 1) {
  shared ??= { cloth: weave(), hair: strands() }; const face = facePaint(l.freckles, 3, size), iris = irisPaint(...l.iris, size), { cloth, hair } = shared, col = (c: string) => new THREE.Color(c);
  const skin = new THREE.MeshPhysicalMaterial({ color: col(l.skin), map: face, vertexColors: true, roughness: 0.52, sheen: 0.3, sheenRoughness: 0.45, sheenColor: col("#ff8a66"), clearcoat: 0.16, clearcoatRoughness: 0.42 });
  // light passes a little through skin: the shadow edge turns warm instead of grey
  skin.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace("#include <opaque_fragment>", "float edgeV = 1.0 - saturate(dot(normalize(vViewPosition), normal)); float lit = dot(reflectedLight.directDiffuse, vec3(0.34)) / max(0.08, dot(diffuseColor.rgb, vec3(0.34))), dusk = smoothstep(0.02, 0.22, lit) * (1.0 - smoothstep(0.22, 0.62, lit)), thin = clamp((vColor.r - vColor.g) * 3.2 - 0.35, 0.0, 1.0); outgoingLight += diffuseColor.rgb * (vec3(0.13, 0.035, 0.02) * (0.35 + 0.9 * edgeV * edgeV) + vec3(0.17, 0.03, 0.0) * dusk) + vec3(0.2, 0.035, 0.015) * thin * (0.4 + 0.6 * edgeV);\n#include <opaque_fragment>"); };
  const fabric = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.92, bumpMap: cloth, bumpScale: 0.55, sheen: 0.12, sheenRoughness: 0.7, sheenColor: col("#fff3e4"), side: THREE.DoubleSide });
  // fuzz: the edges of soft cloth catch light in their own colour
  fabric.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace("#include <opaque_fragment>", "float fuzz = 1.0 - saturate(dot(normalize(vViewPosition), normal)); outgoingLight += (diffuseColor.rgb * 0.85 + 0.05) * fuzz * fuzz * fuzz * 0.42;\n#include <opaque_fragment>"); };
  return {
    skin, cloth: fabric,
    hair: new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.5, bumpMap: hair, bumpScale: 1.1, sheen: 0.4, sheenRoughness: 0.4, sheenColor: col("#b97a4c") }),
    gloss: new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.38, clearcoat: 0.45, clearcoatRoughness: 0.25 }),
    eye: new THREE.MeshPhysicalMaterial({ map: iris, vertexColors: true, roughness: 0.28, clearcoat: 1, clearcoatRoughness: 0.02, envMapIntensity: 1.2 }),
    textures: [face, iris],
  };
}
export type Paint = ReturnType<typeof makePaint>;
