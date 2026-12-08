"use client";

import React, { useState } from "react";

export function ReviewForm({ productId, productTitle }: { productId: string; productTitle: string }) {
  const [open, setOpen] = useState(false);
  const [rating, setRating] = useState(0);
  const [hover, setHover] = useState(0);
  const [state, setState] = useState<"idle" | "sending" | "sent">("idle");
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    if (rating < 1) {
      setError("Please choose a star rating.");
      return;
    }
    setState("sending");
    const data = Object.fromEntries(new FormData(e.currentTarget).entries());
    try {
      const res = await fetch("/api/reviews/", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...data, rating, product_id: productId }),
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
      <div className="bg-[#f3eee5] p-6 text-sm text-[#2c2f36]">
        <p className="font-serif text-2xl text-[#0e1014] mb-1">Thank you for your review</p>
        Our team checks every review before it is published. Yours will appear here shortly.
      </div>
    );
  }

  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} className="btn btn-outline">
        Write a Review
      </button>
    );
  }

  return (
    <form onSubmit={submit} className="bg-white border border-[#e4ddd0] p-6 sm:p-8 grid sm:grid-cols-2 gap-5">
      <div className="sm:col-span-2">
        <p className="font-serif text-2xl text-[#0e1014]">Review: {productTitle}</p>
      </div>
      <div className="sm:col-span-2">
        <span className="field-label">Your rating *</span>
        <div className="flex gap-1" role="radiogroup" aria-label="Star rating" onMouseLeave={() => setHover(0)}>
          {[1, 2, 3, 4, 5].map((n) => (
            <button
              key={n}
              type="button"
              role="radio"
              aria-checked={rating === n}
              aria-label={`${n} star${n > 1 ? "s" : ""}`}
              onMouseEnter={() => setHover(n)}
              onClick={() => setRating(n)}
              className="p-0.5 cursor-pointer"
            >
              <svg width="28" height="28" viewBox="0 0 20 20" aria-hidden="true">
                <path
                  d="M10 1.6l2.5 5.4 5.9.6-4.4 4 1.2 5.8L10 14.5l-5.2 2.9L6 11.6l-4.4-4 5.9-.6z"
                  fill={(hover || rating) >= n ? "#b5945b" : "#e2dbcd"}
                />
              </svg>
            </button>
          ))}
        </div>
      </div>
      <div>
        <label htmlFor="rv-name" className="field-label">Name *</label>
        <input id="rv-name" name="author_name" required maxLength={60} className="field-input" />
      </div>
      <div>
        <label htmlFor="rv-loc" className="field-label">Location</label>
        <input id="rv-loc" name="author_location" maxLength={60} placeholder="e.g. London, UK" className="field-input" />
      </div>
      <div className="sm:col-span-2">
        <label htmlFor="rv-title" className="field-label">Headline *</label>
        <input id="rv-title" name="title" required maxLength={120} className="field-input" />
      </div>
      <div className="sm:col-span-2">
        <label htmlFor="rv-body" className="field-label">Your review *</label>
        <textarea id="rv-body" name="body" required rows={5} maxLength={1500} className="field-input resize-y" placeholder="Luster, size, how it wears, the occasion…" />
      </div>
      <div aria-hidden="true" className="absolute -left-[9999px] w-px h-px overflow-hidden">
        <input name="company_website" tabIndex={-1} autoComplete="off" />
      </div>
      {error && (
        <p role="alert" className="sm:col-span-2 text-sm text-[#8a1c1c] bg-[#fbeeee] border border-[#efc9c9] px-4 py-3">{error}</p>
      )}
      <div className="sm:col-span-2 flex flex-wrap items-center gap-4">
        <button type="submit" disabled={state === "sending"} className="btn btn-dark">
          {state === "sending" ? "Submitting…" : "Submit Review"}
        </button>
        <button type="button" onClick={() => setOpen(false)} className="text-[11px] tracking-[0.18em] uppercase text-[#5d5c57] underline underline-offset-4 cursor-pointer">
          Cancel
        </button>
        <p className="text-[11px] text-[#7c7a74] w-full">Reviews are checked by our team before publishing.</p>
      </div>
    </form>
  );
}
