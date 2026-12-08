import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { checkSameOrigin, getAdminSession, hashPassword, verifyCsrfToken } from "@/lib/auth";
import { getSettings, saveSettings } from "@/lib/store";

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

  const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  if (typeof body.new_password === "string") {
    if (body.new_password.length < 10) {
      return NextResponse.json({ error: "Password must be at least 10 characters" }, { status: 400 });
    }
    if (process.env.VERCEL) return NextResponse.json({ error: "Manage the admin password through the deployment environment." }, { status: 409 });
    await saveSettings({ ...settings, admin_password_hash: hashPassword(body.new_password) });
    return NextResponse.json({ ok: true });
  }

  let sameAs = settings.same_as;
  if (typeof body.same_as_json === "string") {
    try {
      const parsed = JSON.parse(body.same_as_json);
      if (Array.isArray(parsed)) sameAs = parsed.map(String);
    } catch {
      return NextResponse.json({ error: "sameAs must be a valid JSON array of URLs" }, { status: 400 });
    }
  }

  const updated = {
    ...settings,
    site_name: String(body.site_name ?? settings.site_name).trim(),
    domain: String(body.domain ?? settings.domain).trim(),
    business_address: String(body.business_address ?? settings.business_address).trim(),
    business_phone: String(body.business_phone ?? settings.business_phone).trim(),
    business_email: String(body.business_email ?? settings.business_email).trim(),
    business_hours: String(body.business_hours ?? settings.business_hours).trim(),
    same_as: sameAs,
    ga4_id: String(body.ga4_id ?? settings.ga4_id).trim(),
    gsc_verification: String(body.gsc_verification ?? settings.gsc_verification).trim(),
    bing_verification: String(body.bing_verification ?? settings.bing_verification).trim(),
    indexnow_key: String(body.indexnow_key ?? settings.indexnow_key).trim(),
    prices_confirmed: Boolean(body.prices_confirmed),
    partner_brands:
      typeof body.partner_brands_text === "string"
        ? body.partner_brands_text.split("\n").map((b) => b.trim()).filter(Boolean).slice(0, 40)
        : settings.partner_brands || [],
    trustpilot_url: String(body.trustpilot_url ?? settings.trustpilot_url ?? "").trim(),
    trustpilot_business_id: String(body.trustpilot_business_id ?? settings.trustpilot_business_id ?? "")
      .trim()
      .replace(/[^a-zA-Z0-9]/g, ""),
  };

  await saveSettings(updated);
  revalidatePath("/", "layout");
  return NextResponse.json({ ok: true });
}
