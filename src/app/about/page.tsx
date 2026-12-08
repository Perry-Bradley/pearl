import Link from "next/link";
import { JsonLd } from "@/components/JsonLd";
import { buildMetadata, breadcrumbJsonLd, orgAndWebsiteJsonLd } from "@/lib/seo";
import { getCategories, getProducts, getSettings } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  const settings = await getSettings();
  return buildMetadata({
    settings,
    title: "Our Story | Pearl Reserves Cultured Pearl Standards",
    description:
      "Pearl Reserves is a curated house of fine cultured pearls from nine origins, with transparent millimetre sizing, grading and metal details on every piece.",
    path: "/about/",
    image: "/brand/origin-pearl-farm.webp",
  });
}

const STANDARDS = [
  {
    title: "Named by species and origin",
    body: "Every piece states its pearl type, whether Akoya, Tahitian, South Sea, Freshwater or Edison, and where that pearl family is cultivated.",
  },
  {
    title: "Measured and graded",
    body: "We list millimetre size, shape, color and overtone, quality grade and luster, so you can compare pearls like for like.",
  },
  {
    title: "Settings disclosed",
    body: "Clasp and setting metals are named precisely, such as 14K or 18K gold or sterling silver, together with a reference SKU.",
  },
  {
    title: "Education first",
    body: "Our source-cited buying guides cover pricing, grading, authentication, CITES rules and care, so you can buy with knowledge.",
  },
];

export default async function AboutPage() {
  const [settings, cats, products] = await Promise.all([getSettings(), getCategories(), getProducts()]);
  const domain = settings.domain.replace(/\/$/, "");

  return (
    <>
      <JsonLd
        data={[
          ...orgAndWebsiteJsonLd(settings),
          { "@context": "https://schema.org", "@type": "AboutPage", name: "About Pearl Reserves", url: `${domain}/about/` },
          breadcrumbJsonLd(domain, [
            { name: "Home", path: "/" },
            { name: "Our Story", path: "/about/" },
          ]),
        ]}
      />

      <section className="relative bg-[#f3eee5] text-[#0e1014] overflow-hidden">
        <img src="/brand/origin-pearl-farm.webp" alt="Diver tending pearl oysters on an ocean pearl farm" fetchPriority="high" className="absolute inset-0 w-full h-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-r from-[#fbf9f5] via-[#fbf9f5]/85 to-[#fbf9f5]/10" />
        <div className="relative container-lux py-28 lg:py-40">
          <p className="rise eyebrow mb-5">Our Story</p>
          <h1 className="rise rise-1 font-serif font-light text-5xl sm:text-6xl lg:text-7xl leading-[1.03] max-w-3xl">
            A house devoted to the cultured pearl
          </h1>
          <p className="rise rise-2 mt-7 text-base sm:text-lg text-[#45484f] max-w-xl leading-relaxed">
            Pearl Reserves brings together {products.length} pieces from {cats.pearl_categories.length} pearl origins, from
            Japanese Akoya to Golden South Sea, each described with the clarity a significant purchase deserves.
          </p>
        </div>
      </section>

      <section className="container-lux py-20 lg:py-28 grid grid-cols-1 lg:grid-cols-12 gap-12">
        <div className="lg:col-span-5">
          <p className="eyebrow mb-3">Our Philosophy</p>
          <h2 className="display-title text-4xl sm:text-5xl">Beauty you can verify</h2>
        </div>
        <div className="lg:col-span-7 space-y-5 text-[15px] text-[#45484f] leading-[1.85]">
          <p>
            Pearls are among the most personal of jewels. They are worn at weddings, passed between generations and chosen
            to mark the moments that matter. Yet buying pearls online often means guessing at size, quality and origin.
          </p>
          <p>
            We built Pearl Reserves to change that. Each piece in our collection is presented with full gemological
            specifications, and every pearl variety has its own guide and FAQ. Our pearl specialists are available
            personally for any question, commission or order.
          </p>
        </div>
      </section>

      <section className="bg-[#f3eee5] border-y border-[#e4ddd0] py-20 lg:py-28">
        <div className="container-lux">
          <p className="eyebrow mb-3 text-center">The Pearl Reserves Standard</p>
          <h2 className="display-title text-4xl sm:text-5xl text-center mb-14">Four promises on every piece</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-px bg-[#ddd4c3] border border-[#ddd4c3]">
            {STANDARDS.map((s, i) => (
              <div key={s.title} className="bg-[#f3eee5] p-8">
                <span className="font-serif text-4xl text-[#d8bf8f]">0{i + 1}</span>
                <h3 className="font-serif text-2xl text-[#0e1014] mt-4 mb-3">{s.title}</h3>
                <p className="text-sm text-[#5d5c57] leading-relaxed">{s.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="container-lux py-20 lg:py-28 text-center">
        <h2 className="display-title text-4xl sm:text-5xl mb-6">Explore the collections</h2>
        <div className="flex flex-wrap justify-center gap-2 max-w-4xl mx-auto mb-10">
          {cats.pearl_categories.map((c) => (
            <Link key={c.slug} href={`/collections/${c.slug}/`} className="text-[11px] tracking-[0.16em] uppercase px-4 py-2.5 border border-[#dcd4c5] hover:border-[#0e1014] hover:bg-[#0e1014] hover:text-white transition-colors">
              {c.name}
            </Link>
          ))}
        </div>
        <Link href="/contact/" className="btn btn-dark">Speak With a Specialist</Link>
      </section>
    </>
  );
}
