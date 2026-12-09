import Link from "next/link";
import { notFound } from "next/navigation";
import { JsonLd } from "@/components/JsonLd";
import { buildMetadata, breadcrumbJsonLd, faqJsonLd } from "@/lib/seo";
import {
  computeLivePriceTableHtml,
  getCategories,
  getGuideBySlug,
  getProducts,
  getSettings,
} from "@/lib/store";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [settings, guide] = await Promise.all([getSettings(), getGuideBySlug(slug)]);
  if (!guide) return {};
  return buildMetadata({
    settings,
    title: guide.title,
    description: guide.meta_description,
    path: `/guides/${guide.slug}/`,
    type: "article",
  });
}

export default async function GuideDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [settings, cats, products, guide] = await Promise.all([
    getSettings(),
    getCategories(),
    getProducts(),
    getGuideBySlug(slug),
  ]);

  if (!guide) notFound();

  const domain = settings.domain.replace(/\/$/, "");
  const gPath = `/guides/${guide.slug}/`;
  const liveTableHtml = computeLivePriceTableHtml(products, cats.pearl_categories);

  const blogLd = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: guide.h1,
    description: guide.meta_description,
    datePublished: guide.published_at,
    dateModified: guide.updated_at,
    author: { "@type": "Organization", name: "Pearl Reserves", url: `${domain}/about/` },
    inLanguage: "en-US",
    publisher: {
      "@type": "Organization",
      name: "Pearl Reserves",
      logo: { "@type": "ImageObject", url: `${domain}/icon-512.png` },
    },
    mainEntityOfPage: `${domain}${gPath}`,
    image: `${domain}/og-cover.jpg`,
  };

  return (
    <>
      <JsonLd
        data={[
          blogLd,
          breadcrumbJsonLd(domain, [
            { name: "Home", path: "/" },
            { name: "Buying Guides", path: "/guides/" },
            { name: guide.h1, path: gPath },
          ]),
          faqJsonLd(guide.faqs),
        ]}
      />

      <div className="container-lux py-10 lg:py-14">
        <nav className="text-xs text-[#6d6a63] mb-8" aria-label="Breadcrumb">
          <Link href="/" className="hover:text-[#0e1014]">Home</Link>
          <span className="mx-2">/</span>
          <Link href="/guides/" className="hover:text-[#0e1014]">Buying Guides</Link>
          <span className="mx-2">/</span>
          <span className="text-[#0e1014] font-medium">{guide.h1}</span>
        </nav>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          {/* Sticky TOC */}
          <aside className="lg:col-span-3 lg:sticky lg:top-40 border-t border-[#0e1014] pt-6 space-y-4">
            <p className="text-[11px] tracking-[0.18em] uppercase text-[#8c6e3b] font-semibold">
              Table of Contents
            </p>
            <ul className="space-y-2.5 text-sm text-[#2c2f36]">
              {guide.sections.map((sec) => (
                <li key={sec.id}>
                  <a href={`#${sec.id}`} className="hover:text-[#8c6e3b] transition-colors">
                    {sec.heading}
                  </a>
                </li>
              ))}
              <li>
                <a href="#faq" className="hover:text-[#8c6e3b] transition-colors">
                  Frequently Asked Questions
                </a>
              </li>
              <li>
                <a href="#sources" className="hover:text-[#8c6e3b] transition-colors">
                  Sources &amp; References
                </a>
              </li>
            </ul>
            <div className="pt-4 border-t border-[#e4ddd0]">
              <Link
                href="/collections/akoya-pearls/"
                className="block text-center bg-[#0e1014] text-white text-[11px] tracking-[0.16em] uppercase py-3 hover:bg-[#8c6e3b] transition-colors"
              >
                Browse Collections
              </Link>
            </div>
          </aside>

          {/* Article Body */}
          <article className="lg:col-span-9 lg:pl-8 guide-prose max-w-[860px]">
            <p className="text-[11px] tracking-[0.2em] uppercase text-[#8c6e3b] font-semibold mb-2">
              The Pearl Journal &middot; Updated <time dateTime={guide.updated_at}>{guide.updated_at}</time>
            </p>
            <h1 className="font-serif text-3xl sm:text-5xl font-normal text-[#0e1014] leading-tight mb-6">
              {guide.h1}
            </h1>

            <div id="quick-answer" className="bg-[#f5efe4] border-l-4 border-[#b5945b] p-5 mb-8">
              <p className="text-xs tracking-[0.16em] uppercase text-[#8c6e3b] font-semibold mb-1.5">
                Quick Answer
              </p>
              <p className="text-sm sm:text-base text-[#16181c] leading-relaxed m-0">
                {guide.quick_answer}
              </p>
            </div>

            {guide.sections.map((sec) => (
              <section key={sec.id} id={sec.id}>
                <h2>{sec.heading}</h2>
                <div
                  dangerouslySetInnerHTML={{
                    __html: sec.html.replace("{{LIVE_PRICE_TABLE}}", liveTableHtml),
                  }}
                />
              </section>
            ))}

            <section id="faq">
              <h2>Frequently Asked Questions</h2>
              <div className="space-y-4 mt-4">
                {guide.faqs.map((f) => (
                  <div key={f.q} className="bg-[#fbf9f5] border border-[#e4ddd0] p-5">
                    <h3 className="font-serif text-xl font-medium text-[#0e1014] mb-1.5">{f.q}</h3>
                    <p className="text-sm text-[#45484f] m-0">{f.a}</p>
                  </div>
                ))}
              </div>
            </section>

            <section id="sources">
              <h2>Sources &amp; References</h2>
              <ul>
                {guide.sources.map((s) => (
                  <li key={s.label}>
                    <a href={s.url} rel="noopener noreferrer">
                      {s.label}
                    </a>
                  </li>
                ))}
              </ul>
            </section>

            <div className="bg-[#f3eee5] border border-[#e4ddd0] text-[#0e1014] p-7 mt-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div>
                <p className="text-[10px] tracking-[0.2em] uppercase text-[#8c6e3b] font-semibold">
                  Shop the Collections
                </p>
                <p className="font-serif text-2xl text-[#0e1014] mt-1 m-0">
                  Compare Real Cultured Pearls Across 9 Origins
                </p>
              </div>
              <Link
                href="/collections/akoya-pearls/"
                className="bg-[#0e1014] text-white text-xs tracking-[0.16em] uppercase px-6 py-3.5 no-underline hover:bg-[#8c6e3b] shrink-0"
              >
                Shop Collections
              </Link>
            </div>
          </article>
        </div>
      </div>
    </>
  );
}
