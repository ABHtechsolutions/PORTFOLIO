"use server";
import { enquirySchema, fieldErrors, type FieldErrors } from "@/lib/enquiry";
import { SITE } from "@/data/site";

export type EnquiryResult = { ok: true } | { ok: false; message: string; errors?: FieldErrors };

const recent = new Map<string, number>(); // tiny in-memory throttle: one enquiry per phone number per minute

export async function submitEnquiry(input: unknown): Promise<EnquiryResult> {
  const parsed = enquirySchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: "Please fix the highlighted fields.", errors: fieldErrors(parsed.error) };
  const d = parsed.data;

  const last = recent.get(d.phone.replace(/\D/g, ""));
  if (last && Date.now() - last < 60_000) return { ok: false, message: "We already received your enquiry a moment ago. Please wait a minute before sending another." };

  const hook = process.env.ENQUIRY_WEBHOOK_URL;
  if (!hook) {
    return { ok: false, message: `Online enquiries are not switched on yet, so nothing was sent. Please call ${SITE.phone} or message us on WhatsApp.` };
  }
  try {
    const res = await fetch(hook, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ ...d, website: undefined, receivedAt: new Date().toISOString() }), signal: AbortSignal.timeout(8000) });
    if (!res.ok) throw new Error(String(res.status));
  } catch {
    return { ok: false, message: `Sorry, we could not send your enquiry just now. Please try again, or call ${SITE.phone}.` };
  }
  recent.set(d.phone.replace(/\D/g, ""), Date.now());
  return { ok: true };
}
