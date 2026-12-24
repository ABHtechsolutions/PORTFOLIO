/** Company details. PLACEHOLDER values must be replaced with real information. */
export const SITE = {
  name: "ABH Tech Solutions LLP",
  short: "ABH Tech Solutions",
  phone: "+91 9381233911",
  phoneHref: "tel:+919381233911",
  /** Assumes the same number is on WhatsApp. Change if it is different. */
  whatsappHref: "https://wa.me/919381233911?text=Hello%20ABH%20Tech%20Solutions%2C%20I%20would%20like%20to%20discuss%20a%20website.",
  /** The plain chat link, for the ribbon and the menu. */
  chatHref: "https://wa.me/919381233911",
  email: "hello@example.com", // PLACEHOLDER
  emailIsPlaceholder: true,
  address: "Company address goes here", // PLACEHOLDER
  addressIsPlaceholder: true,
  /** Paste an OpenStreetMap / Google Maps embed URL once the address is known. */
  mapEmbedUrl: "" as string,
} as const;
export const whatsapp = (text?: string) => (text ? `https://wa.me/919381233911?text=${encodeURIComponent(text)}` : SITE.whatsappHref);

/** The six words of the full-screen menu. */
export const MENU = [
  { href: "/", label: "Home" }, { href: "/about", label: "About" }, { href: "/services", label: "Services" },
  { href: "/work", label: "Work" }, { href: "/process", label: "Process" }, { href: "/contact", label: "Contact" },
] as const;

export const NAV_LINKS = [
  { href: "/services", label: "Services" },
  { href: "/work", label: "Concepts" },
  { href: "/process", label: "Process" },
  { href: "/contact", label: "Contact" },
] as const;
