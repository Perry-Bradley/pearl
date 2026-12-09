import crypto from "crypto";
import fs from "fs";
import path from "path";
import { formatUsd, publicValue } from "./format";
import type { PaymentMethod } from "./payments";
import type { Product, SiteSettings } from "./types";

export type OrderStatus = "new" | "invoiced" | "paid" | "shipped" | "cancelled";
export const ORDER_STATUSES: OrderStatus[] = ["new", "invoiced", "paid", "shipped", "cancelled"];

export type PaymentPreference = string;

export interface OrderCustomer {
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  country: string;
  address1: string;
  address2: string;
  city: string;
  region: string;
  postal_code: string;
}

export interface OrderLine {
  product_id: string;
  sku: string;
  title: string;
  variant?: string;
  url: string;
  unit_price: number;
  qty: number;
  line_total: number;
}

export interface OrderRequest {
  ref: string;
  created_at: string;
  status: OrderStatus;
  customer: OrderCustomer;
  payment_preference: PaymentPreference;
  /** Label of the payment method at the time of ordering. */
  payment_label?: string;
  notes: string;
  gift: boolean;
  items: OrderLine[];
  subtotal: number;
  currency: "USD";
  email_status: "sent" | "not_configured" | "failed";
}

const ORDERS_PATH = path.join(process.cwd(), "data", "store", "orders.json");

function supabaseConfig() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  return url && key ? { url: url.replace(/\/$/, ""), key } : null;
}

async function supabaseOrders(method: string, query = "", body?: unknown) {
  const cfg = supabaseConfig();
  if (!cfg) return null;
  try {
    const res = await fetch(`${cfg.url}/rest/v1/pr_orders${query}`, {
      method,
      headers: {
        apikey: cfg.key,
        Authorization: `Bearer ${cfg.key}`,
        "Content-Type": "application/json",
        Prefer: "resolution=merge-duplicates,return=representation",
      },
      body: body ? JSON.stringify(body) : undefined,
      cache: "no-store",
    });
    if (!res.ok) return null;
    return res.json();
  } catch {
    return null;
  }
}

function readLocalOrders(): OrderRequest[] {
  try {
    return JSON.parse(fs.readFileSync(ORDERS_PATH, "utf-8")) as OrderRequest[];
  } catch {
    return [];
  }
}

function writeLocalOrders(orders: OrderRequest[]): void {
  fs.mkdirSync(path.dirname(ORDERS_PATH), { recursive: true });
  fs.writeFileSync(ORDERS_PATH, JSON.stringify(orders, null, 2), "utf-8");
}

export async function getOrders(): Promise<OrderRequest[]> {
  const sb = await supabaseOrders("GET", "?select=*&order=created_at.desc");
  if (Array.isArray(sb) && sb.length > 0) return sb as OrderRequest[];
  return readLocalOrders().sort((a, b) => b.created_at.localeCompare(a.created_at));
}

export async function saveOrder(order: OrderRequest): Promise<void> {
  let localOk = true;
  try {
    const all = readLocalOrders().filter((o) => o.ref !== order.ref);
    all.push(order);
    writeLocalOrders(all);
  } catch {
    localOk = false; // read-only runtime: rely on Supabase / email
  }
  const sb = await supabaseOrders("POST", "?on_conflict=ref", [order]);
  if (!localOk && !sb) {
    throw new Error("Order storage unavailable");
  }
}

export async function updateOrderStatus(ref: string, status: OrderStatus): Promise<boolean> {
  let found = false;
  try {
    const all = readLocalOrders().map((o) => {
      if (o.ref === ref) {
        found = true;
        return { ...o, status };
      }
      return o;
    });
    if (found) writeLocalOrders(all);
  } catch {
    // ignore
  }
  const sb = await supabaseOrders("PATCH", `?ref=eq.${encodeURIComponent(ref)}`, { status });
  return found || Boolean(sb);
}

export function makeOrderRef(now = new Date()): string {
  const d = now.toISOString().slice(2, 10).replace(/-/g, "");
  const rand = crypto.randomBytes(3).toString("hex").toUpperCase();
  return `PR-${d}-${rand}`;
}

/**
 * Re-prices requested lines against the live catalog so client-side prices are never trusted.
 * Returns null for any line that cannot be honoured (unknown or unavailable product).
 */
export function priceLine(
  product: Product,
  variantLabel: string | undefined,
  qty: number
): OrderLine | null {
  if (!product.in_stock) return null;
  let unit = product.price_usd;
  let variant: string | undefined;
  if (variantLabel && Array.isArray(product.variants)) {
    const match = (product.variants as Record<string, unknown>[]).find(
      (v) => v && typeof v === "object" && String(v.title || v.name || "") === variantLabel
    );
    if (!match || match.available === false) return null;
    if (Number(match.price) > 0) unit = Number(match.price);
    variant = variantLabel;
  }
  const safeQty = Math.min(Math.max(1, Math.floor(qty)), 20);
  return {
    product_id: product.product_id,
    sku: product.sku || product.product_id,
    title: product.title,
    variant,
    url: `/products/${product.url_slug}/`,
    unit_price: Math.round(unit * 100) / 100,
    qty: safeQty,
    line_total: Math.round(unit * safeQty * 100) / 100,
  };
}

