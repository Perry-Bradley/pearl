import Link from "next/link";
import { notFound } from "next/navigation";
import { CatalogBrowser } from "@/components/CatalogBrowser";
import { CollectionHero, FaqAccordion, GuideLinks, pickEditorialImage } from "@/components/CollectionParts";
import { JsonLd } from "@/components/JsonLd";
import { buildStyleCombos } from "@/lib/catalog";
import { buildMetadata, breadcrumbJsonLd, faqJsonLd } from "@/lib/seo";
import { getRatingSummaryMap } from "@/lib/reviews";
import { getCategories, getGuides, getProducts, getSettings } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [settings, cats, products] = await Promise.all([getSettings(), getCategories(), getProducts()]);
  const cat = cats.jewelry_categories.find((c) => c.slug === slug);
  if (!cat) return {};
  const firstImg = products.find((p) => p.jewelry_category === cat.key && p.images.length > 0)?.images[0]?.src;
  return buildMetadata({
    settings,
    title: cat.title,
    description: cat.meta_description,
    path: `/jewelry/${cat.slug}/`,
    image: firstImg || "/og-cover.jpg",
  });
}

export default async function JewelryCollectionPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [settings, cats, guides, products, ratings] = await Promise.all([
    getSettings(),
    getCategories(),
    getGuides(),
    getProducts(),
    getRatingSummaryMap(),
  ]);

  const cat = cats.jewelry_categories.find((c) => c.slug === slug);
  if (!cat) notFound();

  const jProducts = products.filter((p) => p.jewelry_category === cat.key);
  const relGuides = guides.filter((g) => cat.related_guides.includes(g.slug));
  const domain = settings.domain.replace(/\/$/, "");
  const jPath = `/jewelry/${cat.slug}/`;
  const byPearl = buildStyleCombos(cats, products).filter((c) => c.jewelry.key === cat.key);

  const collectionLd = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: cat.h1,
    description: cat.meta_description,
    url: `${domain}${jPath}`,
    mainEntity: {
      "@type": "ItemList",
      numberOfItems: jProducts.length,
      itemListElement: jProducts.slice(0, 20).map((p, i) => ({
        "@type": "ListItem",
        position: i + 1,
        url: `${domain}/products/${p.url_slug}/`,
        name: p.title,
      })),
    },
  };

  return (
    <>
      <JsonLd
        data={[
          collectionLd,
          breadcrumbJsonLd(domain, [
            { name: "Home", path: "/" },
            { name: cat.name, path: jPath },
          ]),
          faqJsonLd(cat.faqs),
        ]}
      />

      <CollectionHero
        crumbs={[{ name: "Home", href: "/" }, { name: cat.name }]}
        eyebrow="Pearl Jewelry"
        title={cat.h1}
        intro={cat.intro}
        count={jProducts.length}
        image={pickEditorialImage(jProducts)}
      />

      {byPearl.length > 0 && (
        <section className="container-lux pt-2 pb-10 lg:pb-12">
          <p className="eyebrow mb-5">Shop {cat.short_name.toLowerCase()} by pearl</p>
          <div className="flex flex-wrap gap-2">
            {byPearl.map((c) => (
              <Link
                key={c.path}
                href={c.path}
                className="text-[11px] tracking-[0.16em] uppercase px-4 py-2.5 border border-[#dcd4c5] hover:border-[#0e1014] hover:bg-[#0e1014] hover:text-white transition-colors"
              >
                {c.name}
              </Link>
            ))}
          </div>
        </section>
      )}

      <section className="container-lux py-12 lg:py-16">
        <CatalogBrowser products={jProducts} ratings={ratings} />
      </section>

      <GuideLinks title={`Helpful guides for ${cat.short_name.toLowerCase()}`} guides={relGuides} />

      <section className="container-lux pb-20">
        <p className="eyebrow mb-5">Shop other jewelry</p>
        <div className="flex flex-wrap gap-2">
          {cats.jewelry_categories
            .filter((other) => other.slug !== cat.slug)
            .map((other) => (
              <Link
                key={other.slug}
                href={`/jewelry/${other.slug}/`}
                className="text-[11px] tracking-[0.16em] uppercase px-4 py-2.5 border border-[#dcd4c5] hover:border-[#0e1014] hover:bg-[#0e1014] hover:text-white transition-colors"
              >
                {other.name}
              </Link>
            ))}
        </div>
      </section>

      <FaqAccordion title={`${cat.name}: questions answered`} faqs={cat.faqs} />
    </>
  );
}
