import { NextResponse } from "next/server";
import { checkSameOrigin, getClientIp } from "@/lib/auth";
import { addReview, getApprovedReviewsForProduct } from "@/lib/reviews";
import { getProducts } from "@/lib/store";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const pid = searchParams.get("product_id") || "";
  if (!pid) {
    return NextResponse.json({ error: "product_id is required" }, { status: 400 });
  }
  const data = await getApprovedReviewsForProduct(pid);
  return NextResponse.json(data);
}

const hits = new Map<string, number[]>();

export async function POST(req: Request) {
  if (!checkSameOrigin(req)) {
    return NextResponse.json({ error: "Cross-origin submission rejected" }, { status: 403 });
  }
  const ip = getClientIp(req);
  const now = Date.now();
  const recent = (hits.get(ip) || []).filter((t) => now - t < 60 * 60 * 1000);
  recent.push(now);
  hits.set(ip, recent);
  if (recent.length > 5) {
    return NextResponse.json({ error: "Too many reviews submitted. Please try again later." }, { status: 429 });
  }

  const body = (await req.json().catch(() => ({}))) as {
    product_id?: string;
    author_name?: string;
    author_location?: string;
    rating?: number;
    title?: string;
    body?: string;
    company_website?: string;
  };
  if (String(body.company_website || "").trim()) {
    return NextResponse.json({ ok: true, pending: true }, { status: 201 });
  }

  const productId = String(body.product_id || "").trim();
  const authorName = String(body.author_name || "").trim().slice(0, 60);
  const authorLocation = String(body.author_location || "").trim().slice(0, 60);
  const rating = Number(body.rating || 0);
  const title = String(body.title || "").trim().slice(0, 120);
  const reviewBody = String(body.body || "").trim().slice(0, 1500);

  if (!productId || !authorName || !title || !reviewBody || !(rating >= 1 && rating <= 5)) {
    return NextResponse.json(
      { error: "Please provide your name, a 1-5 star rating, a headline, and your review." },
      { status: 400 }
    );
  }

  const products = await getProducts();
  const prod = products.find((p) => p.product_id === productId);
  if (!prod) {
    return NextResponse.json({ error: "Product not found" }, { status: 404 });
  }

  const created = await addReview({
    product_id: productId,
    author_name: authorName,
    author_location: authorLocation,
    rating: Math.round(rating),
    title,
    body: reviewBody,
    source: "customer",
  });

  // Customer reviews are held for moderation in Admin → Reviews before they appear on the site.
  return NextResponse.json({ ok: true, pending: true, id: created.id }, { status: 201 });
}
