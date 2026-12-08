import { getCategories, getGuides, getProducts, getSettings } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function GET() {
  const [settings, cats, guides, products] = await Promise.all([
    getSettings(),
    getCategories(),
    getGuides(),
    getProducts(),
  ]);
  const domain = settings.domain.replace(/\/$/, "");
  const priceStatus = settings.prices_confirmed
    ? "Confirmed by store owner"
    : "Reference catalog prices pending final client confirmation";

  const lines = [
    "# Pearl Reserves",
    "",
    `> Pearl Reserves (${domain}) is a fine cultured pearl storefront offering ${products.length} curated pieces across ${cats.pearl_categories.length} pearl origins and ${cats.jewelry_categories.length} jewelry silhouettes for global customers.`,
    "",
    "## Verified Catalog Facts",
    `- **Canonical Domain:** ${domain}`,
    `- **Curated Products:** ${products.length} cultured pearl items`,
    `- **Pricing Status:** ${priceStatus}`,
    `- **Business Contact:** ${settings.business_address} | Phone: ${settings.business_phone} | Email: ${settings.business_email} | Hours: ${settings.business_hours}`,
    `- **Sitemap:** ${domain}/sitemap.xml`,
    `- **Guides RSS Feed:** ${domain}/rss.xml`,
    "",
    "## Pearl Variety Categories",
    ...cats.pearl_categories.map((c) => `- [${c.name}](${domain}/collections/${c.slug}/): ${c.meta_description}`),
    "",
    "## Jewelry Categories",
    ...cats.jewelry_categories.map((jc) => `- [${jc.name}](${domain}/jewelry/${jc.slug}/): ${jc.meta_description}`),
    "",
    "## Authoritative Buying Guides",
    ...guides.map((g) => `- [${g.h1}](${domain}/guides/${g.slug}/): ${g.quick_answer}`),
  ];

  return new Response(lines.join("\n") + "\n", {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}
