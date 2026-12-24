"use client";
/* eslint-disable react-hooks/immutability -- bones, camera and card masks are mutable three.js values moved by the scroll driver on purpose */
import { useEffect, useRef, useState } from "react";
import { Canvas, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { getCharacter } from "@/components/characters/config";
import { GL, sharp, Studio } from "@/components/characters/Studio";
import { specOf } from "@/components/people/cast";
import { Gait, STANCE, STRIDE } from "@/components/people/gait";
import { makePerson, type Person } from "@/components/people/person";
import { Sculptor } from "@/components/people/sculptor";
import type { AudienceId } from "@/data/audiences";
import { clamp, mix } from "@/components/people/sculpt";
import { soft } from "./deck";
import { ARM, facing, reach } from "@/components/people/pose";
import { warmUp } from "@/lib/warmUp";

/** Where one card is, in pixels from the top left corner of the picture. It turns by `turn` radians around the point (x, y + py) on its left edge. */
export type Card = { on: boolean; x: number; y: number; w: number; h: number; py: number; turn: number; speed: number };
export type Frame = { t: number; dt: number; cards: Card[]; pull: number; /** Card at rest in the centre, and for how long. */ rest: number; calm: number; top: boolean; space: number; floor: number };
export type Painter = { draw: (f: Frame) => void; /** 1 while both hands are on the card. */ held: () => number };
type Props = { who: readonly AudienceId[]; low: boolean; onReady: (p: Painter) => void };
type Man = { p: Person; gait: Gait; root: THREE.Group; tall: number; phase: number; wave: number; yaw: number; lean: number; look: number; stance: number; nod: [number, number] };
const V = () => new THREE.Vector3(), UP = 1, REACH = STRIDE * STANCE;

function shadowMap() { const c = document.createElement("canvas"); c.width = c.height = 64; const x = c.getContext("2d")!, g = x.createRadialGradient(32, 32, 1, 32, 32, 32); g.addColorStop(0, "rgba(20,16,12,.55)"); g.addColorStop(0.5, "rgba(20,16,12,.24)"); g.addColorStop(1, "rgba(20,16,12,0)"); x.fillStyle = g; x.fillRect(0, 0, 64, 64); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }

/** One unit is one CSS pixel. An invisible copy of each card stands in the picture: it hides the body behind the card, while the fingers stay in front of it. */
function Scene({ who, low, onReady }: Props) {
  const { scene, camera, gl, advance } = useThree(), size = useThree((s) => s.size), cb = useRef(onReady), men = useRef<(Man | null)[]>(who.map(() => null)), [masks] = useState(() => who.map(() => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).translate(0.5, 0, 0), new THREE.MeshBasicMaterial({ colorWrite: false })); m.renderOrder = -1; m.visible = false; return m; })), [guards] = useState(() => masks.map((m) => [m.clone(), m.clone()])), [shades] = useState(() => { const map = shadowMap(); return who.map(() => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, toneMapped: false })); m.visible = false; return m; }); });
  useEffect(() => { cb.current = onReady; });
  useEffect(() => { const c = camera as THREE.OrthographicCamera; c.left = -size.width / 2; c.right = size.width / 2; c.top = size.height / 2; c.bottom = -size.height / 2; c.zoom = 1; c.near = 1; c.far = 4000; c.position.set(0, 0, 2000); c.updateProjectionMatrix(); }, [camera, size]);
  useEffect(() => {
    const all = [...masks, ...guards.flat(), ...shades]; all.forEach((m) => scene.add(m)); return () => { all.forEach((m) => { m.removeFromParent(); }); };
  }, [scene, masks, guards, shades]);
  // the same people as on the opening screen, sculpted one after another away from the page
  useEffect(() => {
    let on = true; const s = new Sculptor(), all = men.current, fine = low ? 0.42 : 0.62;
    void (async () => { for (let i = 0; i < who.length; i++) { const c = getCharacter(who[i]), shape = await s.get(c.id, fine); if (!on) return; const spec = specOf(c, true), p = makePerson(spec, fine, shape), root = new THREE.Group(); root.add(p.root); root.visible = false; scene.add(root); p.root.traverse((o) => { o.castShadow = o.receiveShadow = false; }); await warmUp(gl, root, camera, scene); if (!on) { root.removeFromParent(); p.dispose(); return; } all[i] = { p, root, gait: new Gait(p, i * 0.7 + 0.4), tall: spec.tall ?? 1, phase: 0, wave: 0, yaw: 0, lean: 0, look: 0, stance: STANCE, nod: [0, 0] }; } })();
    return () => { on = false; s.stop(); all.forEach((m, i) => { if (m) { m.root.removeFromParent(); m.p.dispose(); } all[i] = null; }); };
  }, [scene, camera, gl, who, low]);
  useEffect(() => {
    const W = size.width, H = size.height, X = (x: number) => x - W / 2, Y = (y: number) => H / 2 - y, ease = (dt: number, k: number) => 1 - Math.exp(-dt * k); let free = 0;
    const draw = (f: Frame) => {
      free = 0;
      f.cards.forEach((c, i) => {
        const mask = masks[i], shade = shades[i], m = men.current[i]; mask.visible = c.on; shade.visible = false; if (c.on) { const s = Math.sin(-c.turn), k = Math.cos(c.turn), mid = c.h / 2 - c.py; mask.scale.set(c.w, c.h, 1); mask.rotation.z = -c.turn; mask.position.set(X(c.x) + mid * s, Y(c.y + c.py) - mid * k, 0); }
        guards[i].forEach((g) => { g.visible = c.on && !!m; }); if (!m) return; m.root.visible = c.on; if (!c.on) { m.wave = 0; return; }
        const top = f.top, U = top ? f.space / 1.2 : Math.min((f.floor - 6) / 2.3, f.space / 0.8), u = U * m.tall, moving = Math.abs(c.speed) / U, pull = Math.abs(c.speed) > 1 || f.pull ? f.pull : 0, dir = Math.sign(-c.speed) || Math.sign(pull);
        // greeting: one hand lets go once the card has come to rest, and is back before anything moves
        const w = f.rest === i ? soft(0.12, 0.42, f.calm) * (1 - soft(1.55, 1.95, f.calm)) : 0; m.wave += (w - m.wave) * ease(f.dt, w < m.wave ? 26 : 16); if (m.wave < 0.004) m.wave = 0; free = Math.max(free, f.rest === i || Math.abs(c.speed) < 1 ? m.wave : 0);
        const go = clamp(moving / 0.6), stance = clamp(REACH / Math.max(0.8, moving * 0.3), 0.2, STANCE); m.stance += (stance - m.stance) * ease(f.dt, 20); m.yaw += ((top ? -0.35 * dir * go : mix(1.02, 1.3, go)) - m.yaw) * ease(f.dt, 12); m.lean += (pull * (top ? 0.1 : pull > 0 ? 0.2 : 0.13) + (top ? 0 : 0.075 * (1 - Math.abs(pull))) - m.lean) * ease(f.dt, 13); m.look += ((go > 0.2 || Math.abs(pull) > 0.1 ? 0 : 1) - m.look) * ease(f.dt, 8);
        const across = top ? 1 : Math.sin(m.yaw); m.phase += ((c.speed * f.dt) / u / across) * (m.stance / REACH); // each foot travels back exactly as fast as the body travels on
        const hop = go * (1 - m.stance / STANCE) * 0.07 * Math.abs(Math.cos(m.phase * Math.PI * 2)) * (top ? 0.5 : 1); const b = m.p.bone; b.neck.rotation.y += m.nod[0]; b.head.rotation.y += m.nod[1]; /* the walk eases the head from where it was, so the extra turn comes off first */ m.gait.update(f.dt, { walk: go, smile: 0.45 + 0.5 * m.wave, talk: 0, lookX: top ? 0 : -0.9 * m.look, lookY: 0.05 }, ((m.phase % 1) + 1) % 1, m.stance); m.nod = top ? [0, 0] : [0.2 * m.look, 0.3 * m.look]; b.neck.rotation.y -= m.nod[0]; b.head.rotation.y -= m.nod[1];
        // hands: points on the edge of the card, so they move and turn with it
        const cs = Math.cos(c.turn), sn = Math.sin(c.turn), on = (dx: number, dy: number, z: number) => new THREE.Vector3(X(c.x + dx * cs - dy * sn), Y(c.y + c.py + dx * sn + dy * cs), z), away = V().set(cs, -sn, 0), down = V().set(-sn, -cs, 0), into = V().set(0, 0, -1), g = m.root;
        let baseX: number, baseY: number, L: THREE.Vector3, R: THREE.Vector3, fingers: THREE.Vector3; const palm = 0.036 * u;
        if (top) { const cx = Math.min(c.w * 0.5, 0.62 * u + 24); baseY = c.y - 1.14 * u; baseX = cx; L = on(cx + 0.2 * u, -c.py - 0.05 * u, palm); R = on(cx - 0.2 * u, -c.py - 0.05 * u, palm); fingers = down; g.position.set(X(c.x + baseX) - 1.14 * u * Math.sin(m.lean) * 0.4, Y(baseY + 2.28 * u) + hop * u, -0.24 * u); }
        else { const hi = f.floor - 1.21 * u - (c.y + c.py), lo = f.floor - 1.05 * u - (c.y + c.py); L = on(-0.045 * u, hi, palm); R = on(-0.045 * u, lo, palm); fingers = away; g.position.set(X(c.x) - (0.33 + 0.02 * Math.max(0, pull)) * u + 1.2 * u * Math.sin(m.lean), Y(f.floor) + hop * u, -0.2 * u); }
        // only the part of the card where the hands are lets anything stand in front of it: knees and shoes never cover the text
        const cover = (n: number, x: number, y: number, w: number, h: number) => { const q = guards[i][n], p = on(x, y + h / 2 - c.py, 0.9 * u); q.position.copy(p); q.scale.set(w, Math.max(1, h), 1); q.rotation.z = -c.turn; };
        if (top) { cover(0, 0, 0.17 * u, c.w, c.h - 0.17 * u); guards[i][1].visible = false; } else { const under = f.floor - 0.93 * u - c.y; cover(0, 0, under, c.w, c.h - under); cover(1, 0.17 * u, 0, c.w - 0.17 * u, under); }
        g.rotation.set(0, 0, m.lean); g.children[0].rotation.y = m.yaw; g.scale.setScalar(u);
        // the greeting hand
        const k = m.wave, turnL = facing("L", fingers, into), turnR = facing("R", fingers, into), pole = new THREE.Vector3(top ? 0 : -0.35, -1, 0.15); let R2 = R;
        if (k > 0) { const sway = Math.sin(f.t * 11) * 0.3 * k; R2 = R.clone().lerp(new THREE.Vector3(g.position.x - (top ? 0.36 : 0.3) * u + sway * 0.12 * u, g.position.y + 1.62 * u, g.position.z + 0.3 * u), k); turnR.slerp(facing("R", new THREE.Vector3(sway * 0.8 - 0.12, 1, 0).normalize(), new THREE.Vector3(0, 0, 1)), k); }
        // if an arm is too short the whole body comes closer: the hands never leave the edge
        for (let n = 0; n < 4; n++) { g.updateMatrixWorld(true); const a = reach(b, ARM.L, L, turnL, new THREE.Vector3(top ? 0.7 : -0.2, -1, -0.1)), r = reach(b, ARM.R, R2, turnR, top || k > 0.5 ? new THREE.Vector3(-0.7, -1, 0.1) : pole), miss = Math.max(a, k > 0.3 ? 0 : r); if (miss < 0.3) break; g.position.x += top ? 0 : miss * 1.15; if (top) g.position.y -= miss * 1.1; }
        shade.visible = !top; if (!top) { shade.scale.set(0.95 * u, 0.15 * u, 1); shade.position.set(g.position.x - 1.2 * u * Math.sin(m.lean) * 0.2, Y(f.floor) + 1, -0.6 * u); (shade.material as THREE.MeshBasicMaterial).opacity = 1 - hop * 5; }
      });
      advance(f.t);
    };
    cb.current({ draw, held: () => UP - clamp(free * 1.6) });
  }, [size, masks, guards, shades, advance]);
  return <Studio low />;
}

export default function WorkCanvas(p: Props) {
  return <Canvas orthographic frameloop="never" dpr={sharp()} gl={GL} style={{ position: "absolute", inset: 0, pointerEvents: "none" }}><Scene {...p} /></Canvas>;
}
