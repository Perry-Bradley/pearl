import crypto from "crypto";
import fs from "fs";
import path from "path";

export type ReviewStatus = "pending" | "approved" | "hidden";

export interface ProductReview {
  id: string;
  product_id: string;
  author_name: string;
  author_location: string;
  rating: number;
  title: string;
  body: string;
  status: ReviewStatus;
  /** "customer" = submitted on the website; "admin" = entered by staff (e.g. a review received by email). */
  source?: "customer" | "admin";
  created_at: string;
}

export interface RatingSummary {
  avg: number;
  count: number;
  distribution: Record<1 | 2 | 3 | 4 | 5, number>;
}

const REVIEWS_PATH = path.join(process.cwd(), "data", "store", "reviews.json");

function supabaseConfig() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  return url && key ? { url: url.replace(/\/$/, ""), key } : null;
}

async function supabaseReviews(method = "GET", query = "", body?: unknown) {
  const cfg = supabaseConfig();
  if (!cfg) return null;
  const res = await fetch(`${cfg.url}/rest/v1/pr_reviews${query}`, {
    method,
    headers: {
      apikey: cfg.key,
      Authorization: `Bearer ${cfg.key}`,
      "Content-Type": "application/json",
      Prefer: method === "POST" ? "resolution=merge-duplicates,return=representation" : "return=representation",
    },
    body: body ? JSON.stringify(body) : undefined,
    cache: "no-store",
  });
  if (!res.ok) return null;
  return res.json();
}

export async function getAllReviews(): Promise<ProductReview[]> {
  const sb = await supabaseReviews("GET", "?select=*&order=created_at.desc");
  if (Array.isArray(sb)) return sb as ProductReview[];
  try {
    return JSON.parse(fs.readFileSync(REVIEWS_PATH, "utf-8")) as ProductReview[];
  } catch {
    return [];
  }
}

export async function saveAllReviews(reviews: ProductReview[]): Promise<void> {
  try {
    fs.mkdirSync(path.dirname(REVIEWS_PATH), { recursive: true });
    fs.writeFileSync(REVIEWS_PATH, JSON.stringify(reviews, null, 2), "utf-8");
  } catch (err) {
    // Read-only runtime (Vercel): Supabase already holds the change.
    if (!supabaseConfig()) throw err;
  }
}

export async function addReview(
  input: Omit<ProductReview, "id" | "status" | "created_at">,
  status: ReviewStatus = "pending",
  createdAt?: string
): Promise<ProductReview> {
  const item: ProductReview = {
    ...input,
    id: crypto.randomBytes(8).toString("hex"),
    status,
    created_at: createdAt || new Date().toISOString(),
  };
  const cfg = supabaseConfig();
  if (cfg) {
    await supabaseReviews("POST", "?on_conflict=id", [item]);
  }
  const all = await getAllReviews();
  const next = [item, ...all.filter((r) => r.id !== item.id)];
  await saveAllReviews(next);
  return item;
}

export async function updateReviewStatus(id: string, action: "approved" | "hidden" | "delete"): Promise<void> {
  const cfg = supabaseConfig();
  if (cfg) {
    if (action === "delete") {
      await supabaseReviews("DELETE", `?id=eq.${encodeURIComponent(id)}`);
    } else {
      await supabaseReviews("PATCH", `?id=eq.${encodeURIComponent(id)}`, { status: action });
    }
  }
  const all = await getAllReviews();
  const next =
    action === "delete"
      ? all.filter((r) => r.id !== id)
      : all.map((r) => (r.id === id ? { ...r, status: action } : r));
  await saveAllReviews(next);
}

export function summarizeReviews(reviews: ProductReview[]): RatingSummary {
  const dist: Record<1 | 2 | 3 | 4 | 5, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  let sum = 0;
  for (const r of reviews) {
    const k = Math.min(5, Math.max(1, Math.round(r.rating))) as 1 | 2 | 3 | 4 | 5;
    dist[k] += 1;
    sum += r.rating;
  }
  const count = reviews.length;
  return {
    avg: count > 0 ? Math.round((sum / count) * 10) / 10 : 0,
    count,
    distribution: dist,
  };
}

export async function getApprovedReviewsForProduct(productId: string) {
  const all = await getAllReviews();
  const list = all.filter((r) => r.product_id === productId && r.status === "approved");
  return { reviews: list, summary: summarizeReviews(list) };
}

export async function getLatestApprovedReviews(limit = 6): Promise<ProductReview[]> {
  const all = await getAllReviews();
  return all
    .filter((r) => r.status === "approved")
    .sort((a, b) => b.created_at.localeCompare(a.created_at))
    .slice(0, limit);
}

export async function getRatingSummaryMap(): Promise<Record<string, { avg: number; count: number }>> {
  const all = await getAllReviews();
  const grouped = new Map<string, ProductReview[]>();
  for (const r of all) {
    if (r.status !== "approved") continue;
    if (!grouped.has(r.product_id)) grouped.set(r.product_id, []);
    grouped.get(r.product_id)!.push(r);
  }
  const out: Record<string, { avg: number; count: number }> = {};
  for (const [pid, list] of grouped.entries()) {
    const s = summarizeReviews(list);
    out[pid] = { avg: s.avg, count: s.count };
  }
  return out;
}
