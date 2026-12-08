"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Building2, CheckCircle2, ChevronLeft, CreditCard, Lock, Mail, MessageCircle, ShieldCheck, Smartphone, Wallet } from "lucide-react";
import { formatUsd } from "@/lib/format";
import type { PaymentKind, PublicPaymentMethod } from "@/lib/payments";
import { useBag } from "./BagContext";

const COUNTRIES = [
  "United States", "Canada", "United Kingdom", "Australia", "New Zealand", "Ireland", "France", "Germany",
  "Italy", "Spain", "Netherlands", "Belgium", "Switzerland", "Austria", "Sweden", "Norway", "Denmark",
  "Japan", "Singapore", "Hong Kong", "South Korea", "Taiwan", "United Arab Emirates", "Saudi Arabia",
  "Qatar", "Kuwait", "India", "Philippines", "Malaysia", "Mexico", "Brazil", "South Africa", "Other",
];


const KIND_ICONS: Record<PaymentKind, typeof CreditCard> = {
  bank: Building2,
  card: CreditCard,
  wallet: Smartphone,
  online: Wallet,
  other: MessageCircle,
};

type Field =
  | "first_name" | "last_name" | "email" | "phone" | "country"
  | "address1" | "address2" | "city" | "region" | "postal_code";

const STEPS = [
  { n: 1, title: "Submit your order", body: "Your pieces are reserved immediately. No payment is taken on this website." },
  { n: 2, title: "Payment details by email", body: "Within one business day we email your invoice with the payment details for the method you chose." },
  { n: 3, title: "Delivery", body: "Once payment clears, your pearls are inspected, packaged and dispatched with tracking." },
];