/* ------------------------------------------------------------------ */
/* Email (Resend HTTP API — set RESEND_API_KEY to enable)              */
/* ------------------------------------------------------------------ */

export function esc(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c] as string);
}

function itemsTable(order: OrderRequest, domain: string): string {
  const rows = order.items
    .map(
      (it) => `<tr>
  <td style="padding:10px 0;border-bottom:1px solid #eee;font-family:Georgia,serif;font-size:15px;color:#0e1014">
    <a href="${esc(domain + it.url)}" style="color:#0e1014;text-decoration:none">${esc(it.title)}</a>
    <div style="font-family:Arial,sans-serif;font-size:12px;color:#777">SKU ${esc(it.sku)}${it.variant ? " · " + esc(it.variant) : ""} · Qty ${it.qty}</div>
  </td>
  <td style="padding:10px 0;border-bottom:1px solid #eee;text-align:right;font-family:Arial,sans-serif;font-size:14px">${formatUsd(it.line_total)}</td>
</tr>`
    )
    .join("");
  return `<table width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse">${rows}
<tr><td style="padding:14px 0;font-family:Arial,sans-serif;font-size:12px;letter-spacing:2px;text-transform:uppercase;color:#555">Subtotal</td>
<td style="padding:14px 0;text-align:right;font-family:Georgia,serif;font-size:20px;color:#0e1014">${formatUsd(order.subtotal)}</td></tr></table>`;
}

export function emailShell(inner: string, domain = "https://pearlreserves.com"): string {
  return `<!doctype html><html><body style="margin:0;background:#f7f4ee;padding:32px 16px">
<table width="100%" cellpadding="0" cellspacing="0"><tr><td align="center">
<table width="600" cellpadding="0" cellspacing="0" style="background:#ffffff;max-width:600px;border:1px solid #e4ddd0">
<tr><td style="padding:30px 36px 22px;text-align:center;border-bottom:1px solid #e4ddd0">
<img src="${esc(domain)}/icon-192.png" width="64" height="64" alt="Pearl Reserves" style="display:inline-block;border-radius:50%">
<div style="margin-top:10px;font-family:Georgia,serif;font-size:15px;letter-spacing:6px;color:#8c6e3b">PEARL RESERVES</div></td></tr>
<tr><td style="padding:32px 36px;font-family:Arial,sans-serif;font-size:14px;line-height:1.6;color:#2c2f36">${inner}</td></tr>
<tr><td style="padding:18px 36px;text-align:center;font-family:Arial,sans-serif;font-size:12px;color:#8a8780;background:#fbf9f5">Questions? Just reply to this email.<br><a href="${esc(domain)}" style="color:#8c6e3b;text-decoration:none">${esc(domain.replace(/^https?:\/\//, ""))}</a></td></tr>
</table></td></tr></table></body></html>`;
}

export async function sendEmail(to: string, subject: string, html: string, replyTo?: string): Promise<boolean> {
  const key = process.env.RESEND_API_KEY;
  if (!key) return false;
  const from = process.env.ORDER_EMAIL_FROM || "Pearl Reserves <orders@pearlreserves.com>";
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from, to: [to], subject, html, ...(replyTo ? { reply_to: replyTo } : {}) }),
    });
    if (!res.ok) console.error(`[email] Resend rejected "${subject}" to ${to}: ${res.status} ${await res.text().catch(() => "")}`);
    else console.log(`[email] sent "${subject}" to ${to}`);
    return res.ok;
  } catch (err) {
    console.error(`[email] could not reach Resend for "${subject}":`, err);
    return false;
  }
}

