import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { checkSameOrigin, getAdminSession, verifyCsrfToken } from "@/lib/auth";
import { getProducts, getSettings, rebuildProductSeoMetadata, saveProducts } from "@/lib/store";
import type { Product } from "@/lib/types";

const round2 = (n: number) => Math.round(n * 100) / 100;

/**
 * Applies a new base price and keeps option (variant) prices in proportion,
 * so a product's sizes/lengths change together with its headline price.
 */
function withPrice(p: Product, newPrice: number): Product {
  const old = p.price_usd > 0 ? p.price_usd : newPrice;
  const factor = newPrice / old;
  const variants = Array.isArray(p.variants)
    ? (p.variants as Record<string, unknown>[]).map((v) =>
        v && typeof v === "object" && Number(v.price) > 0
          ? { ...v, price: String(Math.max(1, round2(Number(v.price) * factor)).toFixed(2)) }
          : v
      )
    : p.variants;
  return {
    ...p,
    price_usd: round2(newPrice),
    max_price_usd: p.max_price_usd ? Math.max(round2(newPrice), round2(p.max_price_usd * factor)) : p.max_price_usd,
    variants,
  };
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
    action?: "update" | "bulk" | "republish";
    product_id?: string;
    title?: string;
    price_usd?: number;
    original_price_usd?: number | null;
    in_stock?: boolean;
    pearl_category?: string;
    percent?: number;
  };

  let products = await getProducts();
  const nowIso = new Date().toISOString();

  if (body.action === "update") {
    const pid = String(body.product_id || "");
    const title = (body.title || "").trim();
    const price = Number(body.price_usd || 0);
    if (!pid || !title || !(price > 0)) {
      return NextResponse.json({ error: "Valid product_id, title, and positive price required" }, { status: 400 });
    }
    const compareAt = Number(body.original_price_usd || 0);
    if (!products.some((p) => p.product_id === pid)) {
      return NextResponse.json({ error: "Product not found" }, { status: 404 });
    }
    products = products.map((p) =>
      p.product_id === pid
        ? {
            ...withPrice(p, price),
            title,
            original_price_usd: compareAt > price ? round2(compareAt) : null,
            in_stock: Boolean(body.in_stock),
            updated_at: nowIso,
          }
        : p
    );
    products = rebuildProductSeoMetadata(products);
    await saveProducts(products);
    revalidatePath("/", "layout");
    return NextResponse.json({ ok: true });
  }

  if (body.action === "bulk") {
    const cat = body.pearl_category || "ALL";
    const pct = Number(body.percent || 0);
    if (pct <= -95 || pct > 500) {
      return NextResponse.json({ error: "Percent out of safe bounds" }, { status: 400 });
    }
    const factor = 1 + pct / 100;
    let updated = 0;
    products = products.map((p) => {
      if (cat === "ALL" || p.pearl_category === cat) {
        updated++;
        const next = withPrice(p, Math.max(1, round2(p.price_usd * factor)));
        return {
          ...next,
          original_price_usd:
            p.original_price_usd && p.original_price_usd > next.price_usd ? p.original_price_usd : null,
          updated_at: nowIso,
        };
      }
      return p;
    });
    products = rebuildProductSeoMetadata(products);
    await saveProducts(products);
    revalidatePath("/", "layout");
    return NextResponse.json({ ok: true, updated });
  }

  if (body.action === "republish") {
    products = rebuildProductSeoMetadata(products);
    await saveProducts(products);
    revalidatePath("/", "layout");
    return NextResponse.json({ ok: true, total: products.length });
  }

  return NextResponse.json({ error: "Unknown action" }, { status: 400 });
}
