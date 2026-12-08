import { getCategories, getProducts, getSettings } from "@/lib/store";

/**
 * Google Merchant Center product feed (RSS 2.0 + g: namespace). Add this URL in Merchant Center
 * → Products → Feeds as a scheduled fetch: https://pearlreserves.com/feeds/google-merchant.xml
 * It puts products with their photo and price into Google Shopping and free product listings.
 * Shipping (free) and returns (30 days) are set once in the Merchant Center account settings.
 */
export const dynamic = "force-dynamic";

function esc(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}
function plain(s: string, max: number): string {
  const t = s.replace(/\s+/g, " ").trim();
  return t.length > max ? t.slice(0, max - 1).trimEnd() + "…" : t;
}

export async function GET() {
  const [settings, products, cats] = await Promise.all([getSettings(), getProducts(), getCategories()]);
  const domain = settings.domain.replace(/\/$/, "");
  const jewelryName = new Map(cats.jewelry_categories.map((c) => [c.key, c.name]));
  const pearlName = new Map(cats.pearl_categories.map((c) => [c.key, c.name]));

  const items = products
    .filter((p) => p.images.length > 0 && p.price_usd > 0)
    .map((p) => {
      const onSale = p.original_price_usd && p.original_price_usd > p.price_usd;
      const lines = [
        `<g:id>${esc(p.sku || p.product_id)}</g:id>`,
        `<title>${esc(plain(p.title, 150))}</title>`,
        `<description>${esc(plain(p.description || p.seo_description, 4900))}</description>`,
        `<link>${esc(`${domain}/products/${p.url_slug}/`)}</link>`,
        `<g:image_link>${esc(domain + p.images[0].src)}</g:image_link>`,
        ...p.images.slice(1, 10).map((im) => `<g:additional_image_link>${esc(domain + im.src)}</g:additional_image_link>`),
        `<g:availability>${p.in_stock ? "in_stock" : "out_of_stock"}</g:availability>`,
        onSale
          ? `<g:price>${p.original_price_usd!.toFixed(2)} USD</g:price><g:sale_price>${p.price_usd.toFixed(2)} USD</g:sale_price>`
          : `<g:price>${p.price_usd.toFixed(2)} USD</g:price>`,
        `<g:condition>new</g:condition>`,
        `<g:brand>Pearl Reserves</g:brand>`,
        `<g:identifier_exists>no</g:identifier_exists>`,
        `<g:google_product_category>188</g:google_product_category>`,
        `<g:product_type>${esc(`${pearlName.get(p.pearl_category) || "Pearls"} > ${jewelryName.get(p.jewelry_category) || "Jewelry"}`)}</g:product_type>`,
        p.pearl_color ? `<g:color>${esc(plain(p.pearl_color, 100))}</g:color>` : "",
        p.metal_type ? `<g:material>${esc(plain(`Cultured pearl/${p.metal_type}`, 200))}</g:material>` : "",
        `<g:item_group_id>${esc(p.product_id)}</g:item_group_id>`,
      ].filter(Boolean);
      return `<item>${lines.join("")}</item>`;
    });

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:g="http://base.google.com/ns/1.0">
<channel>
<title>Pearl Reserves</title>
<link>${esc(domain)}/</link>
<description>Fine cultured pearl jewelry</description>
${items.join("\n")}
</channel>
</rss>`;
  return new Response(xml, {
    headers: { "Content-Type": "application/xml; charset=utf-8", "X-Robots-Tag": "noindex", "Cache-Control": "public, max-age=3600" },
  });
}
