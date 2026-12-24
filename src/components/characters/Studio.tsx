"use client";
import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Environment, Lightformer } from "@react-three/drei";
import * as THREE from "three";
import { sharedGL } from "@/lib/oneCanvas";
import { sharp } from "@/lib/gfx";

export { sharp };

/** Every scene is drawn by the one 3D canvas of the site. */
export const GL = sharedGL();

/** Soft studio: large key light, bright floor bounce and panels for reflections. Everything is generated in code. */
export function Studio({ low, front = false, span = front ? 1.5 : 2.6, rim = false }: { low: boolean; span?: number; /** A thin edge of light from behind, on both sides. */ rim?: boolean; /** Soft and even from the front, for the portrait in the hero. */ front?: boolean }) {
  return (
    <>
      <hemisphereLight args={["#FFFFFF", front ? "#E8C9B4" : "#F3D9C4", front ? 0.75 : 1.5]} />
      <directionalLight position={front ? [-3, 5.4, 5.6] : [2.4, 5, 5.5]} intensity={front ? 2.35 : 1.75} color="#FFF6EA" castShadow={!low} shadow-mapSize={front ? [2048, 2048] : [1024, 1024]} shadow-radius={front ? 9 : 7} shadow-bias={-0.0004} shadow-normalBias={front ? 0.006 : 0.03}
        shadow-camera-left={-span} shadow-camera-right={span} shadow-camera-top={span} shadow-camera-bottom={-span} shadow-camera-far={20} />
      {front && <directionalLight position={[4.5, 1.6, 5]} intensity={0.6} color="#EAF0FF" />}
      {rim && <><directionalLight position={[-5, 3.2, -4]} intensity={2.6} color="#FFFFFF" /><directionalLight position={[5, 3.6, -4]} intensity={2.2} color="#FFF4E4" /></>}
      <Environment resolution={low ? 64 : 128} frames={1} environmentIntensity={front ? 0.42 : 0.55}>
        <color attach="background" args={["#D9D2C8"]} />
        <Lightformer form="rect" intensity={3} position={[3, 4, 3]} scale={[4, 4, 1]} target={[0, 1, 0]} />
        <Lightformer form="rect" intensity={1.6} position={[-4, 2, 2]} scale={[3, 5, 1]} target={[0, 1, 0]} color="#FFEBDA" />
        <Lightformer form="rect" intensity={2} position={[0, 3, -5]} scale={[7, 2, 1]} target={[0, 1, 0]} />
      </Environment>
    </>
  );
}

/** One accent light that slides to whoever is active and brightens with `level()`. */
export function AccentLight({ level, at, color }: { level: () => number; at: () => [number, number, number]; color: () => string }) {
  const l = useRef<THREE.PointLight>(null), c = useRef(new THREE.Color());
  useFrame(() => {
    if (!l.current) return;
    const [x, y, z] = at(); l.current.position.lerp(new THREE.Vector3(x, y, z), 0.15);
    l.current.color.lerp(c.current.set(color()), 0.15); l.current.intensity = level();
  });
  return <pointLight ref={l} distance={7} intensity={0} />;
}
