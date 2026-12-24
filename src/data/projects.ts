/**
 * Concept designs made by ABH Tech Solutions to show how one idea shapes a whole website.
 * They are NOT client work. Replace or add real client projects here (set kind: "client").
 */
export type Project = {
  slug: string; title: string; kind: "concept" | "client"; category: string; line: string;
  preview: "clothing" | "restaurant" | "college" | "startup"; band: "white" | "black" | "grey";
  need: string; concept: string; design: string[]; features: string[]; result: string;
};

export const PROJECTS: Project[] = [
  {
    slug: "clothing-brand", title: "Clothing brand", kind: "concept", category: "Online store", preview: "clothing", band: "grey",
    line: "Simple lines, made to last: the whole store follows one calm idea.",
    need: "A clothing brand needs to show its collection clearly and make buying feel effortless on a phone.",
    concept: "Simple lines, made to last. Every page uses space, one typeface and large product shapes so the clothes do the talking.",
    design: ["Large product images with very little text around them", "A quiet neutral palette so colour comes only from the clothes", "A short path from product to checkout"],
    features: ["Product pages with size and colour choice", "Bag and checkout on one screen", "Journal for new collections"],
    result: "This is a concept design, not built for a client, so there is no live result yet. Add real results here after a client launch.",
  },
  {
    slug: "restaurant", title: "Restaurant", kind: "concept", category: "Business website", preview: "restaurant", band: "black",
    line: "Slow food, warm room: the site feels like walking through the door.",
    need: "A restaurant needs people to feel the atmosphere and book a table without calling.",
    concept: "Slow food, warm room. Dark, warm tones and one large dish photograph create the feeling of an evening out.",
    design: ["One dominant image of the food on every page", "A menu that reads like a printed card", "A single, always-visible reservation button"],
    features: ["Online table booking", "Menu that is easy to update", "Directions and opening hours"],
    result: "This is a concept design, not built for a client, so there is no live result yet.",
  },
  {
    slug: "college", title: "College", kind: "concept", category: "Web application", preview: "college", band: "white",
    line: "Learn, grow, lead: clear paths for students and parents.",
    need: "A college needs students and parents to find courses and apply without confusion.",
    concept: "Learn, grow, lead. Three clear paths (courses, admissions, campus life) put the answers a visitor wants one click away.",
    design: ["Three large entry points on the first screen", "Plain language for course and fee information", "An application form that saves progress"],
    features: ["Course search", "Online application form", "Notices for students and parents"],
    result: "This is a concept design, not built for a client, so there is no live result yet.",
  },
  {
    slug: "startup", title: "Startup", kind: "concept", category: "Web application", preview: "startup", band: "grey",
    line: "Know what matters today: the whole app answers one question.",
    need: "A startup needs new users to understand the product in the first minute, before they lose interest.",
    concept: "Know what matters today. The first screen answers one question, and everything else stays one click away.",
    design: ["One large number and one next action on the first screen", "Calm colours, so only important changes stand out", "The same layout on phone and desktop"],
    features: ["Sign-up in one step", "Live dashboard", "Team accounts and roles"],
    result: "This is a concept design, not built for a client, so there is no live result yet.",
  },
];
export const getProject = (slug: string) => PROJECTS.find((p) => p.slug === slug);
