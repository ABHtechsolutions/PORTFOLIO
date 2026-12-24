import { z } from "zod";

export const BUSINESS_TYPES = ["Shop or brand", "Restaurant or cafe", "College or school", "Startup", "Clinic or hospital", "Gym or fitness", "Salon or spa", "Real estate", "Travel", "Photography or creative work", "Events", "Manufacturing", "IT or software", "Other business"] as const;
/** DRAFT ranges. Change them to match how you really quote. */
export const BUDGETS = ["Not sure yet", "Under ₹50,000", "₹50,000 to ₹1,50,000", "₹1,50,000 to ₹5,00,000", "Above ₹5,00,000"] as const;

/** Shared by the browser (instant feedback) and the server action (the real check). */
export const enquirySchema = z.object({
  name: z.string().trim().min(2, "Please enter your name.").max(100, "That name is too long."),
  phone: z.string().trim().regex(/^\+?[\d][\d\s-]{6,17}$/, "Please enter a valid phone number, for example +91 98765 43210."),
  email: z.union([z.literal(""), z.email("Please enter a valid email address, or leave it empty.")]).optional(),
  business: z.enum(BUSINESS_TYPES, "Please choose your type of business."),
  requirement: z.string().trim().min(20, "Please tell us a little more (at least 20 characters).").max(3000, "Please keep this under 3000 characters."),
  budget: z.enum(BUDGETS, "Please choose a budget, or \"Not sure yet\"."),
  website: z.string().max(0).optional(), // honeypot: real people leave this empty
});
export type Enquiry = z.infer<typeof enquirySchema>;
export type FieldErrors = Partial<Record<keyof Enquiry, string>>;

export function fieldErrors(error: z.ZodError): FieldErrors {
  const out: FieldErrors = {};
  for (const i of error.issues) { const k = i.path[0] as keyof Enquiry; if (k && !out[k]) out[k] = i.message; }
  return out;
}
