"use client";
import { useEffect, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Environment, Lightformer } from "@react-three/drei";
import gsap from "gsap";
import * as THREE from "three";
import { Gait, PERIOD, STRIDE, type Mind } from "./gait";
import { makePerson, SHOP } from "./person";
import { sharp } from "@/lib/gfx";
import { sharedGL } from "@/lib/oneCanvas";
import { useDispose } from "@/lib/useDispose";

export type Shot = "front" | "side" | "face" | "walk";
/** Turn around the person, height of the camera and of the point it looks at, and how much must fit in the picture. */
const SHOTS: Record<Shot, { a: number; h: number; y: number; w: number; tall: number }> = { front: { a: 0.0, h: 1.22, y: 1.07, w: 1.15, tall: 2.3 }, side: { a: 1.5708, h: 1.22, y: 1.07, w: 1.15, tall: 2.3 }, face: { a: 0.2, h: 1.84, y: 1.8, w: 0.74, tall: 0.78 }, walk: { a: 0.95, h: 1.15, y: 1.05, w: 1.5, tall: 2.4 } };
const ROOM = sharedGL({ toneMappingExposure: 0.98 });
const FOV = 20, TAN = Math.tan((FOV * Math.PI) / 360);

function Stage({ shot, still }: { shot: Shot; still: boolean }) {
  const size = useThree((s) => s.size), gl = useThree((s) => s.gl), cam = useRef({ ...SHOTS[shot], spin: 0 }), mind = useRef<Mind>({ walk: 0, smile: 0.25, talk: 0, lookX: 0, lookY: 0 }), floor = useRef<THREE.Mesh<THREE.PlaneGeometry, THREE.MeshStandardMaterial>>(null);
  const [person] = useState(() => makePerson(SHOP, 0.62)), [gait] = useState(() => new Gait(person));
  const [tiles] = useState(() => { const c = document.createElement("canvas"); c.width = c.height = 512; const g = c.getContext("2d")!; g.fillStyle = "#EDE6DA"; g.fillRect(0, 0, 512, 512); g.strokeStyle = "#DDD2C0"; g.lineWidth = 7; g.strokeRect(0, 0, 512, 512); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(20, 20); t.anisotropy = 8; return t; });
  useDispose(person); useDispose(tiles);
  useEffect(() => { const d = still ? 0 : 1.1, a = gsap.to(cam.current, { ...SHOTS[shot], spin: 0, duration: d, ease: "power3.inOut" }), b = gsap.to(mind.current, { walk: shot === "walk" && !still ? 1 : 0, smile: shot === "face" ? 0.75 : 0.35, duration: 0.6, ease: "power2.inOut" }); return () => { a.kill(); b.kill(); }; }, [shot, still]);
  useEffect(() => { // drag to turn, and the eyes follow the pointer
    const el = gl.domElement; let x0 = 0, s0 = 0, down = false; const start = (e: PointerEvent) => { down = true; x0 = e.clientX; s0 = cam.current.spin; el.setPointerCapture(e.pointerId); }, move = (e: PointerEvent) => { const r = el.getBoundingClientRect(); if (down) cam.current.spin = s0 - ((e.clientX - x0) / r.width) * 5; else { mind.current.lookX = ((e.clientX - r.left) / r.width - 0.5) * 1.6; mind.current.lookY = (0.4 - (e.clientY - r.top) / r.height) * 1.2; } }, end = () => { down = false; }, leave = () => { mind.current.lookX = mind.current.lookY = 0; };
    el.addEventListener("pointerdown", start); el.addEventListener("pointermove", move); el.addEventListener("pointerup", end); el.addEventListener("pointercancel", end); el.addEventListener("pointerleave", leave); return () => { el.removeEventListener("pointerdown", start); el.removeEventListener("pointermove", move); el.removeEventListener("pointerup", end); el.removeEventListener("pointercancel", end); el.removeEventListener("pointerleave", leave); };
  }, [gl]);
  useFrame(({ camera }, raw) => {
    const dt = Math.min(raw, 0.05), c = cam.current, d = Math.max(c.tall / (2 * TAN), c.w / (2 * TAN * (size.width / size.height))), a = c.a + c.spin; camera.position.set(Math.sin(a) * d, c.h, Math.cos(a) * d); camera.lookAt(0, c.y, 0);
    gait.update(still ? 0 : dt, mind.current); if (floor.current) floor.current.material.map!.offset.y -= (dt * mind.current.walk * STRIDE) / PERIOD / 0.6;
  });
  return <><primitive object={person.root} /><mesh ref={floor} rotation-x={-Math.PI / 2} receiveShadow><planeGeometry args={[12, 12]} /><meshStandardMaterial map={tiles} roughness={0.95} /></mesh></>;
}

export default function PersonCanvas({ shot, still, onReady }: { shot: Shot; still: boolean; onReady: () => void }) {
  return (
    <Canvas shadows="percentage" dpr={sharp()} camera={{ fov: FOV, near: 0.1, far: 60 }} gl={ROOM} onCreated={onReady} style={{ position: "absolute", inset: 0, touchAction: "pan-y" }}>
      <color attach="background" args={["#F3E7D5"]} /><fog attach="fog" args={["#F3E7D5", 9, 17]} />
      <hemisphereLight args={["#FFFFFF", "#EED9C4", 1.0]} />
      <directionalLight position={[2.6, 4.6, 4.2]} intensity={2.3} color="#FFF5E8" castShadow shadow-mapSize={[1024, 1024]} shadow-radius={5} shadow-bias={-0.0002} shadow-normalBias={0.008} shadow-camera-left={-1.4} shadow-camera-right={1.4} shadow-camera-top={2.2} shadow-camera-bottom={-1.2} shadow-camera-far={12} />
      <directionalLight position={[-3.4, 3, -3.6]} intensity={1.8} color="#FFE6CC" />
      <Environment resolution={256} frames={1} environmentIntensity={0.62}>
        <color attach="background" args={["#CFC8C0"]} />
        <Lightformer form="rect" intensity={4} position={[2.6, 3, 4]} scale={[2.4, 3, 1]} target={[0, 1.6, 0]} color="#FFF4E4" />
        <Lightformer form="rect" intensity={1.6} position={[-4, 2, 2]} scale={[2.5, 5, 1]} target={[0, 1, 0]} color="#D9E6F5" />
        <Lightformer form="rect" intensity={2.4} position={[0, 3, -5]} scale={[7, 2, 1]} target={[0, 1, 0]} color="#FFDDB8" />
      </Environment>
      <Stage shot={shot} still={still} />
    </Canvas>
  );
}
