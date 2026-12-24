# BloomingFlower

A procedural 3D flower that opens from a closed bud. Self-contained: all geometry, materials and
animation are generated in code, with no textures, models or network requests.

## Install

```bash
npm i three @react-three/fiber @react-three/drei gsap
npm i -D @types/three
```

Copy `src/components/blooming-flower/` into your project (React 18/19, TypeScript, any bundler;
in Next.js the component is already a client component).

## Use

```tsx
import { BloomingFlower } from "@/components/blooming-flower";

<div style={{ height: "100vh" }}>
  <BloomingFlower petalColor="#f08fa8" loop />
</div>
```

The component fills its parent, so give the parent a height.

## Props

| Prop | Default | Meaning |
| --- | --- | --- |
| `petalColor` / `centerColor` / `stemColor` | `#f08fa8` / `#f4c04a` / `#3f7a4a` | Colours. Inner petals are deepened automatically. |
| `backgroundColor` | `#080808` | Scene background. |
| `petalCount` | `8` | Petals in the outer layer (5–14). Inner layers add 2 each. |
| `petalLayers` | `4` | Overlapping layers (2–6). |
| `flowerSize` | `1` | Scale of the head. |
| `bloomDuration` | `9` | Seconds to open. |
| `bloomProgress` | – | 0..1. When set, the flower follows it smoothly. |
| `autoBloom` | `true` | Bloom on mount. |
| `loop` | `false` | Open, rest, close, repeat. |
| `interactive` | `true` | Pointer parallax, petals lean toward the pointer, click or Enter toggles. |
| `scrollControlled` | `false` | Bloom follows how far the component has scrolled into view. |
| `windIntensity` | `1` | 0 disables wind. |
| `rotationSpeed` | `0.4` | Idle turn. 0 disables. |
| `lightingIntensity` | `1` | Multiplies every light. |

## Notes

- Respects `prefers-reduced-motion` (no wind, spin or parallax; opens instantly).
- Pauses rendering while off-screen, caps pixel ratio at 1.5 on touch / low-core devices.
- Shows a static SVG flower when WebGL is unavailable.
- Petals share one compiled shader; geometries and materials are disposed on unmount.
- Soft shadows are approximated with base-darkened petal colour rather than shadow maps, because
  the petals bend in the vertex shader.
