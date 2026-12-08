import { NextResponse } from "next/server";
import { checkSameOrigin, getAdminSession, verifyCsrfToken } from "@/lib/auth";
import { getOrders, ORDER_STATUSES, updateOrderStatus, type OrderStatus } from "@/lib/orders";
import { getSettings } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function GET() {
  const sess = await getAdminSession();
  if (!sess) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  return NextResponse.json({ orders: await getOrders() });
}

export async function POST(req: Request) {
  if (!checkSameOrigin(req)) {
    return NextResponse.json({ error: "Same-origin check failed" }, { status: 403 });
  }
  const sess = await getAdminSession();
  if (!sess) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const settings = await getSettings();
  if (!verifyCsrfToken(req.headers.get("x-csrf-token"), sess.sub, settings.cookie_secret)) {
    return NextResponse.json({ error: "Invalid CSRF token" }, { status: 403 });
  }
  const body = (await req.json().catch(() => ({}))) as { ref?: string; status?: string };
  if (!body.ref || !ORDER_STATUSES.includes(body.status as OrderStatus)) {
    return NextResponse.json({ error: "Valid order ref and status required" }, { status: 400 });
  }
  const ok = await updateOrderStatus(body.ref, body.status as OrderStatus);
  if (!ok) return NextResponse.json({ error: "Order not found" }, { status: 404 });
  return NextResponse.json({ ok: true });
}
