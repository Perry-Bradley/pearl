import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { checkSameOrigin, getAdminSession, verifyCsrfToken } from "@/lib/auth";
import { addReview, getAllReviews, updateReviewStatus } from "@/lib/reviews";
import { getProducts, getSettings } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function GET() {
  const sess = await getAdminSession();
  if (!sess) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const [reviews, products] = await Promise.all([getAllReviews(), getProducts()]);
  const titles = new Map(products.map((p) => [p.product_id, { title: p.title, url: `/products/${p.url_slug}/` }]));
  return NextResponse.json({
    reviews: reviews
      .sort((a, b) => b.created_at.localeCompare(a.created_at))
      .map((r) => ({ ...r, product_title: titles.get(r.product_id)?.title || r.product_id, product_url: titles.get(r.product_id)?.url })),
  });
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

  const body = (await req.json().catch(() => ({}))) as {
    id?: string;
    action?: "approved" | "hidden" | "delete" | "create";
    review?: Record<string, unknown>;
  };

  if (body.action === "create") {
    const r = body.review || {};
    const productId = String(r.product_id || "").trim();
    const rating = Math.round(Number(r.rating || 0));
    const authorName = String(r.author_name || "").trim().slice(0, 60);
    const title = String(r.title || "").trim().slice(0, 120);
    const text = String(r.body || "").trim().slice(0, 1500);
    const products = await getProducts();
    const prod = products.find((p) => p.product_id === productId);
    if (!prod || !authorName || !title || !text || rating < 1 || rating > 5) {
      return NextResponse.json({ error: "Product, reviewer name, 1-5 rating, headline and review text are required." }, { status: 400 });
    }
    const dateStr = String(r.date || "").trim();
    const created = await addReview(
      {
        product_id: productId,
        author_name: authorName,
        author_location: String(r.author_location || "").trim().slice(0, 60),
        rating,
        title,
        body: text,
        source: "admin",
      },
      "approved",
      /^\d{4}-\d{2}-\d{2}$/.test(dateStr) ? new Date(dateStr + "T12:00:00Z").toISOString() : undefined
    );
    revalidatePath("/", "layout");
    return NextResponse.json({ ok: true, review: created });
  }
  if (!body.id || !body.action || !["approved", "hidden", "delete"].includes(body.action)) {
    return NextResponse.json({ error: "Valid review id and action required" }, { status: 400 });
  }

  await updateReviewStatus(body.id, body.action);
  revalidatePath("/", "layout");
  return NextResponse.json({ ok: true });
}
