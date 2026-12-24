"use client";
import { useEffect, useRef, useState, useTransition } from "react";
import { submitEnquiry } from "@/app/(app)/contact/actions";
import { useAudience } from "@/lib/audience";
import { BUDGETS, BUSINESS_TYPES, enquirySchema, fieldErrors, type FieldErrors } from "@/lib/enquiry";

/** Announces what happened. Anything on the page may listen; the form works the same if nothing does. */
const tell = (type: "valid" | "error" | "sent", field?: string) => window.dispatchEvent(new CustomEvent("abh:form", { detail: { type, field } }));

const INPUT = "w-full rounded-xl border bg-white px-4 py-3 text-[15px] text-[#111111] outline-none transition-colors placeholder:text-[var(--quiet)]/70 focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent)]/25";

export function ContactForm() {
  const who = useAudience();
  const form = useRef<HTMLFormElement>(null);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [status, setStatus] = useState<{ kind: "idle" | "ok" | "error"; message?: string }>({ kind: "idle" });
  const [pending, start] = useTransition();
  const done = useRef<HTMLDivElement>(null);
  // the thank-you message is shorter than the form, so bring it back into view and read it out
  useEffect(() => { if (status.kind === "ok") { done.current?.focus({ preventScroll: true }); done.current?.scrollIntoView({ block: "center", behavior: "instant" }); } }, [status.kind]);

  const submit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(e.currentTarget).entries());
    const r = enquirySchema.safeParse(data);
    if (!r.success) {
      const errs = fieldErrors(r.error);
      setErrors(errs); setStatus({ kind: "error", message: "Please fix the highlighted fields." }); tell("error", Object.keys(errs)[0]);
      (form.current?.querySelector(`[name="${Object.keys(errs)[0]}"]`) as HTMLElement | null)?.focus();
      return;
    }
    setErrors({}); setStatus({ kind: "idle" });
    start(async () => {
      const res = await submitEnquiry(r.data);
      if (res.ok) { setStatus({ kind: "ok" }); form.current?.reset(); tell("sent"); }
      else { setErrors(res.errors ?? {}); setStatus({ kind: "error", message: res.message }); tell("error", Object.keys(res.errors ?? {})[0]); }
    });
  };

  // leaving a field: confirm it when it is right, and clear an old error message
  const check = (e: React.FocusEvent<HTMLFormElement>) => {
    const t = e.target as unknown as HTMLInputElement, key = t.name as keyof typeof enquirySchema.shape;
    if (!t.value || !(key in enquirySchema.shape) || key === "website") return;
    if (enquirySchema.shape[key].safeParse(t.value).success) { if (errors[key]) setErrors((p) => ({ ...p, [key]: undefined })); tell("valid", key); }
  };

  // clear an old error while typing. Waiting for blur would move the Send button away in the middle of a click.
  const type = (e: React.FormEvent<HTMLFormElement>) => {
    const t = e.target as unknown as HTMLInputElement, key = t.name as keyof typeof enquirySchema.shape;
    if (errors[key] && enquirySchema.shape[key]?.safeParse(t.value).success) setErrors((p) => ({ ...p, [key]: undefined }));
  };

  const f = (name: keyof FieldErrors, label: string, node: React.ReactNode) => (
    <div>
      <label htmlFor={`f-${name}`} className="mb-1.5 block text-sm font-medium text-[#111111]">{label}</label>
      {node}
      {errors[name] && <p id={`e-${name}`} role="alert" className="mt-1.5 text-sm text-[#b3261e]">{errors[name]}</p>}
    </div>
  );
  const common = (name: keyof FieldErrors) => ({ id: `f-${name}`, name, "aria-invalid": errors[name] ? true : undefined, "aria-describedby": errors[name] ? `e-${name}` : undefined, className: `${INPUT} ${errors[name] ? "border-[#b3261e]" : "border-[var(--rule)]"}` });

  if (status.kind === "ok") {
    return (
      <div ref={done} tabIndex={-1} role="status" className="rounded-2xl outline-none bg-[var(--paper-2)] p-8 text-center">
        <p className="text-2xl font-medium text-[#111111]">Thank you. We have your enquiry.</p>
        <p className="mt-2 text-[var(--quiet)]">We will contact you soon on the phone number you gave us.</p>
        <button type="button" onClick={() => setStatus({ kind: "idle" })} className="mt-6 text-sm font-medium text-[var(--accent-text)] underline underline-offset-4">Send another enquiry</button>
      </div>
    );
  }

  return (
    <form ref={form} onSubmit={submit} onInput={type} onBlur={check} noValidate className="space-y-5" aria-label="Enquiry form">
      <div className="grid gap-5 sm:grid-cols-2">
        {f("name", "Your name", <input {...common("name")} autoComplete="name" />)}
        {f("phone", "Phone", <input {...common("phone")} type="tel" autoComplete="tel" inputMode="tel" placeholder="+91" />)}
      </div>
      {f("email", "Email (optional)", <input {...common("email")} type="email" autoComplete="email" inputMode="email" />)}
      <div className="grid gap-5 sm:grid-cols-2">
        {f("business", "Type of business", <select key={who?.id ?? ""} {...common("business")} defaultValue={who?.businessType ?? ""}><option value="" disabled>Choose one</option>{BUSINESS_TYPES.map((b) => <option key={b}>{b}</option>)}</select>)}
        {f("budget", "Budget", <select {...common("budget")} defaultValue={BUDGETS[0]}>{BUDGETS.map((b) => <option key={b}>{b}</option>)}</select>)}
      </div>
      {f("requirement", "Requirement", <textarea {...common("requirement")} rows={5} placeholder="Tell us what you need the website to do." />)}
      <div aria-hidden className="absolute -left-[9999px]"><label>Leave this empty<input name="website" tabIndex={-1} autoComplete="off" /></label></div>
      {status.kind === "error" && <p role="alert" className="rounded-xl bg-[#fdecea] px-4 py-3 text-sm text-[#8c1d18]">{status.message}</p>}
      <button type="submit" disabled={pending} className="rounded-full bg-[var(--accent)] px-8 py-3.5 text-[15px] font-medium text-[var(--on-accent)] transition hover:brightness-90 disabled:opacity-60">{pending ? "Sending…" : "Send enquiry"}</button>
    </form>
  );
}
