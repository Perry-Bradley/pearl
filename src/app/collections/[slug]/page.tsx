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
  const cat = cats.pearl_categories.find((c) => c.slug === slug);
  if (!cat) return {};
  const firstImg = products.find((p) => p.pearl_category === cat.key && p.images.length > 0)?.images[0]?.src;
  return buildMetadata({
    settings,
    title: cat.title,
    description: cat.meta_description,
    path: `/collections/${cat.slug}/`,
    image: firstImg || "/og-cover.jpg",
  });
}

export default async function PearlCollectionPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [settings, cats, guides, products, ratings] = await Promise.all([
    getSettings(),
    getCategories(),
    getGuides(),
    getProducts(),
    getRatingSummaryMap(),
  ]);

  const cat = cats.pearl_categories.find((c) => c.slug === slug);
  if (!cat) notFound();

  const catProducts = products.filter((p) => p.pearl_category === cat.key);
  const relGuides = guides.filter((g) => cat.related_guides.includes(g.slug));
  const domain = settings.domain.replace(/\/$/, "");
  const catPath = `/collections/${cat.slug}/`;
  const styles = buildStyleCombos(cats, products).filter((c) => c.pearl.key === cat.key);

  const collectionLd = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: cat.h1,
    description: cat.meta_description,
    url: `${domain}${catPath}`,
    mainEntity: {
      "@type": "ItemList",
      numberOfItems: catProducts.length,
      itemListElement: catProducts.slice(0, 20).map((p, i) => ({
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
            { name: cat.name, path: catPath },
          ]),
          faqJsonLd(cat.faqs),
        ]}
      />

      <CollectionHero
        crumbs={[{ name: "Home", href: "/" }, { name: cat.name }]}
        eyebrow="Pearl Collection"
        title={cat.h1}
        intro={cat.intro}
        note={cat.buying_notes}
        count={catProducts.length}
        image={pickEditorialImage(catProducts)}
      />

      {styles.length > 0 && (
        <section className="container-lux pt-2 pb-10 lg:pb-12">
          <p className="eyebrow mb-5">Shop {cat.name.toLowerCase()} by style</p>
          <div className="flex flex-wrap gap-2">
            {styles.map((c) => (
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
        <CatalogBrowser products={catProducts} ratings={ratings} />
      </section>

      <GuideLinks title={`Understanding ${cat.name}`} guides={relGuides} />

      <section className="container-lux pb-20">
        <p className="eyebrow mb-5">Explore other pearl types</p>
        <div className="flex flex-wrap gap-2">
          {cats.pearl_categories
            .filter((other) => other.slug !== cat.slug)
            .map((other) => (
              <Link
                key={other.slug}
                href={`/collections/${other.slug}/`}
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
