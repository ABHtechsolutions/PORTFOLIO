"use client";
import { useMemo, useRef, type RefObject } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { Screen } from "./Screen";
import { GL, Studio, sharp } from "./Studio";
import { phoneBlocks, screenBlocks, tabletBlocks } from "./screens";
import { type Look, type Story } from "./rig";
import type { ScreenKind } from "./config";

type Base = { kind: ScreenKind; accent: string; still: boolean; low: boolean; active: boolean; look: RefObject<Look>; onReady: () => void };
const FOV = 26, D = 7, VH = 2 * D * Math.tan((FOV * Math.PI) / 360);

/** Keeps `w` x `h` scene units in frame and leans the whole group towards the cursor. */
function Fit({ w, h, look, turn = 0.35, children }: { w: number; h: number; look: RefObject<Look>; turn?: number; children: React.ReactNode }) {
  const g = useRef<THREE.Group>(null), size = useThree((s) => s.size);
  useFrame((_, dt) => {
    if (!g.current) return;
    const k = 1 - Math.exp(-Math.min(dt, 0.05) * 4), r = g.current.rotation;
    r.y += (look.current.x * turn - r.y) * k; r.x += (-look.current.y * turn * 0.6 - r.x) * k;
    g.current.scale.setScalar(Math.min((VH * size.width) / size.height / w, VH / h));
  });
  return <group ref={g}>{children}</group>;
}

const LIVE: Story = { bulb: 0, travel: 1, sketch: 1, fill: 1, glow: 0.35 };
/** Browser, tablet and phone floating together. */
export function DevicesCanvas({ kind, accent, still, low, active, look, onReady }: Base) {
  const b = useMemo(() => ({ web: screenBlocks(kind, accent), phone: phoneBlocks(accent), tablet: tabletBlocks(accent) }), [kind, accent]);
  return (
    <Canvas shadows={low ? false : "percentage"} frameloop={active ? "always" : "never"} dpr={sharp()} camera={{ fov: FOV, position: [0, 0, D] }} gl={GL} onCreated={onReady} style={{ position: "absolute", inset: 0 }}>
      <Studio low={low} />
      <Fit w={2.5} h={2} look={look}>
        <Screen blocks={b.web} story={LIVE} still={still} low={low} position={[0.05, 0.2, 0]} tilt={-0.16} />
        <Screen blocks={b.tablet} story={LIVE} still={still} low={low} position={[-0.68, -0.38, 0.34]} tilt={0.22} />
        <Screen blocks={b.phone} story={LIVE} still={still} low={low} position={[0.78, -0.26, 0.5]} tilt={-0.34} />
      </Fit>
    </Canvas>
  );
}
