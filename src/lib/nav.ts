export const NAV = [
  { href: "/discover", label: "Discover" },
  { href: "/library", label: "My Library" },
  { href: "/motion", label: "Motion Library" },
  { href: "/prompts", label: "Prompt Studio" },
  { href: "/collections", label: "Collections" },
  { href: "/projects", label: "Projects" },
  { href: "/assets", label: "Assets" },
] as const;

/** Routes not yet implemented. Each is served by an honest status page, never a fake screen. */
export const PLANNED: Record<string, { title: string; phase: number; what: string }> = {
  discover: { title: "Discover", phase: 2, what: "Browse everything you've saved by category, style and technology." },
  library: { title: "My Library", phase: 2, what: "Sections with grid, list and compact views, filters and sorting." },
  motion: { title: "Motion Library", phase: 4, what: "Animation records with sandboxed previews and live controls." },
  prompts: { title: "Prompt Studio", phase: 3, what: "Prompt templates, variables, versions and per-tool output." },
  collections: { title: "Collections", phase: 5, what: "Curated, editorial groupings of your saved items." },
  projects: { title: "Projects", phase: 5, what: "Assemble pages from pinned section versions and generate a full-site prompt." },
  assets: { title: "Assets", phase: 2, what: "Private file library with validated uploads and sanitized SVG." },
  search: { title: "Search", phase: 5, what: "Full-text and fuzzy search across everything (Cmd/Ctrl + K)." },
  new: { title: "Add New", phase: 2, what: "Capture a reference: URL, screenshots, crop sections, paste prompts and code." },
  account: { title: "Account", phase: 7, what: "Profile, preferences, export and import of your library." },
};
