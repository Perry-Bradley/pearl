"use client";

import React, { useEffect, useMemo, useState } from "react";
import type { Product } from "@/lib/types";

type PostAdmin = (url: string, body: unknown) => Promise<Record<string, unknown>>;

interface AdminReview {
  id: string;
  product_id: string;
  product_title: string;
  product_url?: string;
  author_name: string;
  author_location: string;
  rating: number;
  title: string;
  body: string;
  status: "pending" | "approved" | "hidden";
  source?: "customer" | "admin";
  created_at: string;
}

const input = "w-full border border-[#dcd4c5] px-3 py-2 text-sm bg-white";
const lbl = "block text-[11px] font-semibold uppercase tracking-wider mb-1 text-[#45484f]";
const STATUS_STYLE: Record<string, string> = {
  pending: "bg-[#fff4d6] text-[#7a5a12]",
  approved: "bg-[#e7f3ec] text-[#195d3c]",
  hidden: "bg-[#eee] text-[#555]",
};

export function AdminReviewsTab({
  postAdmin,
  setStatus,
  products,
}: {
  postAdmin: PostAdmin;
  setStatus: (s: { msg: string; ok: boolean }) => void;
  products: Product[];
}) {
  const [reviews, setReviews] = useState<AdminReview[] | null>(null);
  const [filter, setFilter] = useState<"all" | "pending" | "approved" | "hidden">("pending");
  const [showForm, setShowForm] = useState(false);
  const [productQ, setProductQ] = useState("");
  const [form, setForm] = useState({ product_id: "", author_name: "", author_location: "", rating: 5, title: "", body: "", date: "" });

  async function load() {
    try {
      const res = await fetch("/api/admin/reviews/");
      if (res.ok) setReviews(((await res.json()) as { reviews: AdminReview[] }).reviews);
    } catch {
      setReviews([]);
    }
  }
  useEffect(() => {
    load();
  }, []);

  const counts = useMemo(() => {
    const c = { all: 0, pending: 0, approved: 0, hidden: 0 };
    for (const r of reviews || []) {
      c.all++;
      c[r.status]++;
    }
    return c;
  }, [reviews]);

  const productMatches = useMemo(() => {
    const q = productQ.trim().toLowerCase();
    if (q.length < 2) return [];
    return products.filter((p) => `${p.title} ${p.sku}`.toLowerCase().includes(q)).slice(0, 8);
  }, [productQ, products]);

  async function act(id: string, action: "approved" | "hidden" | "delete") {
    if (action === "delete" && !confirm("Delete this review permanently?")) return;
    try {
      await postAdmin("/api/admin/reviews/", { id, action });
      setReviews((list) =>
        action === "delete" ? (list || []).filter((r) => r.id !== id) : (list || []).map((r) => (r.id === id ? { ...r, status: action } : r))
      );
      setStatus({ msg: action === "approved" ? "Review published." : action === "hidden" ? "Review hidden." : "Review deleted.", ok: true });
    } catch (e) {
      setStatus({ msg: e instanceof Error ? e.message : "Error", ok: false });
    }
  }

  async function create(e: React.FormEvent) {
    e.preventDefault();
    try {
      await postAdmin("/api/admin/reviews/", { action: "create", review: form });
      setStatus({ msg: "Review added and published.", ok: true });
      setForm({ product_id: "", author_name: "", author_location: "", rating: 5, title: "", body: "", date: "" });
      setProductQ("");
      setShowForm(false);
      load();
    } catch (err) {
      setStatus({ msg: err instanceof Error ? err.message : "Error", ok: false });
    }
  }

  const selectedProduct = products.find((p) => p.product_id === form.product_id);
  const visible = (reviews || []).filter((r) => filter === "all" || r.status === filter);

  return (
    <div className="space-y-5">
      <div className="bg-white border border-[#e4ddd0] p-5 text-sm text-[#45484f]">
        Reviews customers submit on product pages wait here as <strong>pending</strong> until you publish them. Published
        reviews show star ratings on product pages and cards and are shared with Google as review structured data.
        Only publish <strong>genuine</strong> customer reviews. Invented reviews breach Google&apos;s policies and
        consumer-protection law (e.g. the US FTC rule on fake reviews).
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {(["pending", "approved", "hidden", "all"] as const).map((f) => (
          <button
            key={f}
            type="button"
            onClick={() => setFilter(f)}
            className={`px-3.5 py-2 text-xs uppercase tracking-wider font-semibold border cursor-pointer ${
              filter === f ? "bg-[#0e1014] text-white border-[#0e1014]" : "bg-white border-[#dcd4c5]"
            }`}
          >
            {f} ({counts[f]})
          </button>
        ))}
        <button type="button" onClick={() => setShowForm(!showForm)} className="ml-auto bg-[#b5945b] text-white text-xs uppercase tracking-wider px-4 py-2 font-semibold cursor-pointer">
          {showForm ? "Close" : "+ Add a Review"}
        </button>
      </div>

      {showForm && (
        <form onSubmit={create} className="bg-white border border-[#e4ddd0] p-5 grid md:grid-cols-2 gap-4">
          <p className="md:col-span-2 text-xs text-[#5d5c57]">
            Use this to publish a genuine review you received outside the website (email, phone or in person).
          </p>
          <div className="md:col-span-2 relative">
            <label className={lbl}>Product *</label>
            {selectedProduct ? (
              <div className="flex items-center justify-between border border-[#dcd4c5] px-3 py-2 text-sm">
                <span>{selectedProduct.title} <span className="text-[#7c7a74]">({selectedProduct.sku})</span></span>
                <button type="button" onClick={() => setForm({ ...form, product_id: "" })} className="text-xs underline cursor-pointer">Change</button>
              </div>
            ) : (
              <>
                <input className={input} placeholder="Search product by name or SKU…" value={productQ} onChange={(e) => setProductQ(e.target.value)} />
                {productMatches.length > 0 && (
                  <ul className="absolute z-10 left-0 right-0 bg-white border border-[#dcd4c5] shadow-lg max-h-64 overflow-y-auto">
                    {productMatches.map((p) => (
                      <li key={p.product_id}>
                        <button type="button" onClick={() => setForm({ ...form, product_id: p.product_id })} className="w-full text-left px-3 py-2 text-sm hover:bg-[#f3eee5] cursor-pointer">
                          {p.title} <span className="text-xs text-[#7c7a74]">{p.sku}</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </>
            )}
          </div>
          <div>
            <label className={lbl}>Reviewer name *</label>
            <input className={input} required maxLength={60} value={form.author_name} onChange={(e) => setForm({ ...form, author_name: e.target.value })} />
          </div>
          <div>
            <label className={lbl}>Location</label>
            <input className={input} maxLength={60} value={form.author_location} onChange={(e) => setForm({ ...form, author_location: e.target.value })} />
          </div>
          <div>
            <label className={lbl}>Rating *</label>
            <select className={input} value={form.rating} onChange={(e) => setForm({ ...form, rating: Number(e.target.value) })}>
              {[5, 4, 3, 2, 1].map((n) => (
                <option key={n} value={n}>{"★".repeat(n)} ({n})</option>
              ))}
            </select>
          </div>
          <div>
            <label className={lbl}>Date received</label>
            <input type="date" className={input} value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />
          </div>
          <div className="md:col-span-2">
            <label className={lbl}>Headline *</label>
            <input className={input} required maxLength={120} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
          </div>
          <div className="md:col-span-2">
            <label className={lbl}>Review *</label>
            <textarea className={input} required rows={4} maxLength={1500} value={form.body} onChange={(e) => setForm({ ...form, body: e.target.value })} />
          </div>
          <div className="md:col-span-2">
            <button type="submit" disabled={!form.product_id} className="bg-[#0e1014] text-white text-xs uppercase tracking-wider px-6 py-3 font-semibold cursor-pointer disabled:opacity-40">
              Publish Review
            </button>
          </div>
        </form>
      )}

      {!reviews ? (
        <p className="text-sm text-[#5d5c57]">Loading reviews…</p>
      ) : visible.length === 0 ? (
        <p className="bg-white border border-[#e4ddd0] p-8 text-center text-sm text-[#5d5c57]">No {filter === "all" ? "" : filter} reviews.</p>
      ) : (
        <ul className="space-y-3">
          {visible.map((r) => (
            <li key={r.id} className="bg-white border border-[#e4ddd0] p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-[#b5945b] tracking-wider">{"★".repeat(r.rating)}<span className="text-[#ddd]">{"★".repeat(5 - r.rating)}</span></p>
                  <p className="font-semibold text-[#0e1014] mt-1">{r.title}</p>
                  <p className="text-xs text-[#7c7a74] mt-0.5">
                    {r.author_name}{r.author_location ? ` · ${r.author_location}` : ""} · {new Date(r.created_at).toLocaleDateString()} ·{" "}
                    {r.source === "admin" ? "added by admin" : "website"} · on{" "}
                    {r.product_url ? <a href={r.product_url} target="_blank" rel="noreferrer" className="underline">{r.product_title}</a> : r.product_title}
                  </p>
                </div>
                <span className={`text-[11px] uppercase tracking-wider px-2.5 py-1 font-semibold ${STATUS_STYLE[r.status]}`}>{r.status}</span>
              </div>
              <p className="text-sm text-[#45484f] mt-3 whitespace-pre-line">{r.body}</p>
              <div className="flex gap-2 mt-4 text-xs">
                {r.status !== "approved" && (
                  <button type="button" onClick={() => act(r.id, "approved")} className="bg-[#195d3c] text-white px-3.5 py-1.5 uppercase tracking-wider cursor-pointer">Publish</button>
                )}
                {r.status !== "hidden" && (
                  <button type="button" onClick={() => act(r.id, "hidden")} className="border border-[#dcd4c5] px-3.5 py-1.5 uppercase tracking-wider cursor-pointer">Hide</button>
                )}
                <button type="button" onClick={() => act(r.id, "delete")} className="border border-red-300 text-red-700 px-3.5 py-1.5 uppercase tracking-wider cursor-pointer">Delete</button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
