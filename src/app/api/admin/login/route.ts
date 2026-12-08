import { NextResponse } from "next/server";
import {
  checkSameOrigin,
  clearAttempts,
  getClientIp,
  isRateLimited,
  recordFailedAttempt,
  SESSION_COOKIE_NAME,
  signSessionToken,
  verifyPassword,
} from "@/lib/auth";
import { getSettings } from "@/lib/store";

export async function POST(req: Request) {
  if (!checkSameOrigin(req)) {
    return NextResponse.json({ error: "Cross-origin request rejected" }, { status: 403 });
  }
  const ip = getClientIp(req);
  if (isRateLimited(ip)) {
    return NextResponse.json(
      { error: "Too many failed login attempts. Wait 15 minutes and try again." },
      { status: 429 }
    );
  }
  const body = (await req.json().catch(() => ({}))) as { password?: string };
  const settings = await getSettings();
  if (!settings.cookie_secret || !settings.admin_password_hash) {
    return NextResponse.json({ error: "Admin sign-in is unavailable." }, { status: 503 });
  }
  if (!body.password || !verifyPassword(body.password, settings.admin_password_hash)) {
    recordFailedAttempt(ip);
    return NextResponse.json({ error: "Invalid password" }, { status: 401 });
  }

  clearAttempts(ip);
  const token = signSessionToken("admin", settings.cookie_secret);
  const isHttps = req.headers.get("x-forwarded-proto") === "https";
  const res = NextResponse.json({ ok: true });
  res.cookies.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "strict",
    secure: isHttps,
    path: "/",
    maxAge: 86400,
  });
  return res;
}
