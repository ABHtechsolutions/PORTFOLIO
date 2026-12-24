"use client";
import { useEffect, useMemo, useRef, type RefObject } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import gsap from "gsap";
import { Character } from "./Character";
import { Bulb, Ground, Screen } from "./Screen";
import { AccentLight, GL, Studio, sharp } from "./Studio";
import { screenBlocks } from "./screens";
import { isTall, type CharacterConfig } from "./config";
import { restOf, settle, storyTimeline, wave } from "./motion";
import { STORY0, type Look, type Quality, type Story } from "./rig";

export type View = "front" | "side" | "face" | "story";
/** Orbit angle, camera height, minimum distance, look-at point; `w`/`tall` must stay in frame. */
const VIEWS: Record<View, { a: number; h: number; tx: number; ty: number; w: number; tall: number }> = {
  front: { a: 0, h: 1.35, tx: 0, ty: 1.24, w: 1.9, tall: 2.9 },
  side: { a: Math.PI / 2, h: 1.35, tx: 0, ty: 1.24, w: 1.9, tall: 2.9 },
  face: { a: 0.16, h: 1.62, tx: 0, ty: 1.53, w: 1.4, tall: 1.42 },
  story: { a: 0.04, h: 1.55, tx: 0.68, ty: 1.36, w: 3.3, tall: 3.5 },
};
const FOV = 26, TAN = Math.tan((FOV * Math.PI) / 360);

function CameraRig({ view, still }: { view: View; still: boolean }) {
  const v = useRef({ ...VIEWS[view] });
  const size = useThree((s) => s.size);
  useEffect(() => { const tw = gsap.to(v.current, { ...VIEWS[view], duration: still ? 0 : 1.2, ease: "power3.inOut" }); return () => { tw.kill(); }; }, [view, still]);
  useFrame(({ camera }) => {
    const c = v.current, d = Math.max(c.tall / (2 * TAN), c.w / (2 * TAN * (size.width / size.height)));
    camera.position.set(c.tx * Math.cos(c.a) + Math.sin(c.a) * d, c.h, Math.cos(c.a) * d); camera.lookAt(c.tx, c.ty, 0);
  });
  return null;
}

type Props = { config: CharacterConfig; view?: View; hover?: boolean; run?: number; still: boolean; low: boolean; active: boolean; look: RefObject<Look>; onStep?: (i: number) => void; onReady: () => void };

/** One character on its own: used by the review page and the 404 page. */
export default function CharacterCanvas({ config, view = "front", hover = false, run = 0, still, low, active, look, onStep, onReady }: Props) {
  const q = useMemo<Quality>(() => ({ seg: low ? 40 : 72, low }), [low]);
  const pose = useMemo(() => restOf(config), [config]);
  const story = useMemo<Story>(() => ({ ...STORY0 }), []);
  const blocks = useMemo(() => screenBlocks(config.screen, config.accent), [config]);
  const step = useRef(onStep), playing = useRef(false);
  useEffect(() => { step.current = onStep; });

  useEffect(() => {
    if (still || playing.current) return;
    const a = hover ? wave(pose, config) : settle(pose, config);
    return () => { a.kill(); };
  }, [hover, pose, still, config]);

  useEffect(() => {
    if (!run) { Object.assign(story, STORY0); return; }
    if (still) { Object.assign(story, { bulb: 0, travel: 1, sketch: 1, fill: 1, glow: 1 }); step.current?.(4); return; }
    playing.current = true; gsap.killTweensOf(pose);
    const tl = storyTimeline(pose, story, config, (i) => { if (i === 4) playing.current = false; step.current?.(i); });
    return () => { tl.kill(); playing.current = false; };
  }, [run, still, pose, story, config]);

  const SCREEN: [number, number, number] = [1.42, 1.3, 0.05];
  return (
    <Canvas shadows={low ? false : "percentage"} frameloop={active ? "always" : "never"} dpr={sharp()} camera={{ fov: FOV, near: 0.1, far: 60 }} gl={GL} onCreated={onReady} style={{ position: "absolute", inset: 0 }}>
      <CameraRig view={view} still={still} />
      <Studio low={low} />
      <AccentLight level={() => 4 + pose.light * 12 + story.glow * 5} at={() => [-1.6, 1.7, -1]} color={() => config.accent} />
      <Character key={config.id} config={config} pose={pose} q={q} look={look} still={still} />
      <Screen blocks={blocks} story={story} still={still} low={low} position={SCREEN} />
      <Bulb story={story} still={still} from={[0, isTall(config) ? 2.66 : 2.42, 0.1]} to={SCREEN} />
      <Ground />
    </Canvas>
  );
}
