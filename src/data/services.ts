export type Faq = { q: string; a: string };
export type Service = {
  slug: string; title: string; short: string; problem: string;
  forWho: string[]; included: string[]; faq: Faq[]; related: string[];
};

/** DRAFT service list. Confirm the real offering; pages are generated from this file. */
export const SERVICES: Service[] = [
  {
    slug: "business-websites", title: "Business websites",
    short: "A clear, fast website that explains what you do and makes it easy to get in touch.",
    problem: "Visitors leave when a site is slow, confusing or looks like everyone else's.",
    forWho: ["Local and growing businesses", "Professionals and consultants", "Schools, clinics and institutions"],
    included: ["Concept and page plan", "Custom design for phone, tablet and desktop", "Development with contact forms", "Basic search-engine set-up", "Launch and handover"],
    faq: [
      { q: "How many pages will my website have?", a: "Placeholder answer: it depends on your plan. Replace with your real typical range." },
      { q: "Can I edit the content myself?", a: "Yes, where the project needs it. We agree how content is edited during planning." },
    ],
    related: ["restaurant", "college"],
  },
  {
    slug: "online-stores", title: "Online stores",
    short: "A store that shows your products simply and makes buying easy on a phone.",
    problem: "Hard-to-use shops lose customers before they reach the checkout.",
    forWho: ["Brands selling their own products", "Shops moving online", "Makers and small retailers"],
    included: ["Product and category pages", "Cart and checkout", "Connection to a payment provider", "Order emails", "Training to manage products"],
    faq: [
      { q: "Which payment providers can you connect?", a: "Placeholder answer: list the providers you really support." },
      { q: "Can I manage products myself?", a: "Yes. We show you how to add and edit products after launch." },
    ],
    related: ["clothing-brand"],
  },
  {
    slug: "web-applications", title: "Web applications",
    short: "Custom tools such as booking systems, portals and dashboards that run in the browser.",
    problem: "Spreadsheets and manual work slow a business down as it grows.",
    forWho: ["Businesses with a repeating manual process", "Teams that need a private portal or dashboard", "Organisations that take bookings or applications"],
    included: ["Requirements workshop", "Interface design", "Login and user roles", "Development and testing", "Hosting set-up and handover"],
    faq: [
      { q: "How do we decide what to build first?", a: "We list what matters most, build that first and add the rest in stages." },
      { q: "Will it be secure?", a: "We follow standard security practice for logins and data. Details are agreed per project." },
    ],
    related: ["startup", "college"],
  },
];
export const getService = (slug: string) => SERVICES.find((s) => s.slug === slug);
