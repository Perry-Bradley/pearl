"use client";

import React, { useEffect, useState } from "react";
import { PAYMENT_KINDS, type PaymentKind, type PaymentMethod } from "@/lib/payments";

type PostAdmin = (url: string, body: unknown) => Promise<Record<string, unknown>>;

const input = "w-full border border-[#dcd4c5] px-3 py-2 text-sm bg-white";
const lbl = "block text-[11px] font-semibold uppercase tracking-wider mb-1 text-[#45484f]";

export function AdminPaymentsTab({
  postAdmin,
  setStatus,
}: {
  postAdmin: PostAdmin;
  setStatus: (s: { msg: string; ok: boolean }) => void;
}) {
  const [methods, setMethods] = useState<PaymentMethod[] | null>(null);
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);

  useEffect(() => {
    fetch("/api/admin/payments/")
      .then((r) => r.json())
      .then((d: { methods?: PaymentMethod[] }) => setMethods(d.methods || []))
      .catch(() => setMethods([]));
  }, []);

  const update = (i: number, patch: Partial<PaymentMethod>) => {
    setMethods((list) => (list || []).map((m, idx) => (idx === i ? { ...m, ...patch } : m)));
    setDirty(true);
  };
  const move = (i: number, dir: -1 | 1) => {
    setMethods((list) => {
      const next = [...(list || [])];
      const j = i + dir;
      if (j < 0 || j >= next.length) return next;
      [next[i], next[j]] = [next[j], next[i]];
      return next;
    });
    setDirty(true);
  };
  const remove = (i: number) => {
    if (!confirm("Remove this payment method? Customers will no longer see it at checkout.")) return;
    setMethods((list) => (list || []).filter((_, idx) => idx !== i));
    setDirty(true);
  };
  const add = () => {
    setMethods((list) => [
      ...(list || []),
      { id: "", label: "New payment method", hint: "", kind: "online", enabled: true, instructions: "" },
    ]);
    setDirty(true);
  };

  async function save() {
    if (!methods) return;
    setSaving(true);
    try {
      const res = await postAdmin("/api/admin/payments/", { methods });
      setMethods(res.methods as PaymentMethod[]);
      setDirty(false);
      setStatus({ msg: "Payment methods saved. Checkout, FAQ and footer are updated.", ok: true });
    } catch (e) {
      setStatus({ msg: e instanceof Error ? e.message : "Error", ok: false });
    } finally {
      setSaving(false);
    }
  }

  if (!methods) return <p className="text-sm text-[#5d5c57]">Loading payment methods…</p>;

  return (
    <div className="space-y-5">
      <div className="bg-white border border-[#e4ddd0] p-5 text-sm text-[#45484f] space-y-1.5">
        <p>
          These are the payment options customers choose from at checkout. <strong>No payment is taken on the website.</strong>{" "}
          The customer receives the payment details by email.
        </p>
        <p>
          <strong>Payment details (private)</strong> are optional. If filled in, they are included automatically in the
          customer&apos;s order confirmation email (e.g. your bank account, PayPal address or Zelle number). They are never
          shown on the website. Leave blank to send details manually with your invoice.
        </p>
      </div>

      {methods.map((m, i) => (
        <div key={i} className={`bg-white border p-5 ${m.enabled ? "border-[#e4ddd0]" : "border-dashed border-[#cfc6b5] opacity-75"}`}>
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <label className="inline-flex items-center gap-2 text-sm font-semibold cursor-pointer">
              <input type="checkbox" checked={m.enabled} onChange={(e) => update(i, { enabled: e.target.checked })} className="w-4 h-4 accent-[#0e1014]" />
              {m.enabled ? "Shown at checkout" : "Hidden"}
            </label>
            <div className="flex gap-2 text-xs">
              <button type="button" onClick={() => move(i, -1)} disabled={i === 0} className="border border-[#dcd4c5] px-2.5 py-1 disabled:opacity-30 cursor-pointer">↑ Up</button>
              <button type="button" onClick={() => move(i, 1)} disabled={i === methods.length - 1} className="border border-[#dcd4c5] px-2.5 py-1 disabled:opacity-30 cursor-pointer">↓ Down</button>
              <button type="button" onClick={() => remove(i)} className="border border-red-300 text-red-700 px-2.5 py-1 cursor-pointer">Remove</button>
            </div>
          </div>
          <div className="grid md:grid-cols-3 gap-4">
            <div className="md:col-span-2">
              <label className={lbl}>Name shown to customers</label>
              <input className={input} value={m.label} maxLength={60} onChange={(e) => update(i, { label: e.target.value })} />
            </div>
            <div>
              <label className={lbl}>Type (sets the icon)</label>
              <select className={input} value={m.kind} onChange={(e) => update(i, { kind: e.target.value as PaymentKind })}>
                {PAYMENT_KINDS.map((k) => (
                  <option key={k.value} value={k.value}>{k.label}</option>
                ))}
              </select>
            </div>
            <div className="md:col-span-3">
              <label className={lbl}>Short description at checkout</label>
              <input className={input} value={m.hint} maxLength={180} onChange={(e) => update(i, { hint: e.target.value })} />
            </div>
            <div className="md:col-span-3">
              <label className={lbl}>Payment details emailed to the customer (private, optional)</label>
              <textarea
                className={`${input} font-mono text-xs`}
                rows={3}
                maxLength={1500}
                value={m.instructions || ""}
                placeholder={"e.g. Bank: …  Account name: Pearl Reserves  IBAN/Account: …  SWIFT/Routing: …"}
                onChange={(e) => update(i, { instructions: e.target.value })}
              />
            </div>
          </div>
        </div>
      ))}

      <div className="flex flex-wrap gap-3 sticky bottom-4">
        <button type="button" onClick={add} className="border border-[#0e1014] bg-white text-xs uppercase tracking-wider px-5 py-3 font-semibold cursor-pointer">
          + Add Payment Method
        </button>
        <button type="button" onClick={save} disabled={saving || !dirty} className="bg-[#0e1014] text-white text-xs uppercase tracking-wider px-6 py-3 font-semibold cursor-pointer disabled:opacity-40">
          {saving ? "Saving…" : dirty ? "Save Payment Methods" : "Saved"}
        </button>
      </div>
    </div>
  );
}
