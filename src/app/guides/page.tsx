import Link from "next/link";
import { JsonLd } from "@/components/JsonLd";
import { PageHeader } from "@/components/PageHeader";
import { buildMetadata, breadcrumbJsonLd } from "@/lib/seo";
import { getGuides, getSettings } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  const settings = await getSettings();
  return buildMetadata({
    settings,
    title: "Pearl Buying Guides & Price Comparisons | Pearl Reserves",
    description:
      "Read Pearl Reserves buying guides on pearl prices, Akoya vs Freshwater, Tahitian authentication, Edison vs South Sea, sizing, CITES customs, and care.",
    path: "/guides/",
  });
}

export default async function GuidesIndexPage() {
  const [settings, guides] = await Promise.all([getSettings(), getGuides()]);
  const domain = settings.domain.replace(/\/$/, "");

  return (
    <>
      <JsonLd
        data={[
          breadcrumbJsonLd(domain, [
            { name: "Home", path: "/" },
            { name: "Buying Guides", path: "/guides/" },
          ]),
        ]}
      />
      <PageHeader
        crumb="Buying Guides"
        eyebrow="The Pearl Journal"
        title="Pearl buying guides, price reports & care"
        intro="In-depth, source-cited guides to cultured pearl pricing, species comparisons, millimetre sizing, grading standards, international CITES and customs rules, and long-term care."
      />
      <section className="container-lux py-16 lg:py-24">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-px bg-[#e4ddd0] border border-[#e4ddd0]">
          {guides.map((g, i) => (
            <article key={g.slug} className="bg-[#fbf9f5] hover:bg-white transition-colors p-8 lg:p-10 flex flex-col">
              <div className="flex items-baseline justify-between mb-6">
                <span className="font-serif text-4xl text-[#d8bf8f] leading-none">{String(i + 1).padStart(2, "0")}</span>
                <span className="eyebrow !text-[#7c7a74] text-right">{g.primary_keyword}</span>
              </div>
              <h2 className="font-serif text-2xl leading-snug text-[#0e1014] mb-4">
                <Link href={`/guides/${g.slug}/`} className="hover:text-[#8c6e3b]">{g.h1}</Link>
              </h2>
              <p className="text-sm text-[#5d5c57] leading-relaxed line-clamp-4 mb-8">{g.quick_answer}</p>
              <Link href={`/guides/${g.slug}/`} className="mt-auto link-underline self-start">Read the guide</Link>
            </article>
          ))}
        </div>
      </section>
    </>
  );
}
