/** The four steps on the home page. The same words for every visitor. */
export type StepId = "idea" | "concept" | "design" | "launch";
export type TileId = "bulb" | "pencil" | "palette" | "rocket";
export const STEPS: { id: StepId; tile: TileId; title: string; line: string }[] = [
  { id: "idea", tile: "bulb", title: "Idea", line: "We listen and find the one idea behind your business." },
  { id: "concept", tile: "pencil", title: "Concept", line: "We sketch how that idea becomes a website." },
  { id: "design", tile: "palette", title: "Design", line: "We add colour, words and images." },
  { id: "launch", tile: "rocket", title: "Launch", line: "We test it, put it live and hand it over." },
];
