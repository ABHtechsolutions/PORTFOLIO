"use client";
import { useMemo, useRef, type RefObject } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { RoundedBox } from "@/components/characters/RoundedBox";
import * as THREE from "three";
import { SoftCharacter } from "@/components/characters/SoftCharacter";
import { Screen } from "@/components/characters/Screen";
import { AccentLight, GL, sharp, Studio } from "@/components/characters/Studio";
import { screenBlocks, type Block } from "@/components/characters/screens";
import { tube, type Look, type Pose, type Quality, type Story } from "@/components/characters/rig";
import type { CharacterConfig, ScreenKind } from "@/components/characters/config";
import { Item } from "./Items";
import type { GuideConfig } from "@/data/guide";
import { CAM_Y, type Place, type Stagecraft } from "./director";

const LIVE: Story = { bulb: 0, travel: 1, sketch: 1, fill: 1, glow: 0.3 };

function Rig({ place }: { place: Place }) {
  useFrame(({ camera }) => {
    const c = camera as THREE.OrthographicCamera; if (c.zoom !== place.u) { c.zoom = Math.max(1, place.u); c.updateProjectionMatrix(); }
    c.position.set(0, CAM_Y + 1.7, 10); c.lookAt(0, CAM_Y, 0);
  });
  return null;
}

/** The matching project, held up like a sign. */
function Board({ craft, blocks, still, low }: { craft: Stagecraft; blocks: Block[]; still: boolean; low: boolean }) {
  const g = useRef<THREE.Group>(null);
  useFrame(() => { if (!g.current) return; g.current.visible = craft.board > 0.02; g.current.scale.setScalar(Math.max(0.001, craft.board * 0.82)); g.current.position.set(0, 0.35 + craft.board * 0.36, 0.86); });
  return <group ref={g} visible={false}><Screen blocks={blocks} story={LIVE} still={still} low={low} tilt={0} /></group>;
}

/** Shopping cart for the shop owner's signature move. */
function Cart({ craft, config }: { craft: Stagecraft; config: CharacterConfig }) {
  const g = useRef<THREE.Group>(null);
  const handle = useMemo(() => tube([new THREE.Vector3(0.34, 0.62, 0), new THREE.Vector3(0.46, 0.84, 0), new THREE.Vector3(0.62, 0.88, 0)], 0.024, 16), []);
  const rail = useMemo(() => tube([new THREE.Vector3(0.32, 0.3, 0), new THREE.Vector3(0.3, 0.16, 0), new THREE.Vector3(-0.3, 0.16, 0)], 0.022, 16), []);
  useFrame(() => { if (!g.current) return; g.current.visible = craft.cart > 0.02; g.current.position.set(craft.dir * craft.cartX, craft.cartY, 0.1); g.current.scale.set(craft.dir * Math.max(0.001, craft.cart), Math.max(0.001, craft.cart), Math.max(0.001, craft.cart)); });
  return (
    <group ref={g} visible={false}>
      {[[0, 0.36, 0.2, 0.66, 0.24, 0.04], [0, 0.36, -0.2, 0.66, 0.24, 0.04], [-0.33, 0.36, 0, 0.04, 0.24, 0.44], [0.33, 0.36, 0, 0.04, 0.24, 0.44], [0, 0.26, 0, 0.66, 0.04, 0.44]].map(([x, y, z, w, h, d], i) => <RoundedBox key={i} args={[w, h, d]} radius={0.018} smoothness={4} position={[x, y, z]}><meshPhysicalMaterial color="#FFFDF8" roughness={0.45} clearcoat={0.6} /></RoundedBox>)}
      <RoundedBox args={[0.7, 0.06, 0.48]} radius={0.028} smoothness={4} position={[0, 0.48, 0]} visible={false} />
      {[0.215, -0.215].map((z) => <RoundedBox key={z} args={[0.72, 0.055, 0.055]} radius={0.026} smoothness={4} position={[0, 0.49, z]}><meshPhysicalMaterial color={config.accent} roughness={0.25} clearcoat={1} /></RoundedBox>)}
      {[0.15, -0.15].map((z) => <group key={z} position={[0, 0, z]}><mesh geometry={handle}><meshPhysicalMaterial color="#3A4258" roughness={0.3} /></mesh><mesh geometry={rail}><meshPhysicalMaterial color="#3A4258" roughness={0.3} /></mesh></group>)}
      {[-0.24, 0.24].flatMap((x) => [0.15, -0.15].map((z) => <mesh key={`${x}${z}`} position={[x, 0.08, z]}><torusGeometry args={[0.052, 0.026, 12, 26]} /><meshPhysicalMaterial color="#2A2522" roughness={0.4} /></mesh>))}
    </group>
  );
}

/** The held-up board always shows the concept the guide is talking about, not an invented project. */
const PROJECT: Record<string, ScreenKind> = { "clothing-brand": "store", restaurant: "menu", college: "portal", startup: "dashboard" };

export default function GuideCanvas({ guide, config, pose, look, place, craft, still, low, active, w, h, onReady }: { guide: GuideConfig; config: CharacterConfig; pose: Pose; look: RefObject<Look>; place: Place; craft: Stagecraft; still: boolean; low: boolean; active: boolean; w: number; h: number; onReady: () => void }) {
  const q = useMemo<Quality>(() => ({ seg: low ? 32 : 48, low: true }), [low]);
  const blocks = useMemo(() => ({ own: screenBlocks(config.screen, config.accent), project: screenBlocks(PROJECT[guide.project] ?? config.screen, config.accent) }), [config, guide]);
  return (
    <Canvas orthographic frameloop={active ? "always" : "never"} dpr={sharp()} camera={{ zoom: 80, near: 0.1, far: 40, position: [0, CAM_Y + 1.7, 10] }} gl={GL} style={{ width: w, height: h, pointerEvents: "none" }}>
      <Rig place={place} />
      <Studio low />
      <AccentLight level={() => 3 + pose.light * 9} at={() => [-1.6, 1.7, -1]} color={() => config.accent} />
      <SoftCharacter config={config} pose={pose} q={q} look={look} still={still} fine={low ? 0.36 : 0.5} onReady={onReady} />
      <Board craft={craft} blocks={blocks.project} still={still} low />
      {guide.signature === "parcel-cart" ? <Cart craft={craft} config={config} /> : !still && <Item kind={guide.signature} craft={craft} config={config} blocks={blocks} still={still} />}
    </Canvas>
  );
}
