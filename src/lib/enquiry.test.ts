import { describe, expect, it } from "vitest";
import { enquirySchema, fieldErrors } from "./enquiry";

const good = { name: "Asha Rao", phone: "+91 98765 43210", email: "asha@example.com", business: "Shop or brand", budget: "Not sure yet", requirement: "We need a new website for our bakery chain." };

describe("enquiry schema", () => {
  it("accepts a complete enquiry", () => expect(enquirySchema.safeParse(good).success).toBe(true));
  it("reports each bad field with a readable message", () => {
    const r = enquirySchema.safeParse({ name: "A", phone: "abc", email: "nope", business: "", budget: "lots", requirement: "short" });
    expect(r.success).toBe(false);
    if (!r.success) expect(Object.keys(fieldErrors(r.error)).sort()).toEqual(["budget", "business", "email", "name", "phone", "requirement"]);
  });
  it("allows an empty email", () => expect(enquirySchema.safeParse({ ...good, email: "" }).success).toBe(true));
  it("rejects a filled honeypot", () => expect(enquirySchema.safeParse({ ...good, website: "http://spam" }).success).toBe(false));
});
