/** The four steps on the home page. The same words for every visitor. */
export type StepId = "idea" | "concept" | "design" | "launch";
export const STEPS: { id: StepId; title: string; line: string }[] = [
  { id: "idea", title: "Idea", line: "We listen and find the one idea behind your business." },
  { id: "concept", title: "Concept", line: "We sketch how that idea becomes a website." },
  { id: "design", title: "Design", line: "We add colour, words and images." },
  { id: "launch", title: "Launch", line: "We test it, put it live and hand it over." },
];
