import crypto from "crypto";
import fs from "fs";
import path from "path";
import { cookies, headers } from "next/headers";
import { getSettings } from "./store";

const ATTEMPTS_PATH = path.join(process.cwd(), "data", "store", "login_attempts.json");
export const SESSION_COOKIE_NAME = "pr_admin_sess";
const RATE_LIMIT_MAX = 5;
const RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000;
const SESSION_TTL_SEC = 86400;

export function hashPassword(password: string, salt?: string): string {
  const s = salt || crypto.randomBytes(16).toString("hex");
  const dk = crypto.pbkdf2Sync(password, s, 120000, 32, "sha256").toString("hex");
  return `pbkdf2_sha256$${s}$${dk}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  try {
    const [alg, salt, hexdigest] = storedHash.split("$");
    if (alg !== "pbkdf2_sha256" || !salt || !hexdigest) return false;
    const dk = crypto.pbkdf2Sync(password, salt, 120000, 32, "sha256");
    const expected = Buffer.from(hexdigest, "hex");
    return dk.length === expected.length && crypto.timingSafeEqual(dk, expected);
  } catch {
    return false;
  }
}

export function signSessionToken(sub: string, secret: string): string {
  const payload = Buffer.from(
    JSON.stringify({ sub, exp: Math.floor(Date.now() / 1000) + SESSION_TTL_SEC }),
    "utf-8"
  ).toString("base64url");
  const sig = crypto.createHmac("sha256", secret).update(payload).digest("hex");
  return `${payload}.${sig}`;
}

export function verifySessionToken(token: string | undefined, secret: string): { sub: string; exp: number } | null {
  if (!token) return null;
  try {
    const [payload, sig] = token.split(".");
    if (!payload || !sig) return null;
    const expected = crypto.createHmac("sha256", secret).update(payload).digest("hex");
    if (sig.length !== expected.length || !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) {
      return null;
    }
    const parsed = JSON.parse(Buffer.from(payload, "base64url").toString("utf-8")) as { sub: string; exp: number };
    if (!parsed.exp || parsed.exp < Math.floor(Date.now() / 1000)) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function makeCsrfToken(sub: string, secret: string): string {
  return crypto.createHmac("sha256", secret).update(`csrf:${sub}`).digest("hex");
}

export function verifyCsrfToken(token: string | null | undefined, sub: string, secret: string): boolean {
  if (!token) return false;
  const expected = makeCsrfToken(sub, secret);
  return token.length === expected.length && crypto.timingSafeEqual(Buffer.from(token), Buffer.from(expected));
}

export function checkSameOrigin(req: Request): boolean {
  const host = (req.headers.get("host") || "").split(":")[0].toLowerCase();
  const origin = req.headers.get("origin");
  const referer = req.headers.get("referer");
  if (origin) {
    try {
      return new URL(origin).hostname.toLowerCase() === host;
    } catch {
      return false;
    }
  }
  if (referer) {
    try {
      return new URL(referer).hostname.toLowerCase() === host;
    } catch {
      return false;
    }
  }
  return false;
}

export function getClientIp(req: Request): string {
  const xff = req.headers.get("x-forwarded-for");
  if (xff) return xff.split(",")[0].trim();
  return req.headers.get("x-real-ip") || "127.0.0.1";
}

function readAttempts(): Record<string, number[]> {
  try {
    return JSON.parse(fs.readFileSync(ATTEMPTS_PATH, "utf-8")) as Record<string, number[]>;
  } catch {
    return {};
  }
}

function writeAttempts(map: Record<string, number[]>): void {
  try {
    fs.mkdirSync(path.dirname(ATTEMPTS_PATH), { recursive: true });
    fs.writeFileSync(ATTEMPTS_PATH, JSON.stringify(map), "utf-8");
  } catch {
    // ignore in read-only runtimes
  }
}

export function isRateLimited(ip: string): boolean {
  const now = Date.now();
  const map = readAttempts();
  const recent = (map[ip] || []).filter((ts) => now - ts < RATE_LIMIT_WINDOW_MS);
  map[ip] = recent;
  writeAttempts(map);
  return recent.length >= RATE_LIMIT_MAX;
}

export function recordFailedAttempt(ip: string): void {
  const now = Date.now();
  const map = readAttempts();
  const recent = (map[ip] || []).filter((ts) => now - ts < RATE_LIMIT_WINDOW_MS);
  recent.push(now);
  map[ip] = recent;
  writeAttempts(map);
}

export function clearAttempts(ip: string): void {
  const map = readAttempts();
  delete map[ip];
  writeAttempts(map);
}

export async function getAdminSession(): Promise<{ sub: string; csrf: string } | null> {
  const settings = await getSettings();
  if (!settings.cookie_secret || !settings.admin_password_hash) return null;
  const cookieStore = await cookies();
  const tok = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  const sess = verifySessionToken(tok, settings.cookie_secret);
  if (!sess) return null;
  return { sub: sess.sub, csrf: makeCsrfToken(sess.sub, settings.cookie_secret) };
}

export async function getRequestOriginProtocol(): Promise<boolean> {
  const h = await headers();
  return h.get("x-forwarded-proto") === "https";
}
