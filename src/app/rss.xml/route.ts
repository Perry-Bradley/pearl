import { getGuides, getSettings } from "@/lib/store";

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
  const [settings, guides] = await Promise.all([getSettings(), getGuides()]);
  const domain = settings.domain.replace(/\/$/, "");

  const items = guides
    .map((g) => {
      const link = `${domain}/guides/${g.slug}/`;
      return `    <item>
      <title>${escXml(g.h1)}</title>
      <link>${escXml(link)}</link>
      <guid isPermaLink="true">${escXml(link)}</guid>
      <pubDate>Sun, 06 Dec 2026 00:00:00 +0000</pubDate>
      <description>${escXml(g.quick_answer)}</description>
    </item>`;
    })
    .join("\n");

  const rss = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>Pearl Reserves Buying Guides</title>
    <link>${escXml(domain)}/guides/</link>
    <description>Gemological comparisons, pearl price reports, sizing charts, CITES customs guidance, and care guides from Pearl Reserves.</description>
    <language>en-us</language>
    <atom:link href="${escXml(domain)}/rss.xml" rel="self" type="application/rss+xml"/>
${items}
  </channel>
</rss>
`;

  return new Response(rss, {
    headers: { "Content-Type": "application/rss+xml; charset=utf-8" },
  });
}
