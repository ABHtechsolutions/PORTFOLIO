"use client";
/* eslint-disable react-hooks/immutability -- the animation state is a mutable object read by the render loop on purpose */

import { useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { Environment, Lightformer } from "@react-three/drei";
import * as THREE from "three";
import { FlowerGeometry } from "./FlowerGeometry";
import type { FlowerAnimation } from "./useFlowerAnimation";
import type { ResolvedFlowerProps } from "./types";

interface Props {
  config: ResolvedFlowerProps;
  anim: FlowerAnimation;
}

export function FlowerScene({ config, anim }: Props) {
  const rig = useRef<THREE.Group>(null);
  const aspect = useThree((st) => st.size.width / Math.max(1, st.size.height));
  const fit = Math.min(1, aspect * 1.3); // keep the head inside narrow (portrait) frames
  const { backgroundColor, flowerSize, rotationSpeed, lightingIntensity: li } = config;

  // Runs before the petals so they always read this frame's values.
  useFrame((_, dtRaw) => {
    const dt = Math.min(dtRaw, 1 / 20);
    anim.advance(dt);
    const g = rig.current;
    if (!g) return;
    const spin = anim.reduced ? 0 : anim.time * rotationSpeed * 0.12;
    anim.yaw = spin + anim.px * 0.3;
    g.rotation.y = anim.yaw;
    g.rotation.x = -anim.py * 0.12;
    const breathe = anim.reduced ? 0 : Math.sin(anim.time * 0.8) * 0.006 * anim.bloom;
    g.scale.setScalar(flowerSize * fit * (1 + breathe));
  }, -1);

  return (
    <>
      <color attach="background" args={[backgroundColor]} />
      <fog attach="fog" args={[backgroundColor, 8, 15]} />
      <hemisphereLight args={["#fff4ea", "#101018", 0.35 * li]} />
      <spotLight position={[2.6, 5.2, 4.2]} angle={0.55} penumbra={1} intensity={170 * li} color="#fff0dc" decay={2} />
      <pointLight position={[-3.4, 1.6, -2.6]} intensity={26 * li} color="#9db8ff" decay={2} />
      <pointLight position={[0, -1.2, 3.2]} intensity={7 * li} color="#ffd9c4" decay={2} />
      <Environment resolution={128} environmentIntensity={0.5 * li}>
        <Lightformer form="rect" intensity={2.2} position={[3, 3, 4]} scale={[5, 3, 1]} color="#ffffff" />
        <Lightformer form="rect" intensity={1.1} position={[-4, 1, -3]} scale={[4, 4, 1]} color="#a8c0ff" />
      </Environment>
      <group ref={rig}>
        <FlowerGeometry config={config} anim={anim} />
      </group>
    </>
  );
}
