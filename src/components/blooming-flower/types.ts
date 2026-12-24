import type { CSSProperties } from "react";

export interface BloomingFlowerProps {
  /** Main petal colour. Inner petals are automatically deepened. */
  petalColor?: string;
  /** Stamen / centre colour. */
  centerColor?: string;
  /** Stem, leaf and sepal colour. */
  stemColor?: string;
  /** Scene background. */
  backgroundColor?: string;
  /** Petals in the outermost layer (inner layers add a few more each). 5–14. */
  petalCount?: number;
  /** Number of overlapping petal layers. 2–6. */
  petalLayers?: number;
  /** Overall scale of the flower head. 1 = default. */
  flowerSize?: number;
  /** Seconds the bud takes to fully open. */
  bloomDuration?: number;
  /** 0 (closed bud) to 1 (fully open). When set, the flower follows this value smoothly. */
  bloomProgress?: number;
  /** Bloom on mount without any input. */
  autoBloom?: boolean;
  /** Open, rest, close and open again, indefinitely. */
  loop?: boolean;
  /** Pointer parallax, petal hover response and click to toggle. */
  interactive?: boolean;
  /** Tie the bloom to how far the component has scrolled into view. */
  scrollControlled?: boolean;
  /** 0 disables wind. 1 is a gentle breeze. */
  windIntensity?: number;
  /** Slow idle turn of the whole flower. 0 disables. */
  rotationSpeed?: number;
  /** Multiplier for all lights. */
  lightingIntensity?: number;
  className?: string;
  style?: CSSProperties;
}

export type ResolvedFlowerProps = Required<
  Omit<BloomingFlowerProps, "className" | "style" | "bloomProgress">
> & { bloomProgress?: number };

export const DEFAULT_PROPS: ResolvedFlowerProps = {
  petalColor: "#f08fa8",
  centerColor: "#f4c04a",
  stemColor: "#3f7a4a",
  backgroundColor: "#080808",
  petalCount: 8,
  petalLayers: 4,
  flowerSize: 1,
  bloomDuration: 9,
  autoBloom: true,
  loop: false,
  interactive: true,
  scrollControlled: false,
  windIntensity: 1,
  rotationSpeed: 0.4,
  lightingIntensity: 1,
};
