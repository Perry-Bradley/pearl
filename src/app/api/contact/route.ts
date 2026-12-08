import fs from "fs";
import path from "path";
import { NextResponse } from "next/server";
import { checkSameOrigin, getClientIp } from "@/lib/auth";
import { publicValue } from "@/lib/format";
import { emailShell, esc, sendEmail } from "@/lib/orders";
import { getSettings } from "@/lib/store";

export const dynamic = "force-dynamic";

const INQUIRIES_PATH = path.join(process.cwd(), "data", "store", "inquiries.json");
const hits = new Map<string, number[]>();
const str = (v: unknown, max = 200) => String(v ?? "").trim().slice(0, max);

export async function POST(req: Request) {
  if (!checkSameOrigin(req)) {
    return NextResponse.json({ error: "Cross-origin submission rejected." }, { status: 403 });
  }
  const ip = getClientIp(req);
  const now = Date.now();
  const recent = (hits.get(ip) || []).filter((t) => now - t < 10 * 60 * 1000);
  recent.push(now);
  hits.set(ip, recent);
  if (recent.length > 5) {
    return NextResponse.json({ error: "Too many messages. Please try again shortly." }, { status: 429 });
  }

  const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  if (str(body.company_website)) return NextResponse.json({ ok: true });

  const inquiry = {
    id: `INQ-${now.toString(36).toUpperCase()}`,
    created_at: new Date(now).toISOString(),
    name: str(body.name, 100),
    email: str(body.email, 120).toLowerCase(),
    phone: str(body.phone, 40),
    topic: str(body.topic, 60),
    message: str(body.message, 3000),
  };
  if (!inquiry.name || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(inquiry.email) || inquiry.message.length < 5) {
    return NextResponse.json({ error: "Please provide your name, a valid email and a message." }, { status: 400 });
  }

  let stored = false;
  try {
    const all = JSON.parse(fs.existsSync(INQUIRIES_PATH) ? fs.readFileSync(INQUIRIES_PATH, "utf-8") : "[]");
    all.push(inquiry);
    fs.writeFileSync(INQUIRIES_PATH, JSON.stringify(all, null, 2), "utf-8");
    stored = true;
  } catch {
    // read-only runtime
  }

  const settings = await getSettings();
  const to = process.env.ORDER_NOTIFY_EMAIL || publicValue(settings.business_email);
  const sent = to
    ? await sendEmail(
        to,
        `Client enquiry: ${inquiry.topic || "General"} (${inquiry.name})`,
        emailShell(`<p style="font-family:Georgia,serif;font-size:20px;margin:0 0 12px">New enquiry ${esc(inquiry.id)}</p>
<p><strong>${esc(inquiry.name)}</strong> · <a href="mailto:${esc(inquiry.email)}">${esc(inquiry.email)}</a>${inquiry.phone ? " · " + esc(inquiry.phone) : ""}</p>
<p><strong>Topic:</strong> ${esc(inquiry.topic || "General")}</p>
<p style="padding:12px;background:#f7f4ee">${esc(inquiry.message).replace(/\n/g, "<br>")}</p>`),
        inquiry.email
      )
    : false;

  if (!stored && !sent) {
    return NextResponse.json({ error: "We could not send your message. Please email us directly." }, { status: 500 });
  }
  return NextResponse.json({ ok: true });
}
