import { buildStyleCombos } from "@/lib/catalog";
import { getCategories, getGuides, getProducts, getSettings } from "@/lib/store";

export const dynamic = "force-dynamic";

function escXml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

export async function GET() {
  const [settings, cats, guides, products] = await Promise.all([
    getSettings(),
    getCategories(),
    getGuides(),
    getProducts(),
  ]);
  const domain = settings.domain.replace(/\/$/, "");
  const defaultMod = "2026-12-06T00:00:00Z";

  const entries: { loc: string; lastmod: string; imgs: string[] }[] = [
    { loc: `${domain}/`, lastmod: defaultMod, imgs: [`${domain}/og-cover.jpg`] },
    { loc: `${domain}/about/`, lastmod: defaultMod, imgs: [] },
    { loc: `${domain}/faq/`, lastmod: defaultMod, imgs: [] },
    { loc: `${domain}/contact/`, lastmod: defaultMod, imgs: [] },
    { loc: `${domain}/shipping-and-returns/`, lastmod: "2026-12-08T00:00:00Z", imgs: [] },
    { loc: `${domain}/guides/`, lastmod: defaultMod, imgs: [] },
  ];

  for (const c of cats.pearl_categories) {
    const imgs = products
      .filter((p) => p.pearl_category === c.key && p.images.length > 0)
      .slice(0, 6)
      .map((p) => `${domain}${p.images[0].src}`);
    entries.push({ loc: `${domain}/collections/${c.slug}/`, lastmod: defaultMod, imgs });
  }

  for (const jc of cats.jewelry_categories) {
    const imgs = products
      .filter((p) => p.jewelry_category === jc.key && p.images.length > 0)
      .slice(0, 6)
      .map((p) => `${domain}${p.images[0].src}`);
    entries.push({ loc: `${domain}/jewelry/${jc.slug}/`, lastmod: defaultMod, imgs });
  }

  for (const combo of buildStyleCombos(cats, products)) {
    const imgs = combo.products
      .filter((p) => p.images.length > 0)
      .slice(0, 4)
      .map((p) => `${domain}${p.images[0].src}`);
    entries.push({ loc: `${domain}${combo.path}`, lastmod: defaultMod, imgs });
  }

  for (const g of guides) {
    entries.push({ loc: `${domain}/guides/${g.slug}/`, lastmod: `${g.updated_at}T00:00:00Z`, imgs: [] });
  }

  for (const p of products) {
    entries.push({
      loc: `${domain}/products/${p.url_slug}/`,
      lastmod: p.updated_at || defaultMod,
      imgs: p.images.slice(0, 4).map((im) => `${domain}${im.src}`),
    });
  }

  const lines = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">',
  ];
  for (const e of entries) {
    lines.push("  <url>");
    lines.push(`    <loc>${escXml(e.loc)}</loc>`);
    lines.push(`    <lastmod>${escXml(e.lastmod)}</lastmod>`);
    for (const im of e.imgs) {
      lines.push(`    <image:image><image:loc>${escXml(im)}</image:loc></image:image>`);
    }
    lines.push("  </url>");
  }
  lines.push("</urlset>");

  return new Response(lines.join("\n") + "\n", {
    headers: { "Content-Type": "application/xml; charset=utf-8" },
  });
}
