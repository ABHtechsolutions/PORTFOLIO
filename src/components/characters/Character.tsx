"use client";
/* eslint-disable react-hooks/immutability -- bones and pose are mutable three.js values driven by the render loop on purpose */
import { useRef, useState, type RefObject } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { specOf } from "@/components/people/cast";
import { Gait, type Mind } from "@/components/people/gait";
import { Life, mouthAt, speech } from "@/components/people/life";
import { doHabit, habitsOf } from "@/components/people/pose";
import { makePerson, type Person } from "@/components/people/person";
import type { Shape } from "@/components/people/shape";
import type { CharacterConfig } from "./config";
import { restOf } from "./motion";
import { Prop, Tool, isTool } from "./Wardrobe";
import { useMaterials } from "./materials";
import type { Look, Pose, Quality } from "./rig";
import { useDispose } from "@/lib/useDispose";

const TAU = Math.PI * 2, clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a: number, b: number, t: number) => a + (b - a) * t;
/** Things that hang from a straight arm; everything else is carried on a bent one. */
const LOW = ["suitcase", "dumbbell"], NONE = ["parcel"];
const HAND = new THREE.Vector3(), OFF = new THREE.Vector3();

/** A person. Motion is the walk, breath and gaze of `Gait` with gestures from `pose` (GSAP) laid over it. `roam` keeps both arms swinging and carries the tool at the side. */
export function Character({ config: c, pose, q, look, still, offset = 0, roam = false, fine, shape, before, after, life = roam ? "full" : "face", busy }: { /** Called around every step of the person, to lay a pose over it. */ /** Feelings only, or with things the hands do when nothing else needs them. */ life?: "face" | "full"; busy?: () => boolean; before?: (p: Person) => void; after?: (p: Person, t: number, dt: number) => void; config: CharacterConfig; pose: Pose; q: Quality; look: RefObject<Look>; still: boolean; offset?: number; roam?: boolean; fine?: number; shape?: Shape }) {
  const m = useMaterials(c), [who] = useState(() => { const spec = specOf(c, roam), person = makePerson(spec, fine ?? (q.seg >= 48 ? 0.62 : 0.42), shape); return { person, gait: new Gait(person, offset + 0.4), life: new Life(offset + 0.4 + c.id.length * 1.7 + c.id.charCodeAt(1) * 0.13, life === "full" ? habitsOf(c) : []), said: { text: "", from: 0, words: speech("") }, tall: spec.tall ?? 1, rest: restOf(c) }; });
  const root = useRef<THREE.Group>(null), prop = useRef<THREE.Group>(null), mind = useRef<Mind>({ walk: 0, smile: 0.25, talk: 0, lookX: 0, lookY: 0 }), first = useRef(true);
  useDispose(who.person);
  useFrame((st, raw) => {
    const g = root.current, p = prop.current; if (!g || !p || g.parent?.visible === false) return; const { person: { bone: b }, gait, tall, rest: R } = who, dt = still ? 0 : Math.max(0, Math.min(raw, 0.05)), n = mind.current, t = st.clock.elapsedTime + offset * 3;
    n.walk = pose.walk; n.smile = clamp(0.28 + pose.smile * 0.6); 
    // the hands are free when no gesture is asking for them
    const at = R, used = Math.abs(pose.armRx - at.armRx) + Math.abs(pose.armRz - at.armRz) + Math.abs(pose.elbRx - at.elbRx) + Math.abs(pose.headX), taken = still || pose.walk > 0.12 || pose.talk > 0.05 || used > 0.06 || pose.bow > 0.02 || pose.jump > 0.01 || !!busy?.(), F = who.life.update(dt, taken, still || pose.walk > 0.5 || pose.talk > 0.05); n.face = F;
    // the mouth follows the words
    const said = who.said, text = look.current.say ?? "Well, look at that."; if (pose.talk > 0.05) { if (said.text !== text || !said.from) { said.text = text; said.words = speech(text); said.from = t; } const m = mouthAt(said.words, (t - said.from) % (said.words.secs + 0.4)); n.talk = m.open * pose.talk * 0.85; F.round += m.round * pose.talk; F.smile += m.wide * pose.talk * 0.22; F.brow += 0.35 * Math.max(0, Math.sin((t - said.from) * 2.6)) * pose.talk; } else { said.from = 0; n.talk = 0; }
    n.lookX = look.current.x; n.lookY = look.current.y - pose.headX * 1.6;
    before?.(who.person); if (still && first.current) for (let i = 0; i < 60; i++) gait.update(0.016, n, pose.stride / TAU); /* a still person has already settled */ gait.update(first.current ? 0.016 : dt, n, pose.stride / TAU); first.current = false;
    g.position.set(0, pose.jump, pose.step); g.rotation.set(0, pose.turn, 0); g.scale.set(tall * (1 + pose.squash * 0.5), tall * (1 - pose.squash), tall * (1 + pose.squash * 0.5));
    b.head.rotation.x += pose.headX * 0.7; b.head.rotation.z += pose.headZ; if (pose.shut > 0) for (const s of ["lidL", "lidR"] as const) b[s].rotation.x = Math.max(b[s].rotation.x, pose.shut * 1.12);
    b.neck.position.y = who.person.rest.neck.y - pose.near * 0.022; b.head.position.y = who.person.rest.head.y - pose.near * 0.072; if (pose.awake) for (const s of ["lidL", "lidR"] as const) b[s].rotation.x -= pose.awake * 0.075 * (1 - clamp(b[s].rotation.x));
    if (pose.bow) { b.head.rotation.x += pose.bow * 0.4; b.neck.rotation.x += pose.bow * 0.26; b.chest.rotation.x += pose.bow * 0.07; b.armL.rotation.x -= pose.bow * 0.07; b.armR.rotation.x -= pose.bow * 0.07; }
    if (pose.wink > 0) b.lidR.rotation.x = Math.max(b.lidR.rotation.x, pose.wink * 1.12); if (pose.brow) for (const s of ["browL", "browR"] as const) { b[s].position.y += pose.brow * 0.02; b[s].rotation.z += (s === "browL" ? -1 : 1) * pose.brow * 0.06; }
    // arms: the further a gesture moves from rest, the more it takes over from the swing
    const free = roam ? 1 : 1 - clamp(pose.prop), hold = roam && !NONE.includes(c.prop), low = LOW.includes(c.prop);
    for (const [S, rx, rz, ex, ez, x0, z0, e0, k] of [["L", pose.armLx, pose.armLz, pose.elbLx, pose.elbLz, R.armLx, R.armLz, R.elbLx, 1], ["R", pose.armRx, pose.armRz, pose.elbRx, pose.elbRz, R.armRx, R.armRz, R.elbRx, -1]] as const) {
      const away = clamp((Math.abs(rx - x0) + Math.abs(rz - z0) + Math.abs(ex - e0) * 0.7) * 1.7), w = 1 - free * (1 - away), A = b[`arm${S}`], F = b[`fore${S}`], W = b[`hand${S}`]; if (k > 0 && hold && !low) { const h = clamp(pose.prop); A.rotation.set(mix(A.rotation.x, A.rotation.x * 0.25 - 0.12, h), 0, mix(A.rotation.z, 0.17, h)); F.rotation.set(mix(F.rotation.x, -1.3 + Math.sin(t * 1.5) * 0.02, h), 0, mix(F.rotation.z, -0.22, h)); W.rotation.set(W.rotation.x * (1 - h), 0, W.rotation.z * (1 - h)); }
      if (w <= 0.001) continue; A.rotation.set(mix(A.rotation.x, rx, w), 0, mix(A.rotation.z, rz + (Math.abs(rz) < 0.4 ? k * 0.02 : -k * 0.12), w), A.rotation.order); const both = roam || Math.abs(pose.propX) > 0.35 ? 0 : clamp(pose.prop) * (1 - away); F.rotation.set(mix(F.rotation.x, ex, w), 0, mix(F.rotation.z, ez - k * 0.42 * both, w)); /* both hands come in to the tool */ W.rotation.set(mix(W.rotation.x, -0.1, w), pose.thumb * k * -1.2 * w, mix(W.rotation.z, 0, w));
    }
    after?.(who.person, t, dt); const act = who.life.habit; if (act && !still) doHabit(who.person, g, act.h, act.k, act.t, pose.prop < 0.02 && !busy && !roam);
    // the tool: at the side while roaming, in both hands otherwise, or in one hand when a gesture takes it there
    p.visible = pose.prop > 0.02 && !(roam && NONE.includes(c.prop)); if (!p.visible) return; const side = roam ? 1 : pose.propX > 0.35 ? 1 : pose.propX < -0.35 ? -1 : 0, one = roam ? 1 : clamp((Math.abs(pose.propX) - 0.3) * 6), H = side < 0 ? b.handR : b.handL;
    OFF.set(pose.propX * 0.8, 1.14 + pose.propY * 0.8, 0.4 + pose.propZ * 0.8); if (one > 0) { g.updateWorldMatrix(true, true); HAND.set(0, low && roam ? -0.075 : -0.07, 0.012).applyMatrix4(H.matrixWorld); g.worldToLocal(HAND); if (roam) { if (low) HAND.y -= c.prop === "suitcase" ? 0.13 : 0; else HAND.add(ONE.set(-0.02, 0.05, 0.03)); } OFF.lerp(HAND, one); }
    p.position.copy(OFF); p.scale.setScalar(Math.max(0.001, pose.prop) * (roam ? (low ? 0.62 : 0.5) : 0.72)); p.rotation.set(roam ? 0 : pose.propTilt, roam ? (low ? Math.PI / 2 : 0) : pose.propSpin, 0);
  });
  return <group ref={root}><primitive object={who.person.root} /><group ref={prop}>{isTool(c.prop) ? <Tool kind={c.prop} m={m} /> : <Prop kind={c.prop} m={m} />}</group></group>;
}
const ONE = new THREE.Vector3();
