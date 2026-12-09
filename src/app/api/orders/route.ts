import { NextResponse } from "next/server";
import { checkSameOrigin, getClientIp } from "@/lib/auth";
import {
  makeOrderRef,
  priceLine,
  saveOrder,
  sendOrderEmails,
  type OrderLine,
  type OrderRequest,
} from "@/lib/orders";
import { enabledPaymentMethods } from "@/lib/payments";
import { getProducts, getSettings } from "@/lib/store";

export const dynamic = "force-dynamic";

// Lightweight in-memory throttle: 5 order requests per IP per 10 minutes.
const WINDOW_MS = 10 * 60 * 1000;
const MAX_PER_WINDOW = 5;
const hits = new Map<string, number[]>();

function throttled(ip: string): boolean {
  const now = Date.now();
  const recent = (hits.get(ip) || []).filter((t) => now - t < WINDOW_MS);
  recent.push(now);
  hits.set(ip, recent);
  return recent.length > MAX_PER_WINDOW;
}

const str = (v: unknown, max = 200) => String(v ?? "").trim().slice(0, max);
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export async function POST(req: Request) {
  if (!checkSameOrigin(req)) {
    return NextResponse.json({ error: "Cross-origin submission rejected." }, { status: 403 });
  }
  if (throttled(getClientIp(req))) {
    return NextResponse.json({ error: "Too many requests. Please wait a few minutes or contact us directly." }, { status: 429 });
  }

  const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;

  // Honeypot: real visitors never fill this hidden field.
  if (str(body.company_website)) {
    console.warn(`[orders] honeypot filled (${str(body.company_website, 80)}); order dropped`);
    return NextResponse.json({ ok: true, ref: makeOrderRef() });
  }

  const c = (body.customer || {}) as Record<string, unknown>;
  const customer = {
    first_name: str(c.first_name, 60),
    last_name: str(c.last_name, 60),
    email: str(c.email, 120).toLowerCase(),
    phone: str(c.phone, 40),
    country: str(c.country, 60),
    address1: str(c.address1, 140),
    address2: str(c.address2, 140),
    city: str(c.city, 80),
    region: str(c.region, 80),
    postal_code: str(c.postal_code, 20),
  };

  const missing: string[] = [];
  if (!customer.first_name) missing.push("first name");
  if (!customer.last_name) missing.push("last name");
  if (!EMAIL_RE.test(customer.email)) missing.push("a valid email");
  if (customer.phone.replace(/\D/g, "").length < 6) missing.push("a phone number");
  if (!customer.country) missing.push("country");
  if (!customer.address1) missing.push("street address");
  if (!customer.city) missing.push("city");
  if (!customer.postal_code) missing.push("postal code");
  if (missing.length) {
    return NextResponse.json({ error: `Please provide ${missing.join(", ")}.` }, { status: 400 });
  }
  if (body.accept_terms !== true) {
    return NextResponse.json({ error: "Please confirm you agree to be contacted about this order." }, { status: 400 });
  }

  const settings = await getSettings();
  const payment = str(body.payment_preference, 60);
  const method = enabledPaymentMethods(settings).find((m) => m.id === payment);
  if (!method) {
    return NextResponse.json({ error: "Please choose a payment method." }, { status: 400 });
  }

  const rawItems = Array.isArray(body.items) ? (body.items as Record<string, unknown>[]).slice(0, 30) : [];
  if (rawItems.length === 0) {
    return NextResponse.json({ error: "Your bag is empty." }, { status: 400 });
  }

  const products = await getProducts();
  const byId = new Map(products.map((p) => [p.product_id, p]));
  const lines: OrderLine[] = [];
  const unavailable: string[] = [];
  for (const it of rawItems) {
    const product = byId.get(str(it.id, 80));
    const variant = str(it.variant, 120) || undefined;
    const line = product ? priceLine(product, variant, Number(it.qty) || 1) : null;
    if (line) lines.push(line);
    else unavailable.push(str(it.title, 120) || "An item");
  }
  if (unavailable.length) {
    return NextResponse.json(
      { error: `These pieces are no longer available: ${unavailable.join(", ")}. Please remove them from your bag.` },
      { status: 409 }
    );
  }

  const order: OrderRequest = {
    ref: makeOrderRef(),
    created_at: new Date().toISOString(),
    status: "new",
    customer,
    payment_preference: payment,
    payment_label: method.label,
    notes: str(body.notes, 1500),
    gift: body.gift === true,
    items: lines,
    subtotal: Math.round(lines.reduce((s, l) => s + l.line_total, 0) * 100) / 100,
    currency: "USD",
    email_status: "not_configured",
  };

  order.email_status = await sendOrderEmails(order, settings, method);
  console.log(`[orders] ${order.ref} received, email ${order.email_status}`);

  try {
    await saveOrder(order);
  } catch {
    if (order.email_status !== "sent") {
      return NextResponse.json(
        { error: "We could not record your order. Please try again or contact our concierge directly." },
        { status: 500 }
      );
    }
  }

  return NextResponse.json({
    ok: true,
    ref: order.ref,
    subtotal: order.subtotal,
    email: customer.email,
    email_sent: order.email_status === "sent",
    payment_preference: order.payment_preference,
    payment_label: order.payment_label,
  });
}
