import { NextResponse } from "next/server";
import { checkSameOrigin, getAdminSession, verifyCsrfToken } from "@/lib/auth";
import { submitAllUrlsToIndexNow } from "@/lib/google";
import { getSettings } from "@/lib/store";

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

  const res = await submitAllUrlsToIndexNow();
  if (!res.ok) return NextResponse.json(res, { status: 502 });
  return NextResponse.json(res);
}
