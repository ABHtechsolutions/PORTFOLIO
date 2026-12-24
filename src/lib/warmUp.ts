import type { Camera, Material, Object3D, Scene, WebGLRenderer } from "three";

type Program = { isReady: () => boolean };
/**
 * Compiles everything `object` needs without stopping the page, and resolves when the graphics card is done.
 * Does the same as three's `compileAsync`, which in the version used here throws when something is taken away while it waits.
 */
export function warmUp(gl: WebGLRenderer, object: Object3D, camera: Camera, scene?: Scene) {
  const waiting = gl.compile(object, camera, scene) as unknown as Set<Material>;
  return new Promise<void>((done) => {
    const look = () => {
      // a material that was disposed in the meantime has no program any more: nothing to wait for
      for (const m of waiting) { const p = (gl.properties.get(m) as { currentProgram?: Program }).currentProgram; if (!p || p.isReady()) waiting.delete(m); }
      if (waiting.size) setTimeout(look, 10); else done();
    };
    setTimeout(look, gl.extensions.has("KHR_parallel_shader_compile") ? 0 : 10);
  });
}
