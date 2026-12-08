import { NextResponse } from "next/server";
import { checkSameOrigin, getAdminSession, SESSION_COOKIE_NAME, verifyCsrfToken } from "@/lib/auth";
import { getSettings } from "@/lib/store";

export async function POST(req: Request) {
  if (!checkSameOrigin(req)) {
    return NextResponse.json({ error: "Same-origin check failed" }, { status: 403 });
  }
  const sess = await getAdminSession();
  if (!sess) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const settings = await getSettings();
  if (!verifyCsrfToken(req.headers.get("x-csrf-token"), sess.sub, settings.cookie_secret)) {
    return NextResponse.json({ error: "Invalid CSRF token" }, { status: 403 });
  }
  const res = NextResponse.json({ ok: true });
  res.cookies.set(SESSION_COOKIE_NAME, "", { httpOnly: true, sameSite: "strict", path: "/", maxAge: 0 });
  return res;
}
