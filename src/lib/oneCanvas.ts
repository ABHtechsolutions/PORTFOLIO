import * as THREE from "three";

/**
 * One 3D canvas for the whole site. Every scene still has its own place in the page, but that place is a plain picture:
 * one hidden WebGL canvas draws the scenes one after the other and the result is copied over. So there is one graphics
 * context, one set of compiled programs and one place where memory has to be given back.
 */
type View = { w: number; h: number; ratio: number; seen: number };
let one: THREE.WebGLRenderer | null = null, clear = 0; const views = new Map<HTMLCanvasElement, View>(), size = { w: 0, h: 0 };
const now = () => performance.now();

function shared() {
  if (one) return one;
  one = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" }); one.setPixelRatio(1); one.setSize(2, 2, false); size.w = size.h = 2;
  one.domElement.addEventListener("webglcontextlost", () => { views.forEach((_, c) => c.dispatchEvent(new Event("webglcontextlost"))); });
  return one;
}
/** The hidden canvas is as large as the largest picture that is being drawn right now, and shrinks again later. */
function fit(gl: THREE.WebGLRenderer) {
  const t = now(); let w = 2, h = 2; views.forEach((v) => { if (t - v.seen < 1500) { w = Math.max(w, v.w); h = Math.max(h, v.h); } });
  if (w > size.w || h > size.h || (t > clear && (w < size.w * 0.8 || h < size.h * 0.8))) { if (w <= size.w && h <= size.h) clear = t + 1500; size.w = w; size.h = h; gl.setSize(w, h, false); }
}

/** Hand this to `<Canvas gl={…}>`. It looks like a renderer of its own to the scene, with its own size and tone mapping. */
export const sharedGL = (look: { toneMapping?: THREE.ToneMapping; toneMappingExposure?: number } = {}) => ({ canvas }: { canvas: unknown }) => {
  const gl = shared(), place = canvas as HTMLCanvasElement, ctx = place.getContext("2d")!, view: View = { w: 2, h: 2, ratio: 1, seen: 0 }, css = { w: 2, h: 2 }; views.set(place, view);
  const apply = () => { view.w = Math.max(2, Math.floor(css.w * view.ratio)); view.h = Math.max(2, Math.floor(css.h * view.ratio)); if (place.width !== view.w || place.height !== view.h) { place.width = view.w; place.height = view.h; } };
  const me = Object.create(gl) as THREE.WebGLRenderer; // everything not named here is the shared renderer itself
  const tune = () => { gl.toneMapping = me.toneMapping; gl.toneMappingExposure = me.toneMappingExposure; gl.outputColorSpace = me.outputColorSpace; gl.shadowMap.enabled = me.shadowMap.enabled; gl.shadowMap.type = me.shadowMap.type; };
  const own: Partial<THREE.WebGLRenderer> & Record<string, unknown> = {
    domElement: place, shadowMap: { enabled: false, type: THREE.PCFShadowMap, autoUpdate: true, needsUpdate: false } as THREE.WebGLRenderer["shadowMap"], toneMapping: look.toneMapping ?? THREE.NeutralToneMapping, toneMappingExposure: look.toneMappingExposure ?? 1, outputColorSpace: THREE.SRGBColorSpace,
    getPixelRatio: () => view.ratio, setPixelRatio: (v: number) => { view.ratio = v; apply(); }, getSize: (t: THREE.Vector2) => t.set(css.w, css.h), getDrawingBufferSize: (t: THREE.Vector2) => t.set(view.w, view.h),
    setSize: (w: number, h: number, style?: boolean) => { css.w = w; css.h = h; apply(); if (style !== false) { place.style.width = `${w}px`; place.style.height = `${h}px`; } },
    forceContextLoss: () => {}, dispose: () => { views.delete(place); place.width = place.height = 0; },
    compile: (o: THREE.Object3D, camera: THREE.Camera, scene?: THREE.Scene | null) => { tune(); return gl.compile(o, camera, scene); },
    render: (scene: THREE.Object3D, camera: THREE.Camera) => {
      tune();
      if (gl.getRenderTarget()) { gl.render(scene, camera); return; } // reflections and the like are drawn off screen
      view.seen = now(); fit(gl); gl.setViewport(0, 0, view.w, view.h); gl.setScissor(0, 0, view.w, view.h); gl.setScissorTest(true); gl.render(scene, camera);
      ctx.globalCompositeOperation = "copy"; ctx.drawImage(gl.domElement, 0, size.h - view.h, view.w, view.h, 0, 0, view.w, view.h);
    },
  };
  for (const [k, value] of Object.entries(own)) Object.defineProperty(me, k, { value, writable: true, enumerable: true, configurable: true });
  return me;
};
/** What is in graphics memory right now, for the speed test. */
export const memory = () => (one ? { ...one.info.memory, programs: one.info.programs?.length ?? 0, views: views.size } : null);