export async function sendOrderEmails(
  order: OrderRequest,
  settings: SiteSettings,
  method?: PaymentMethod
): Promise<OrderRequest["email_status"]> {
  if (!process.env.RESEND_API_KEY) {
    console.error(`[email] RESEND_API_KEY is not set; no emails sent for ${order.ref}`);
    return "not_configured";
  }
  const domain = settings.domain.replace(/\/$/, "");
  const storeEmail = process.env.ORDER_NOTIFY_EMAIL || publicValue(settings.business_email);
  const c = order.customer;
  const pay = order.payment_label || method?.label || order.payment_preference;
  const instructions = method?.instructions
    ? `<div style="margin-top:12px;padding:12px;background:#ffffff;border:1px solid #e4ddd0;font-family:Arial,sans-serif;font-size:13px;line-height:1.6">
<div style="font-size:11px;letter-spacing:2px;text-transform:uppercase;color:#8c6e3b;margin-bottom:6px">Payment details</div>
${esc(method.instructions).replace(/\n/g, "<br>")}
<div style="margin-top:8px;color:#777;font-size:12px">Quote your order reference ${esc(order.ref)} when you pay.</div>
</div>`
    : "";
  const address = [c.address1, c.address2, `${c.city}${c.region ? ", " + c.region : ""} ${c.postal_code}`, c.country]
    .filter((x) => x && x.trim())
    .map(esc)
    .join("<br>");

  const step = (n: number, title: string, text: string) => `<tr>
<td width="34" valign="top" style="padding:0 0 14px"><div style="width:26px;height:26px;line-height:26px;border-radius:50%;background:#f3eee5;color:#8c6e3b;text-align:center;font-family:Georgia,serif;font-size:14px">${n}</div></td>
<td valign="top" style="padding:2px 0 14px"><strong style="color:#0e1014">${title}</strong><br><span style="color:#5d5c57">${text}</span></td></tr>`;

  const customerHtml = emailShell(`
<p style="font-family:Georgia,serif;font-size:26px;color:#0e1014;margin:0 0 8px">Thank you, ${esc(c.first_name)}.</p>
<p style="margin:0 0 22px">We've received your order <strong>${esc(order.ref)}</strong> and your pieces are reserved for you.</p>
<table width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 26px;background:#fbf9f5;border-left:3px solid #b5945b"><tr><td style="padding:16px 18px">
<div style="font-family:Georgia,serif;font-size:17px;color:#0e1014;margin-bottom:4px">No payment has been taken.</div>
<div>We'll email you an invoice with <strong>the payment details for ${esc(pay)}</strong> within one business day. Please wait for it before paying.</div>
${instructions}
</td></tr></table>
<p style="margin:0 0 12px;font-size:11px;letter-spacing:2px;text-transform:uppercase;color:#8c6e3b">What happens next</p>
<table width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 18px">
${step(1, "We check your order", "A pearl specialist confirms every piece is ready.")}
${step(2, "You get your invoice", `The final amount and how to pay by ${esc(pay)}. Shipping is free.`)}
${step(3, "We ship it, insured", "Once payment arrives, your order ships with tracking.")}
</table>
<p style="margin:0 0 6px;font-size:11px;letter-spacing:2px;text-transform:uppercase;color:#8c6e3b">Your order</p>
${itemsTable(order, domain)}
<p style="margin:22px 0 4px;font-size:11px;letter-spacing:2px;text-transform:uppercase;color:#8c6e3b">Delivering to</p>
<p style="margin:0 0 22px">${address}</p>
<p style="margin:0;font-size:12px;color:#8a8780">For your safety, we will never ask for card numbers by email.</p>`, domain);

  const storeHtml = emailShell(`
<p style="font-family:Georgia,serif;font-size:22px;color:#0e1014;margin:0 0 16px">New order ${esc(order.ref)} · ${formatUsd(order.subtotal)}</p>
<table width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 20px;background:#fbf9f5;border-left:3px solid #b5945b"><tr><td style="padding:16px 18px">
<div style="font-size:11px;letter-spacing:2px;text-transform:uppercase;color:#8c6e3b;margin-bottom:4px">Client email</div>
<div style="font-family:Georgia,serif;font-size:20px;color:#0e1014;margin-bottom:12px"><a href="mailto:${esc(c.email)}" style="color:#0e1014;text-decoration:none">${esc(c.email)}</a></div>
<a href="mailto:${esc(c.email)}?subject=${encodeURIComponent(`Your Pearl Reserves invoice ${order.ref}`)}" style="display:inline-block;background:#8c6e3b;color:#ffffff;text-decoration:none;padding:10px 18px;font-size:13px;letter-spacing:1px">Email the invoice &rarr;</a>
<div style="margin-top:10px;font-size:12px;color:#777">Or just press Reply: this email replies to the client.</div>
</td></tr></table>
<p style="margin:0 0 4px"><strong>${esc(c.first_name)} ${esc(c.last_name)}</strong> · ${esc(c.phone)}</p>
<p style="margin:0 0 16px">${address}</p>
<p style="margin:0 0 16px"><strong>Payment preference:</strong> ${esc(pay)}${order.gift ? " · <strong>Gift wrapping requested</strong>" : ""}</p>
${order.notes ? `<p style="margin:0 0 16px;padding:12px;background:#f7f4ee"><strong>Client notes:</strong><br>${esc(order.notes).replace(/\n/g, "<br>")}</p>` : ""}
${itemsTable(order, domain)}
<p style="margin:20px 0 0"><a href="${esc(domain)}/admin/" style="color:#8c6e3b">Open the admin dashboard &rarr;</a></p>`, domain);

  const results = await Promise.all([
    sendEmail(c.email, `Your Pearl Reserves order request ${order.ref}`, customerHtml, storeEmail),
    storeEmail ? sendEmail(storeEmail, `New order request ${order.ref} — ${formatUsd(order.subtotal)}`, storeHtml, c.email) : Promise.resolve(true),
  ]);
  return results.every(Boolean) ? "sent" : "failed";
}
