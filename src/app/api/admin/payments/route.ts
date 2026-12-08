import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { checkSameOrigin, getAdminSession, verifyCsrfToken } from "@/lib/auth";
import { resolvePaymentMethods, sanitizePaymentMethods } from "@/lib/payments";
import { getSettings, saveSettings } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function GET() {
  const sess = await getAdminSession();
  if (!sess) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const settings = await getSettings();
  return NextResponse.json({ methods: resolvePaymentMethods(settings) });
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
  const body = (await req.json().catch(() => ({}))) as { methods?: unknown };
  const cleaned = sanitizePaymentMethods(body.methods);
  if (typeof cleaned === "string") {
    return NextResponse.json({ error: cleaned }, { status: 400 });
  }
  await saveSettings({ ...settings, payment_methods: cleaned });
  revalidatePath("/", "layout");
  return NextResponse.json({ ok: true, methods: cleaned });
}
