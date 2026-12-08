"use client";

import React, { useState } from "react";
import { CheckCircle2 } from "lucide-react";

const TOPICS = [
  "Product question",
  "Bespoke strand or loose-pearl matching",
  "Existing order",
  "International delivery",
  "Pearl care or restringing",
  "Other",
];

export function ContactForm() {
  const [state, setState] = useState<"idle" | "sending" | "sent">("idle");
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setState("sending");
    const data = Object.fromEntries(new FormData(e.currentTarget).entries());
    try {
      const res = await fetch("/api/contact/", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      const out = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) throw new Error(out.error || "Something went wrong.");
      setState("sent");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
      setState("idle");
    }
  }

  if (state === "sent") {
    return (
      <div className="bg-white border border-[#e4ddd0] p-10 text-center">
        <CheckCircle2 className="w-10 h-10 mx-auto text-[#8c6e3b] mb-4" strokeWidth={1.2} />
        <p className="font-serif text-3xl text-[#0e1014] mb-2">Thank you</p>
        <p className="text-sm text-[#5d5c57]">A pearl specialist will reply by email within one business day.</p>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="bg-white border border-[#e4ddd0] p-7 sm:p-10 grid sm:grid-cols-2 gap-5">
      <div>
        <label htmlFor="c-name" className="field-label">Name *</label>
        <input id="c-name" name="name" required autoComplete="name" className="field-input" />
      </div>
      <div>
        <label htmlFor="c-email" className="field-label">Email *</label>
        <input id="c-email" name="email" type="email" required autoComplete="email" className="field-input" />
      </div>
      <div>
        <label htmlFor="c-phone" className="field-label">Phone</label>
        <input id="c-phone" name="phone" type="tel" autoComplete="tel" className="field-input" />
      </div>
      <div>
        <label htmlFor="c-topic" className="field-label">Topic</label>
        <select id="c-topic" name="topic" className="field-input">
          {TOPICS.map((t) => (
            <option key={t}>{t}</option>
          ))}
        </select>
      </div>
      <div className="sm:col-span-2">
        <label htmlFor="c-message" className="field-label">Message *</label>
        <textarea id="c-message" name="message" required rows={6} maxLength={3000} className="field-input resize-y" placeholder="Tell us the piece, size, length or occasion you have in mind…" />
      </div>
      <div aria-hidden="true" className="absolute -left-[9999px] w-px h-px overflow-hidden">
        <input name="company_website" tabIndex={-1} autoComplete="off" />
      </div>
      {error && (
        <p role="alert" className="sm:col-span-2 text-sm text-[#8a1c1c] bg-[#fbeeee] border border-[#efc9c9] px-4 py-3">{error}</p>
      )}
      <div className="sm:col-span-2">
        <button type="submit" disabled={state === "sending"} className="btn btn-dark">
          {state === "sending" ? "Sending…" : "Send Message"}
        </button>
      </div>
    </form>
  );
}
