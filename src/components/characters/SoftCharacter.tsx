"use client";
import { useEffect, useRef, useState, type ComponentProps } from "react";
import { useThree } from "@react-three/fiber";
import type * as THREE from "three";
import { prepared, Sculptor } from "@/components/people/sculptor";
import type { Shape } from "@/components/people/shape";
import { Character } from "./Character";
import { Ground } from "./Screen";
import { warmUp } from "@/lib/warmUp";

type Props = Omit<ComponentProps<typeof Character>, "shape" | "roam" | "fine"> & { fine: number; carrier?: boolean; onReady: () => void };
/** A character that arrives without stopping the page: sculpted in a worker, materials prepared in the background, and only then shown. */
export function SoftCharacter({ fine, carrier = false, onReady, ...p }: Props) {
  const id = p.config.id, [shape, setShape] = useState<Shape | null>(null), [ready, setReady] = useState(false), g = useRef<THREE.Group>(null), tell = useRef(onReady), { gl, scene, camera } = useThree();
  useEffect(() => { tell.current = onReady; });
  useEffect(() => { let on = true; const s = new Sculptor(); void (prepared(id, fine, carrier) ?? s.get(id, fine, carrier)).then((x) => { if (on) setShape(x); s.stop(); }); return () => { on = false; s.stop(); }; }, [id, fine, carrier]);
  useEffect(() => { if (!shape) return; let on = true; void warmUp(gl, scene, camera).then(() => { if (on) { setReady(true); tell.current(); } }); return () => { on = false; }; }, [shape, gl, scene, camera]);
  return shape && <group ref={g} visible={ready}><Character {...p} shape={shape} /><Ground size={1} /></group>;
}
