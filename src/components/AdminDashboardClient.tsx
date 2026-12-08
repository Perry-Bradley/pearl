"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import type { CategoryMeta, Product, SiteSettings } from "@/lib/types";
import type { OrderRequest, OrderStatus } from "@/lib/orders";
import { AdminPaymentsTab } from "./AdminPaymentsTab";
import { AdminReviewsTab } from "./AdminReviewsTab";

const ORDER_STATUS_OPTIONS: OrderStatus[] = ["new", "invoiced", "paid", "shipped", "cancelled"];
const money = (n: number) => "$" + n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

interface SeoHealth {
  indexable_pages: number;
  sitemap_urls: number;
  sitemap_coverage_pct: number;
  dup_titles: number;
  missing_media: number;
  prices_confirmed: boolean;
  ai_bots: string[];
  issues: string[];
}

interface AdminProps {
  csrf: string;
  initialSettings: Omit<SiteSettings, "admin_password_hash" | "cookie_secret">;
  initialProducts: Product[];
  pearlCategories: CategoryMeta[];
  seoHealth: SeoHealth;
  connectionsMasked: {
    gsc_property: string;
    ga4_property_id: string;
    sa_status: string;
  };
}

export function AdminDashboardClient({
  csrf,
  initialSettings,
  initialProducts,
  pearlCategories,
  seoHealth,
  connectionsMasked,
}: AdminProps) {
  const router = useRouter();
  const [tab, setTab] = useState<"dashboard" | "orders" | "products" | "reviews" | "payments" | "settings" | "connections">("dashboard");
  const [productLimit, setProductLimit] = useState(100);
  const [orders, setOrders] = useState<OrderRequest[] | null>(null);
  const [openOrder, setOpenOrder] = useState<string | null>(null);
  const [status, setStatus] = useState<{ msg: string; ok: boolean } | null>(null);

  const [products, setProducts] = useState(initialProducts);
  const [filterQ, setFilterQ] = useState("");
  const [bulkCat, setBulkCat] = useState("ALL");
  const [bulkPct, setBulkPct] = useState("0");

  const [settings, setSettings] = useState(initialSettings);
  const [sameAsStr, setSameAsStr] = useState(JSON.stringify(initialSettings.same_as || []));
  const [brandsText, setBrandsText] = useState((initialSettings.partner_brands || []).join("\n"));
  const [newPw, setNewPw] = useState("");

  const [gscProp, setGscProp] = useState(connectionsMasked.gsc_property);
  const [ga4Prop, setGa4Prop] = useState(connectionsMasked.ga4_property_id);
  const [saJson, setSaJson] = useState("");

  const [analytics, setAnalytics] = useState<{ gsc?: Record<string, unknown>; ga4?: Record<string, unknown> } | null>(null);

  async function postAdmin(url: string, body: unknown) {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-CSRF-Token": csrf },
      body: JSON.stringify(body),
    });
    const data = (await res.json()) as Record<string, unknown>;
    if (!res.ok) throw new Error(String(data.error || "Request failed"));
    return data;
  }

  async function loadAnalytics() {
    try {
      const res = await fetch("/api/admin/dashboard/");
      if (res.ok) {
        const d = (await res.json()) as { gsc: Record<string, unknown>; ga4: Record<string, unknown> };
        setAnalytics(d);
      }
    } catch {
      // ignore
    }
  }

  async function loadOrders() {
    try {
      const res = await fetch("/api/admin/orders/");
      if (res.ok) setOrders(((await res.json()) as { orders: OrderRequest[] }).orders);
    } catch {
      // ignore
    }
  }

  async function setOrderStatus(ref: string, status: OrderStatus) {
    try {
      await postAdmin("/api/admin/orders/", { ref, status });
      setOrders((list) => (list || []).map((o) => (o.ref === ref ? { ...o, status } : o)));
      setStatus({ msg: `Order ${ref} marked as ${status}.`, ok: true });
    } catch (e) {
      setStatus({ msg: e instanceof Error ? e.message : "Error", ok: false });
    }
  }

  useEffect(() => {
    loadAnalytics();
    loadOrders();
  }, []);

  const visibleProducts = useMemo(() => {
    const q = filterQ.trim().toLowerCase();
    const list = q
      ? products.filter((p) => `${p.title} ${p.sku} ${p.pearl_category}`.toLowerCase().includes(q))
      : products;
    return list;
  }, [products, filterQ]);

  async function saveOneProduct(p: Product) {
    try {
      await postAdmin("/api/admin/products/", {
        action: "update",
        product_id: p.product_id,
        title: p.title,
        price_usd: p.price_usd,
        original_price_usd: p.original_price_usd,
        in_stock: p.in_stock,
      });
      setStatus({ msg: `Saved "${p.title}" and revalidated site.`, ok: true });
    } catch (e) {
      setStatus({ msg: e instanceof Error ? e.message : "Error", ok: false });
    }
  }

  async function applyBulkPrice() {
    try {
      const res = await postAdmin("/api/admin/products/", {
        action: "bulk",
        pearl_category: bulkCat,
        percent: Number(bulkPct),
      });
      setStatus({ msg: `Updated ${res.updated} products by ${bulkPct}% and republished.`, ok: true });
      router.refresh();
    } catch (e) {
      setStatus({ msg: e instanceof Error ? e.message : "Error", ok: false });
    }
  }

  async function republishAll() {
    try {
      const res = await postAdmin("/api/admin/products/", { action: "republish" });
      setStatus({ msg: `Rebuilt SEO metadata & revalidated ${res.total} products.`, ok: true });
    } catch (e) {
      setStatus({ msg: e instanceof Error ? e.message : "Error", ok: false });
    }
  }

  async function saveSettingsForm(e: React.FormEvent) {
    e.preventDefault();
    try {
      await postAdmin("/api/admin/settings/", { ...settings, same_as_json: sameAsStr, partner_brands_text: brandsText });
      setStatus({ msg: "Site settings saved and storefront revalidated.", ok: true });
      router.refresh();
    } catch (e2) {
      setStatus({ msg: e2 instanceof Error ? e2.message : "Error", ok: false });
    }
  }

  async function saveConnectionsForm(e: React.FormEvent) {
    e.preventDefault();
    try {
      await postAdmin("/api/admin/connections/", {
        gsc_property: gscProp,
        ga4_property_id: ga4Prop,
        service_account_json: saJson,
      });
      setSaJson("");
      setStatus({ msg: "Google API connections saved securely server-side.", ok: true });
      loadAnalytics();
    } catch (e2) {
      setStatus({ msg: e2 instanceof Error ? e2.message : "Error", ok: false });
    }
  }

  async function submitIndexNow() {
    try {
      const res = await postAdmin("/api/admin/indexnow/", {});
      setStatus({ msg: `IndexNow submitted ${res.submitted_urls} URLs (HTTP ${res.status}).`, ok: true });
    } catch (e) {
      setStatus({ msg: e instanceof Error ? e.message : "IndexNow submission failed", ok: false });
    }
  }

  async function handleLogout() {
    await postAdmin("/api/admin/logout/", {});
    router.push("/admin/login/");
  }

  const gsc = analytics?.gsc as Record<string, unknown> | undefined;
  const ga4 = analytics?.ga4 as Record<string, unknown> | undefined;

  return (
    <div className="max-w-[1360px] mx-auto px-5 py-10 space-y-6">
      <div className="bg-[#0e1014] text-white p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-[10.5px] tracking-[0.2em] uppercase text-[#c9a96e] font-semibold">
            Pearl Reserves Control Center
          </p>
          <h1 className="font-serif text-3xl font-normal mt-1">Admin &amp; SEO Analytics</h1>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="border border-white/25 text-xs tracking-[0.14em] uppercase px-4 py-2 hover:bg-white/10 cursor-pointer"
        >
          Log Out
        </button>
      </div>

      <div className="flex flex-wrap gap-2 border-b border-[#e4ddd0] pb-3">
        {(["dashboard", "orders", "products", "reviews", "payments", "settings", "connections"] as const).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTab(t)}
            className={`px-4 py-2 text-xs tracking-[0.14em] uppercase font-semibold border cursor-pointer ${
              tab === t ? "bg-[#0e1014] text-white border-[#0e1014]" : "bg-white text-[#0e1014] border-[#dcd4c5]"
            }`}
          >
            {t === "dashboard"
              ? "Dashboard & SEO Health"
              : t === "orders"
              ? `Orders (${orders ? orders.filter((o) => o.status === "new").length + " new" : "…"})`
              : t === "products"
              ? `Products & Prices (${products.length})`
              : t === "reviews"
              ? "Reviews"
              : t === "payments"
              ? "Payment Methods"
              : t === "settings"
              ? "Site Settings & Indexing"
              : "Google Connections"}
          </button>
        ))}
      </div>

      {status && (
        <div
          className={`px-4 py-3 text-sm border ${
            status.ok ? "bg-[#e7f3ec] border-[#9fd0b4] text-[#155234]" : "bg-red-50 border-red-300 text-red-800"
          }`}
        >
          {status.msg}
        </div>
      )}

      {tab === "dashboard" && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white border border-[#e4ddd0] p-5">
              <span className="text-[11px] uppercase tracking-[0.14em] text-[#5d5c57]">Indexable Pages</span>
              <strong className="block font-serif text-3xl text-[#0e1014] mt-1">{seoHealth.indexable_pages}</strong>
            </div>
            <div className="bg-white border border-[#e4ddd0] p-5">
              <span className="text-[11px] uppercase tracking-[0.14em] text-[#5d5c57]">Sitemap Coverage</span>
              <strong className="block font-serif text-3xl text-[#0e1014] mt-1">
                {seoHealth.sitemap_coverage_pct}% ({seoHealth.sitemap_urls})
              </strong>
            </div>
            <div className="bg-white border border-[#e4ddd0] p-5">
              <span className="text-[11px] uppercase tracking-[0.14em] text-[#5d5c57]">Duplicate Titles / Missing Media</span>
              <strong className="block font-serif text-3xl text-[#0e1014] mt-1">
                {seoHealth.dup_titles} / {seoHealth.missing_media}
              </strong>
            </div>
            <div className="bg-white border border-[#e4ddd0] p-5">
              <span className="text-[11px] uppercase tracking-[0.14em] text-[#5d5c57]">Prices Confirmed</span>
              <strong className="block font-serif text-3xl text-[#0e1014] mt-1">
                {seoHealth.prices_confirmed ? "Confirmed" : "Pending"}
              </strong>
            </div>
          </div>

          <div className="bg-white border border-[#e4ddd0] p-6 space-y-3">
            <h2 className="font-serif text-2xl text-[#0e1014]">AI Crawler Access &amp; SEO Issues</h2>
            <div className="flex flex-wrap gap-2">
              {seoHealth.ai_bots.map((b) => (
                <span key={b} className="text-xs px-3 py-1 bg-[#e7f3ec] text-[#155234] font-medium">
                  {b}: Allowed
                </span>
              ))}
            </div>
            <ul className="list-disc pl-5 text-sm text-[#45484f] pt-2">
              {seoHealth.issues.length === 0 ? (
                <li>No technical SEO issues detected.</li>
              ) : (
                seoHealth.issues.map((i) => <li key={i}>{i}</li>)
              )}
            </ul>
          </div>

          <div className="bg-white border border-[#e4ddd0] p-6">
            <div className="flex justify-between items-center mb-3">
              <h2 className="font-serif text-2xl text-[#0e1014]">Google Search Console (28 Days)</h2>
              <button type="button" onClick={loadAnalytics} className="bg-[#0e1014] text-white text-xs px-4 py-2 uppercase tracking-wider cursor-pointer">
                Refresh
              </button>
            </div>
            {!gsc ? (
              <p className="text-sm text-[#5d5c57]">Loading...</p>
            ) : !gsc.connected ? (
              <p className="text-sm text-[#5d5c57]">{String(gsc.error || gsc.message || "Not connected")}</p>
            ) : (
              <pre className="text-xs bg-[#fbf9f5] p-4 overflow-x-auto border border-[#e4ddd0]">
                {JSON.stringify(gsc, null, 2)}
              </pre>
            )}
          </div>

          <div className="bg-white border border-[#e4ddd0] p-6">
            <h2 className="font-serif text-2xl text-[#0e1014] mb-3">Google Analytics 4 (28 Days)</h2>
            {!ga4 ? (
              <p className="text-sm text-[#5d5c57]">Loading...</p>
            ) : !ga4.connected ? (
              <p className="text-sm text-[#5d5c57]">{String(ga4.error || ga4.message || "Not connected")}</p>
            ) : (
              <pre className="text-xs bg-[#fbf9f5] p-4 overflow-x-auto border border-[#e4ddd0]">
                {JSON.stringify(ga4, null, 2)}
              </pre>
            )}
          </div>
        </div>
      )}

      {tab === "products" && (
        <div className="space-y-6">
          <div className="bg-white border border-[#e4ddd0] p-6 flex flex-wrap gap-4 items-end">
            <div className="flex-1 min-w-[200px]">
              <label className="block text-xs uppercase tracking-wider font-semibold mb-1">Category</label>
              <select value={bulkCat} onChange={(e) => setBulkCat(e.target.value)} className="w-full border border-[#dcd4c5] px-3 py-2 text-sm">
                <option value="ALL">All Pearl Categories</option>
                {pearlCategories.map((c) => (
                  <option key={c.key} value={c.key}>{c.name}</option>
                ))}
              </select>
            </div>
            <div className="w-40">
              <label className="block text-xs uppercase tracking-wider font-semibold mb-1">Bulk % Change</label>
              <input type="number" step="0.5" value={bulkPct} onChange={(e) => setBulkPct(e.target.value)} className="w-full border border-[#dcd4c5] px-3 py-2 text-sm" />
            </div>
            <button type="button" onClick={applyBulkPrice} className="bg-[#b5945b] text-white text-xs uppercase tracking-wider px-5 py-2.5 font-semibold cursor-pointer">
              Apply Bulk % &amp; Republish
            </button>
            <button type="button" onClick={republishAll} className="bg-[#0e1014] text-white text-xs uppercase tracking-wider px-5 py-2.5 font-semibold cursor-pointer">
              Save &amp; Republish All
            </button>
          </div>

          <div className="bg-white border border-[#e4ddd0] p-6">
            <input
              type="search"
              placeholder="Filter products by title, SKU, or category..."
              value={filterQ}
              onChange={(e) => setFilterQ(e.target.value)}
              className="w-full max-w-md border border-[#dcd4c5] px-3.5 py-2 text-sm mb-4"
            />
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-[#f3eee5] text-left">
                    <th className="p-2.5">SKU</th>
                    <th className="p-2.5">Category</th>
                    <th className="p-2.5">Title</th>
                    <th className="p-2.5 w-32">Price (USD)</th>
                    <th className="p-2.5 w-32" title="Optional crossed-out 'was' price. Leave empty for none.">Compare-at</th>
                    <th className="p-2.5">Stock</th>
                    <th className="p-2.5">Save</th>
                  </tr>
                </thead>
                <tbody>
                  {visibleProducts.slice(0, productLimit).map((p) => (
                    <tr key={p.product_id} className="border-b border-[#ede7db]">
                      <td className="p-2.5 text-xs font-mono">{p.sku || p.product_id}</td>
                      <td className="p-2.5 text-xs">{p.pearl_category}</td>
                      <td className="p-2.5">
                        <input
                          type="text"
                          value={p.title}
                          onChange={(e) =>
                            setProducts((prev) =>
                              prev.map((x) => (x.product_id === p.product_id ? { ...x, title: e.target.value } : x))
                            )
                          }
                          className="w-full border border-[#dcd4c5] px-2 py-1 text-sm"
                        />
                      </td>
                      <td className="p-2.5">
                        <input
                          type="number"
                          step="0.01"
                          value={p.price_usd}
                          onChange={(e) =>
                            setProducts((prev) =>
                              prev.map((x) =>
                                x.product_id === p.product_id ? { ...x, price_usd: Number(e.target.value) } : x
                              )
                            )
                          }
                          className="w-full border border-[#dcd4c5] px-2 py-1 text-sm"
                        />
                      </td>
                      <td className="p-2.5">
                        <input
                          type="number"
                          step="0.01"
                          placeholder="—"
                          value={p.original_price_usd ?? ""}
                          onChange={(e) =>
                            setProducts((prev) =>
                              prev.map((x) =>
                                x.product_id === p.product_id
                                  ? { ...x, original_price_usd: e.target.value ? Number(e.target.value) : null }
                                  : x
                              )
                            )
                          }
                          className="w-full border border-[#dcd4c5] px-2 py-1 text-sm"
                        />
                      </td>
                      <td className="p-2.5">
                        <input
                          type="checkbox"
                          checked={p.in_stock}
                          onChange={(e) =>
                            setProducts((prev) =>
                              prev.map((x) =>
                                x.product_id === p.product_id ? { ...x, in_stock: e.target.checked } : x
                              )
                            )
                          }
                        />
                      </td>
                      <td className="p-2.5">
                        <button
                          type="button"
                          onClick={() => saveOneProduct(p)}
                          className="border border-[#0e1014] px-3 py-1 text-xs uppercase font-semibold hover:bg-[#0e1014] hover:text-white cursor-pointer"
                        >
                          Save
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="flex items-center justify-between mt-4 text-xs text-[#5d5c57]">
              <span>
                Showing {Math.min(productLimit, visibleProducts.length)} of {visibleProducts.length} products. Edit a price and click Save on that row.
                Option (size/length) prices update in proportion automatically.
              </span>
              {visibleProducts.length > productLimit && (
                <button type="button" onClick={() => setProductLimit((n) => n + 100)} className="border border-[#0e1014] px-4 py-2 uppercase tracking-wider font-semibold cursor-pointer">
                  Show 100 more
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {tab === "settings" && (
        <div className="space-y-6">
          <form onSubmit={saveSettingsForm} className="bg-white border border-[#e4ddd0] p-6 space-y-4">
            <h2 className="font-serif text-2xl text-[#0e1014]">Business Settings, Verification &amp; Indexing</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold uppercase mb-1">Store Name</label>
                <input type="text" value={settings.site_name} onChange={(e) => setSettings({ ...settings, site_name: e.target.value })} className="w-full border border-[#dcd4c5] px-3 py-2 text-sm" />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase mb-1">Canonical Domain</label>
                <input type="text" value={settings.domain} onChange={(e) => setSettings({ ...settings, domain: e.target.value })} className="w-full border border-[#dcd4c5] px-3 py-2 text-sm" />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase mb-1">Business Phone</label>
                <input type="text" value={settings.business_phone} onChange={(e) => setSettings({ ...settings, business_phone: e.target.value })} className="w-full border border-[#dcd4c5] px-3 py-2 text-sm" />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase mb-1">Business Email</label>
                <input type="text" value={settings.business_email} onChange={(e) => setSettings({ ...settings, business_email: e.target.value })} className="w-full border border-[#dcd4c5] px-3 py-2 text-sm" />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase mb-1">Business Address</label>
              <input type="text" value={settings.business_address} onChange={(e) => setSettings({ ...settings, business_address: e.target.value })} className="w-full border border-[#dcd4c5] px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase mb-1">Business Hours</label>
              <input type="text" value={settings.business_hours} onChange={(e) => setSettings({ ...settings, business_hours: e.target.value })} className="w-full border border-[#dcd4c5] px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase mb-1">Social Profile Links (sameAs JSON array)</label>
              <input type="text" value={sameAsStr} onChange={(e) => setSameAsStr(e.target.value)} className="w-full border border-[#dcd4c5] px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase mb-1">Brands we work with (one per line, homepage slider)</label>
              <textarea rows={4} value={brandsText} onChange={(e) => setBrandsText(e.target.value)} placeholder={"Only brands you really work with.\nLeave empty to show pearl origins instead."} className="w-full border border-[#dcd4c5] px-3 py-2 text-sm" />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold uppercase mb-1">Trustpilot review page URL</label>
                <input type="url" value={settings.trustpilot_url || ""} onChange={(e) => setSettings({ ...settings, trustpilot_url: e.target.value })} placeholder="https://www.trustpilot.com/review/pearlreserves.com" className="w-full border border-[#dcd4c5] px-3 py-2 text-sm" />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase mb-1">Trustpilot Business Unit ID (TrustBox)</label>
                <input type="text" value={settings.trustpilot_business_id || ""} onChange={(e) => setSettings({ ...settings, trustpilot_business_id: e.target.value })} className="w-full border border-[#dcd4c5] px-3 py-2 text-sm" />
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold uppercase mb-1">GA4 Measurement ID</label>
                <input type="text" value={settings.ga4_id} onChange={(e) => setSettings({ ...settings, ga4_id: e.target.value })} className="w-full border border-[#dcd4c5] px-3 py-2 text-sm" />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase mb-1">Google Search Console Verification</label>
                <input type="text" value={settings.gsc_verification} onChange={(e) => setSettings({ ...settings, gsc_verification: e.target.value })} className="w-full border border-[#dcd4c5] px-3 py-2 text-sm" />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase mb-1">Bing Webmaster Verification</label>
                <input type="text" value={settings.bing_verification} onChange={(e) => setSettings({ ...settings, bing_verification: e.target.value })} className="w-full border border-[#dcd4c5] px-3 py-2 text-sm" />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase mb-1">IndexNow Key</label>
                <input type="text" value={settings.indexnow_key} onChange={(e) => setSettings({ ...settings, indexnow_key: e.target.value })} className="w-full border border-[#dcd4c5] px-3 py-2 text-sm" />
              </div>
            </div>
            <label className="inline-flex items-center gap-2 pt-2 text-sm cursor-pointer">
              <input type="checkbox" checked={settings.prices_confirmed} onChange={(e) => setSettings({ ...settings, prices_confirmed: e.target.checked })} />
              <span><strong>Prices Confirmed</strong> (removes pending-confirmation notice across storefront &amp; llms.txt)</span>
            </label>
            <div className="flex flex-wrap gap-3 pt-2">
              <button type="submit" className="bg-[#0e1014] text-white text-xs uppercase tracking-wider px-6 py-3 font-semibold cursor-pointer">
                Save Settings &amp; Republish
              </button>
              <button type="button" onClick={submitIndexNow} className="bg-[#b5945b] text-white text-xs uppercase tracking-wider px-6 py-3 font-semibold cursor-pointer">
                Submit All URLs to IndexNow
              </button>
            </div>
          </form>

          <form
            onSubmit={async (e) => {
              e.preventDefault();
              try {
                await postAdmin("/api/admin/settings/", { new_password: newPw });
                setNewPw("");
                setStatus({ msg: "Admin password updated.", ok: true });
              } catch (err) {
                setStatus({ msg: err instanceof Error ? err.message : "Failed", ok: false });
              }
            }}
            className="bg-white border border-[#e4ddd0] p-6 space-y-3"
          >
            <h2 className="font-serif text-2xl text-[#0e1014]">Change Admin Password</h2>
            <input type="password" minLength={10} required placeholder="New password (min 10 chars)" value={newPw} onChange={(e) => setNewPw(e.target.value)} className="w-full max-w-md border border-[#dcd4c5] px-3 py-2 text-sm" />
            <button type="submit" className="block border border-[#0e1014] px-5 py-2 text-xs uppercase font-semibold cursor-pointer">
              Update Password
            </button>
          </form>
        </div>
      )}

      {tab === "orders" && (
        <div className="space-y-4">
          <div className="bg-white border border-[#e4ddd0] p-5 text-sm text-[#45484f]">
            Order requests from checkout. No payment is taken online: email the client an invoice with payment
            instructions, then update the status here. Set <code>RESEND_API_KEY</code> (and optionally{" "}
            <code>ORDER_EMAIL_FROM</code>, <code>ORDER_NOTIFY_EMAIL</code>) to email new orders to you and the client automatically.
          </div>
          {!orders ? (
            <p className="text-sm text-[#5d5c57]">Loading orders…</p>
          ) : orders.length === 0 ? (
            <p className="bg-white border border-[#e4ddd0] p-8 text-center text-sm text-[#5d5c57]">No order requests yet.</p>
          ) : (
            <div className="bg-white border border-[#e4ddd0] overflow-x-auto">
              <table className="w-full text-sm min-w-[900px]">
                <thead className="bg-[#f7f4ed] text-left text-[11px] uppercase tracking-[0.12em] text-[#5d5c57]">
                  <tr>
                    <th className="p-3">Reference</th>
                    <th className="p-3">Date</th>
                    <th className="p-3">Client</th>
                    <th className="p-3">Items</th>
                    <th className="p-3">Subtotal</th>
                    <th className="p-3">Payment</th>
                    <th className="p-3">Email</th>
                    <th className="p-3">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {orders.map((o) => (
                    <React.Fragment key={o.ref}>
                      <tr className="border-t border-[#ede7db] align-top">
                        <td className="p-3">
                          <button type="button" onClick={() => setOpenOrder(openOrder === o.ref ? null : o.ref)} className="font-semibold text-[#8c6e3b] underline cursor-pointer">
                            {o.ref}
                          </button>
                        </td>
                        <td className="p-3 whitespace-nowrap">{new Date(o.created_at).toLocaleString()}</td>
                        <td className="p-3">
                          {o.customer.first_name} {o.customer.last_name}
                          <div className="text-xs text-[#5d5c57]"><a href={`mailto:${o.customer.email}?subject=${encodeURIComponent("Your Pearl Reserves order " + o.ref)}`} className="underline">{o.customer.email}</a></div>
                        </td>
                        <td className="p-3">{o.items.reduce((n, i) => n + i.qty, 0)}</td>
                        <td className="p-3 font-semibold">{money(o.subtotal)}</td>
                        <td className="p-3">{o.payment_label || o.payment_preference}</td>
                        <td className="p-3 text-xs">{o.email_status === "sent" ? "Sent" : o.email_status === "failed" ? "Failed" : "Not configured"}</td>
                        <td className="p-3">
                          <select value={o.status} onChange={(e) => setOrderStatus(o.ref, e.target.value as OrderStatus)} className="border border-[#dcd4c5] px-2 py-1.5 text-xs bg-white">
                            {ORDER_STATUS_OPTIONS.map((st) => (
                              <option key={st} value={st}>{st}</option>
                            ))}
                          </select>
                        </td>
                      </tr>
                      {openOrder === o.ref && (
                        <tr className="bg-[#fbf9f5]">
                          <td colSpan={8} className="p-5">
                            <div className="grid md:grid-cols-3 gap-6 text-sm">
                              <div>
                                <p className="text-[11px] uppercase tracking-[0.12em] text-[#8c6e3b] font-semibold mb-2">Delivery</p>
                                <p>{o.customer.first_name} {o.customer.last_name}</p>
                                <p>{o.customer.address1}</p>
                                {o.customer.address2 && <p>{o.customer.address2}</p>}
                                <p>{o.customer.city}{o.customer.region ? `, ${o.customer.region}` : ""} {o.customer.postal_code}</p>
                                <p>{o.customer.country}</p>
                                <p className="mt-2">Tel: {o.customer.phone}</p>
                                {o.gift && <p className="mt-2 font-semibold">Gift presentation requested</p>}
                              </div>
                              <div className="md:col-span-2">
                                <p className="text-[11px] uppercase tracking-[0.12em] text-[#8c6e3b] font-semibold mb-2">Items</p>
                                <ul className="space-y-1.5">
                                  {o.items.map((it) => (
                                    <li key={it.product_id + (it.variant || "")} className="flex justify-between gap-4">
                                      <a href={it.url} target="_blank" rel="noreferrer" className="underline">
                                        {it.qty} × {it.title}{it.variant ? ` (${it.variant})` : ""} · SKU {it.sku}
                                      </a>
                                      <span>{money(it.line_total)}</span>
                                    </li>
                                  ))}
                                </ul>
                                {o.notes && (
                                  <p className="mt-4 p-3 bg-white border border-[#e4ddd0] whitespace-pre-wrap"><strong>Notes:</strong> {o.notes}</p>
                                )}
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {tab === "reviews" && <AdminReviewsTab postAdmin={postAdmin} setStatus={setStatus} products={products} />}

      {tab === "payments" && <AdminPaymentsTab postAdmin={postAdmin} setStatus={setStatus} />}

      {tab === "connections" && (
        <form onSubmit={saveConnectionsForm} className="bg-white border border-[#e4ddd0] p-6 space-y-4">
          <h2 className="font-serif text-2xl text-[#0e1014]">Google Search Console &amp; GA4 Service Account (Server-Side Only)</h2>
          <p className="text-sm text-[#5d5c57]">
            Current status: <strong>{connectionsMasked.sa_status}</strong>
          </p>
          <div>
            <label className="block text-xs font-semibold uppercase mb-1">Search Console Property</label>
            <input type="text" placeholder="sc-domain:pearlreserves.com" value={gscProp} onChange={(e) => setGscProp(e.target.value)} className="w-full border border-[#dcd4c5] px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase mb-1">GA4 Numeric Property ID</label>
            <input type="text" placeholder="123456789" value={ga4Prop} onChange={(e) => setGa4Prop(e.target.value)} className="w-full border border-[#dcd4c5] px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase mb-1">Service Account JSON (leave blank to keep existing)</label>
            <textarea rows={7} value={saJson} onChange={(e) => setSaJson(e.target.value)} className="w-full border border-[#dcd4c5] px-3 py-2 text-xs font-mono" />
          </div>
          <button type="submit" className="bg-[#0e1014] text-white text-xs uppercase tracking-wider px-6 py-3 font-semibold cursor-pointer">
            Save Server-Side Connections
          </button>
        </form>
      )}
    </div>
  );
}
