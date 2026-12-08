import { NextResponse } from "next/server";
import { checkSameOrigin, getAdminSession, verifyCsrfToken } from "@/lib/auth";
import { getConnections, getSettings, saveConnections } from "@/lib/store";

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

  const body = (await req.json().catch(() => ({}))) as {
    gsc_property?: string;
    ga4_property_id?: string;
    service_account_json?: string;
  };
  const prev = await getConnections();
  let saJson = prev.service_account_json;
  const incomingSa = (body.service_account_json || "").trim();
  if (incomingSa) {
    try {
      const parsed = JSON.parse(incomingSa) as { client_email?: string; private_key?: string };
      if (!parsed.client_email || !parsed.private_key) {
        return NextResponse.json({ error: "Service account JSON missing client_email or private_key" }, { status: 400 });
      }
      saJson = incomingSa;
    } catch {
      return NextResponse.json({ error: "Invalid Service Account JSON" }, { status: 400 });
    }
  }

  await saveConnections({
    gsc_property: (body.gsc_property ?? prev.gsc_property).trim(),
    ga4_property_id: (body.ga4_property_id ?? prev.ga4_property_id).trim(),
    service_account_json: saJson,
    updated_at: new Date().toISOString(),
  });
  return NextResponse.json({ ok: true });
}