export function CheckoutClient({
  methods,
  concierge,
}: {
  methods: PublicPaymentMethod[];
  concierge: { email?: string; phone?: string };
}) {
  const paymentLabel = (id: string) => methods.find((m) => m.id === id)?.label || id;
  const { items, hydrated, subtotal, totalCount, clearBag } = useBag();
  const [form, setForm] = useState<Record<Field, string>>({
    first_name: "", last_name: "", email: "", phone: "", country: "United States",
    address1: "", address2: "", city: "", region: "", postal_code: "",
  });
  const [payment, setPayment] = useState(methods[0]?.id || "");
  const [notes, setNotes] = useState("");
  const [gift, setGift] = useState(false);
  const [accept, setAccept] = useState(false);
  const [honeypot, setHoneypot] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<{ ref: string; email: string; subtotal: number; payment: string } | null>(null);

  const set = (k: Field) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!accept) {
      setError("Please confirm you agree to be contacted about this order.");
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch("/api/orders/", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customer: form,
          payment_preference: payment,
          notes,
          gift,
          accept_terms: accept,
          company_website: honeypot,
          items: items.map((i) => ({ id: i.id, variant: i.variant, qty: i.qty, title: i.title })),
        }),
      });
      const data = (await res.json().catch(() => ({}))) as { ref?: string; error?: string; subtotal?: number };
      if (!res.ok || !data.ref) throw new Error(data.error || "Something went wrong. Please try again.");
      setDone({ ref: data.ref, email: form.email, subtotal: data.subtotal ?? subtotal, payment });
      clearBag();
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  /* ---------- Confirmation ---------- */
  if (done) {
    return (
      <div className="container-lux py-16 lg:py-24">
        <div className="max-w-2xl mx-auto text-center">
          <CheckCircle2 className="w-12 h-12 mx-auto text-[#8c6e3b] mb-6" strokeWidth={1.2} />
          <p className="eyebrow mb-3">Order request received</p>
          <h1 className="display-title text-4xl sm:text-5xl mb-5">Thank you, {form.first_name}.</h1>
          <p className="text-[15px] text-[#45484f] leading-relaxed mb-8">
            Your pieces are reserved. Within one business day we will email <strong>{done.email}</strong> your formal
            invoice with the payment details for <strong>{paymentLabel(done.payment)}</strong>.
          </p>
          <div className="bg-white border border-[#e4ddd0] p-7 text-left mb-10">
            <div className="flex justify-between border-b border-[#ede7db] pb-4 mb-4">
              <span className="text-[11px] tracking-[0.18em] uppercase text-[#5d5c57]">Order reference</span>
              <span className="font-serif text-xl text-[#0e1014]">{done.ref}</span>
            </div>
            <div className="flex justify-between border-b border-[#ede7db] pb-4 mb-4">
              <span className="text-[11px] tracking-[0.18em] uppercase text-[#5d5c57]">Payment method</span>
              <span className="text-sm text-[#0e1014]">{paymentLabel(done.payment)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[11px] tracking-[0.18em] uppercase text-[#5d5c57]">Order subtotal</span>
              <span className="font-serif text-xl text-[#0e1014]">{formatUsd(done.subtotal)}</span>
            </div>
          </div>
          <div className="grid sm:grid-cols-3 gap-6 text-left mb-12">
            {STEPS.map((s) => (
              <div key={s.n}>
                <p className={`font-serif text-3xl mb-1 ${s.n === 1 ? "text-[#b5945b]" : "text-[#cfc6b5]"}`}>0{s.n}</p>
                <p className="text-sm font-semibold text-[#0e1014] mb-1">{s.title}</p>
                <p className="text-xs text-[#5d5c57] leading-relaxed">{s.body}</p>
              </div>
            ))}
          </div>
          <p className="text-xs text-[#5d5c57] mb-8 max-w-lg mx-auto">
            For your security, we never ask for card numbers by email. Quote your reference <strong>{done.ref}</strong> in
            all correspondence.
          </p>
          <Link href="/" className="btn btn-dark">Continue Shopping</Link>
        </div>
      </div>
    );
  }

  /* ---------- Empty bag ---------- */
  if (hydrated && items.length === 0) {
    return (
      <div className="container-lux py-24 text-center">
        <h1 className="display-title text-4xl mb-4">Your bag is empty</h1>
        <p className="text-sm text-[#5d5c57] mb-8">Add a piece to your bag to begin checkout.</p>
        <Link href="/collections/akoya-pearls/" className="btn btn-dark">Explore Collections</Link>
      </div>
    );
  }

  /* ---------- Checkout form ---------- */
  return (
    <div className="bg-[#fbf9f5]">
      <div className="container-lux py-10 lg:py-14">
        <Link href="/cart/" className="inline-flex items-center gap-1 text-[11px] tracking-[0.18em] uppercase text-[#5d5c57] hover:text-[#0e1014] mb-6">
          <ChevronLeft className="w-3.5 h-3.5" /> Back to bag
        </Link>
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10 border-b border-[#e4ddd0] pb-8">
          <div>
            <p className="eyebrow mb-2">Secure Checkout</p>
            <h1 className="display-title text-4xl sm:text-5xl">Complete Your Order</h1>
          </div>
          <p className="flex items-center gap-2 text-xs text-[#5d5c57]">
            <Lock className="w-3.5 h-3.5 text-[#8c6e3b]" /> No card details are collected on this site
          </p>
        </div>

        <form onSubmit={submit} className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16 items-start" noValidate={false}>
          {/* LEFT: details */}
          <div className="lg:col-span-7 space-y-12">
            {/* How it works */}
            <div className="bg-[#f3eee5] border border-[#e4ddd0] text-[#0e1014] p-7 sm:p-8">
              <p className="eyebrow mb-5">How ordering works</p>
              <ol className="grid sm:grid-cols-3 gap-6">
                {STEPS.map((s) => (
                  <li key={s.n}>
                    <span className="font-serif text-3xl text-[#8c6e3b]">0{s.n}</span>
                    <p className="text-sm font-semibold mt-1 mb-1">{s.title}</p>
                    <p className="text-xs text-[#5d5c57] leading-relaxed">{s.body}</p>
                  </li>
                ))}
              </ol>
            </div>

            <fieldset>
              <legend className="font-serif text-2xl text-[#0e1014] mb-6">1. Contact details</legend>
              <div className="grid sm:grid-cols-2 gap-5">
                <div>
                  <label htmlFor="first_name" className="field-label">First name *</label>
                  <input id="first_name" required autoComplete="given-name" className="field-input" value={form.first_name} onChange={set("first_name")} />
                </div>
                <div>
                  <label htmlFor="last_name" className="field-label">Last name *</label>
                  <input id="last_name" required autoComplete="family-name" className="field-input" value={form.last_name} onChange={set("last_name")} />
                </div>
                <div>
                  <label htmlFor="email" className="field-label">Email *</label>
                  <input id="email" type="email" required autoComplete="email" className="field-input" value={form.email} onChange={set("email")} />
                  <p className="text-[11px] text-[#7c7a74] mt-1.5">Your invoice and payment instructions are sent here.</p>
                </div>
                <div>
                  <label htmlFor="phone" className="field-label">Phone *</label>
                  <input id="phone" type="tel" required autoComplete="tel" className="field-input" value={form.phone} onChange={set("phone")} placeholder="+1 555 000 0000" />
                  <p className="text-[11px] text-[#7c7a74] mt-1.5">For delivery coordination and order verification.</p>
                </div>
              </div>
            </fieldset>

            <fieldset>
              <legend className="font-serif text-2xl text-[#0e1014] mb-6">2. Delivery address</legend>
              <div className="grid sm:grid-cols-2 gap-5">
                <div className="sm:col-span-2">
                  <label htmlFor="country" className="field-label">Country / region *</label>
                  <select id="country" required autoComplete="country-name" className="field-input" value={form.country} onChange={set("country")}>
                    {COUNTRIES.map((c) => (
                      <option key={c}>{c}</option>
                    ))}
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label htmlFor="address1" className="field-label">Street address *</label>
                  <input id="address1" required autoComplete="address-line1" className="field-input" value={form.address1} onChange={set("address1")} />
                </div>
                <div className="sm:col-span-2">
                  <label htmlFor="address2" className="field-label">Apartment, suite, etc.</label>
                  <input id="address2" autoComplete="address-line2" className="field-input" value={form.address2} onChange={set("address2")} />
                </div>
                <div>
                  <label htmlFor="city" className="field-label">City *</label>
                  <input id="city" required autoComplete="address-level2" className="field-input" value={form.city} onChange={set("city")} />
                </div>
                <div className="grid grid-cols-2 gap-5">
                  <div>
                    <label htmlFor="region" className="field-label">State / Province</label>
                    <input id="region" autoComplete="address-level1" className="field-input" value={form.region} onChange={set("region")} />
                  </div>
                  <div>
                    <label htmlFor="postal_code" className="field-label">Postal code *</label>
                    <input id="postal_code" required autoComplete="postal-code" className="field-input" value={form.postal_code} onChange={set("postal_code")} />
                  </div>
                </div>
              </div>
            </fieldset>

            <fieldset>
              <legend className="font-serif text-2xl text-[#0e1014] mb-2">3. Payment method</legend>
              <p className="text-sm text-[#5d5c57] mb-5">
                Choose how you would like to pay. Fine pearl orders are often of significant value, so{" "}
                <strong className="text-[#0e1014]">no card or bank details are entered on this website</strong>.
              </p>
              <div className="flex gap-3 items-start bg-[#f3eee5] border-l-2 border-[#b5945b] px-5 py-4 mb-6">
                <Mail className="w-5 h-5 text-[#8c6e3b] shrink-0 mt-0.5" strokeWidth={1.5} />
                <p className="text-sm text-[#2c2f36] leading-relaxed">
                  <strong className="text-[#0e1014]">Payment details will be sent by email.</strong> After you place your
                  order, we email the payment details for your chosen method
                  {form.email ? (
                    <>
                      {" "}to <strong className="text-[#0e1014] break-all">{form.email}</strong>
                    </>
                  ) : (
                    " to the address above"
                  )}{" "}
                  with your invoice, within one business day. Nothing is charged now.
                </p>
              </div>
              <div className="grid sm:grid-cols-2 gap-3" role="radiogroup" aria-label="Payment method">
                {methods.map((o) => {
                  const Icon = KIND_ICONS[o.kind] || Wallet;
                  const active = payment === o.id;
                  return (
                    <label
                      key={o.id}
                      className={`relative flex gap-3.5 p-4 border cursor-pointer transition-colors ${
                        active ? "border-[#0e1014] bg-white ring-1 ring-[#0e1014]" : "border-[#dcd4c5] bg-white/70 hover:border-[#b5945b]"
                      }`}
                    >
                      <input
                        type="radio"
                        name="payment"
                        value={o.id}
                        checked={active}
                        onChange={() => setPayment(o.id)}
                        className="sr-only"
                      />
                      <Icon className={`w-5 h-5 shrink-0 mt-0.5 ${active ? "text-[#8c6e3b]" : "text-[#9b968d]"}`} strokeWidth={1.4} />
                      <span className="pr-5">
                        <span className="block text-sm font-semibold text-[#0e1014]">{o.label}</span>
                        {o.hint && <span className="block text-xs text-[#5d5c57] mt-1 leading-relaxed">{o.hint}</span>}
                      </span>
                      <span
                        aria-hidden="true"
                        className={`absolute top-4 right-4 w-4 h-4 rounded-full border flex items-center justify-center ${
                          active ? "border-[#0e1014]" : "border-[#cfc6b5]"
                        }`}
                      >
                        {active && <span className="w-2 h-2 rounded-full bg-[#0e1014]" />}
                      </span>
                    </label>
                  );
                })}
              </div>
            </fieldset>

            <fieldset>
              <legend className="font-serif text-2xl text-[#0e1014] mb-6">4. Finishing touches</legend>
              <label className="flex items-center gap-3 mb-5 text-sm text-[#16181c] cursor-pointer">
                <input type="checkbox" checked={gift} onChange={(e) => setGift(e.target.checked)} className="w-4 h-4 accent-[#0e1014]" />
                This is a gift. Please include gift presentation and omit prices from the parcel.
              </label>
              <label htmlFor="notes" className="field-label">Order notes (optional)</label>
              <textarea
                id="notes"
                rows={4}
                maxLength={1500}
                className="field-input resize-y"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Preferred strand length, clasp metal, delivery date, engraving or matching requests…"
              />
            </fieldset>

            {/* Honeypot (hidden from people, visible to bots) */}
            <div aria-hidden="true" className="absolute -left-[9999px] w-px h-px overflow-hidden">
              <label htmlFor="company_website">Company website</label>
              <input id="company_website" tabIndex={-1} autoComplete="off" value={honeypot} onChange={(e) => setHoneypot(e.target.value)} />
            </div>
          </div>

          {/* RIGHT: order summary */}
          <aside className="lg:col-span-5 lg:sticky lg:top-40">
            <div className="bg-white border border-[#e4ddd0]">
              <div className="px-7 py-5 border-b border-[#e4ddd0] flex justify-between items-baseline">
                <h2 className="font-serif text-2xl text-[#0e1014]">Order Summary</h2>
                <span className="text-xs text-[#5d5c57]">{totalCount} item{totalCount === 1 ? "" : "s"}</span>
              </div>
              <ul className="px-7 divide-y divide-[#ede7db] max-h-[360px] overflow-y-auto">
                {!hydrated && <li className="py-6 text-sm text-[#7c7a74]">Loading your bag…</li>}
                {items.map((it) => (
                  <li key={`${it.id}-${it.variant || ""}`} className="flex gap-4 py-4">
                    <div className="relative w-16 h-20 shrink-0 bg-[#f3eee5]">
                      <img src={it.img || "/og-cover.jpg"} alt={it.title} width={64} height={80} className="w-full h-full object-cover" />
                      <span className="absolute -top-2 -right-2 w-5 h-5 rounded-full bg-[#0e1014] text-white text-[10px] flex items-center justify-center">{it.qty}</span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-serif text-[15px] leading-snug text-[#0e1014] line-clamp-2">{it.title}</p>
                      {it.variant && <p className="text-[11px] text-[#5d5c57] mt-0.5">{it.variant}</p>}
                    </div>
                    <p className="text-sm text-[#0e1014] shrink-0">{formatUsd(it.price * it.qty)}</p>
                  </li>
                ))}
              </ul>
              <div className="px-7 py-5 border-t border-[#e4ddd0] space-y-2.5 text-sm">
                <div className="flex justify-between">
                  <span className="text-[#5d5c57]">Subtotal</span>
                  <span className="text-[#0e1014]">{formatUsd(subtotal)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#5d5c57]">Insured shipping</span>
                  <span className="text-[#0e1014]">Free</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#5d5c57]">Duties &amp; taxes</span>
                  <span className="text-[#0e1014]">Confirmed on invoice</span>
                </div>
                <div className="flex justify-between gap-4">
                  <span className="text-[#5d5c57]">Payment method</span>
                  <span className="text-[#0e1014] text-right">{paymentLabel(payment)}</span>
                </div>
              </div>
              <div className="px-7 py-5 border-t border-[#e4ddd0] flex justify-between items-baseline">
                <span className="text-[11px] tracking-[0.18em] uppercase text-[#0e1014] font-semibold">Estimated total</span>
                <span className="font-serif text-3xl text-[#0e1014]">{formatUsd(subtotal)}</span>
              </div>
              <div className="px-7 pb-7 space-y-4">
                <label className="flex items-start gap-3 text-xs text-[#45484f] leading-relaxed cursor-pointer">
                  <input type="checkbox" checked={accept} onChange={(e) => setAccept(e.target.checked)} className="mt-0.5 w-4 h-4 accent-[#0e1014] shrink-0" />
                  I agree that Pearl Reserves may contact me by email and phone to confirm this order and arrange payment and delivery.
                </label>
                {error && (
                  <p role="alert" className="text-sm text-[#8a1c1c] bg-[#fbeeee] border border-[#efc9c9] px-4 py-3">
                    {error}
                  </p>
                )}
                <button type="submit" disabled={submitting || !hydrated || items.length === 0} className="btn btn-dark w-full !py-5">
                  <Lock className="w-3.5 h-3.5" />
                  {submitting ? "Submitting…" : "Place Order Request"}
                </button>
                <p className="text-[11px] text-[#7c7a74] text-center">
                  You will not be charged now. Payment details are sent to your email.
                </p>
              </div>
            </div>

            <div className="mt-6 space-y-3 text-xs text-[#45484f]">
              <p className="flex gap-3">
                <ShieldCheck className="w-4 h-4 text-[#8c6e3b] shrink-0" />
                We never request card numbers by email. Payment is only made using the details on your emailed invoice. If you are unsure, reply to that email to verify them.
              </p>
              {(concierge.email || concierge.phone) && (
                <p className="flex gap-3">
                  <Mail className="w-4 h-4 text-[#8c6e3b] shrink-0" />
                  <span>
                    Questions before ordering?{" "}
                    {concierge.email && (
                      <a href={`mailto:${concierge.email}`} className="underline underline-offset-2">{concierge.email}</a>
                    )}
                    {concierge.email && concierge.phone && " · "}
                    {concierge.phone && <a href={`tel:${concierge.phone}`} className="underline underline-offset-2">{concierge.phone}</a>}
                  </span>
                </p>
              )}
            </div>
          </aside>
        </form>
      </div>
    </div>
  );
}
