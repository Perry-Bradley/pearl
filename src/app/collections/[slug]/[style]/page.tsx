import Link from "next/link";
import { notFound } from "next/navigation";
import { CatalogBrowser } from "@/components/CatalogBrowser";
import { CollectionHero, FaqAccordion, GuideLinks, pickEditorialImage } from "@/components/CollectionParts";
import { JsonLd } from "@/components/JsonLd";
import { buildStyleCombos, comboFaqs, comboIntro, joinList } from "@/lib/catalog";
import { formatUsd } from "@/lib/format";
import { buildMetadata, breadcrumbJsonLd, faqJsonLd } from "@/lib/seo";
import { getRatingSummaryMap } from "@/lib/reviews";
import { getCategories, getGuides, getProducts, getSettings, trimLen } from "@/lib/store";

export const dynamic = "force-dynamic";

const CHIP =
  "text-[11px] tracking-[0.16em] uppercase px-4 py-2.5 border border-[#dcd4c5] hover:border-[#0e1014] hover:bg-[#0e1014] hover:text-white transition-colors";

async function loadCombo(slug: string, style: string) {
  const [cats, products] = await Promise.all([getCategories(), getProducts()]);
  const combos = buildStyleCombos(cats, products);
  const combo = combos.find((c) => c.pearl.slug === slug && c.jewelry.slug === style);
  return { combo, combos };
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string; style: string }> }) {
  const { slug, style } = await params;
  const [settings, { combo }] = await Promise.all([getSettings(), loadCombo(slug, style)]);
  if (!combo) return {};
  const f = combo.facts;
  const desc = [
    `Shop ${f.count} ${combo.name.toLowerCase()}`,
    f.sizeRange ? ` with ${f.sizeRange} pearls` : "",
    f.metals.length ? ` in ${joinList(f.metals.slice(0, 2).map((m) => m.toLowerCase()))}` : "",
    f.minPrice ? `, from ${formatUsd(f.minPrice, { cents: false })}` : "",
    ". Graded for size, luster and quality. Secure invoice by email.",
  ].join("");
  return buildMetadata({
    settings,
    title: `${combo.name} for Sale | Pearl Reserves`,
    description: trimLen(desc, 160),
    path: combo.path,
    image: combo.products.find((p) => p.images.length)?.images[0]?.src || "/og-cover.jpg",
  });
}

export default async function StyleComboPage({ params }: { params: Promise<{ slug: string; style: string }> }) {
  const { slug, style } = await params;
  const [settings, guides, ratings, { combo, combos }] = await Promise.all([
    getSettings(),
    getGuides(),
    getRatingSummaryMap(),
    loadCombo(slug, style),
  ]);
  if (!combo) notFound();

  const domain = settings.domain.replace(/\/$/, "");
  const pearlPath = `/collections/${combo.pearl.slug}/`;
  const faqs = comboFaqs(combo);
  const relGuides = guides.filter((g) => combo.pearl.related_guides.includes(g.slug));
  const samePearl = combos.filter((c) => c.pearl.key === combo.pearl.key && c.jewelry.key !== combo.jewelry.key);
  const sameStyle = combos.filter((c) => c.jewelry.key === combo.jewelry.key && c.pearl.key !== combo.pearl.key);

  const collectionLd = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: combo.name,
    description: comboIntro(combo),
    url: `${domain}${combo.path}`,
    isPartOf: { "@type": "CollectionPage", url: `${domain}${pearlPath}` },
    mainEntity: {
      "@type": "ItemList",
      numberOfItems: combo.products.length,
      itemListElement: combo.products.slice(0, 20).map((p, i) => ({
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
            { name: combo.pearl.name, path: pearlPath },
            { name: combo.jewelry.short_name, path: combo.path },
          ]),
          faqJsonLd(faqs),
        ]}
      />

      <CollectionHero
        crumbs={[
          { name: "Home", href: "/" },
          { name: combo.pearl.name, href: pearlPath },
          { name: combo.jewelry.short_name },
        ]}
        eyebrow={`${combo.pearl.short_name} · ${combo.jewelry.short_name}`}
        title={combo.name}
        intro={comboIntro(combo)}
        count={combo.products.length}
        image={pickEditorialImage(combo.products)}
      />

      <section className="container-lux py-12 lg:py-16">
        <CatalogBrowser products={combo.products} ratings={ratings} />
      </section>

      <GuideLinks title={`Understanding ${combo.pearl.name}`} guides={relGuides} />

      <section className="container-lux pb-12 grid gap-10 md:grid-cols-2">
        {samePearl.length > 0 && (
          <div>
            <p className="eyebrow mb-5">More {combo.pearl.name.toLowerCase()}</p>
            <div className="flex flex-wrap gap-2">
              <Link href={pearlPath} className={CHIP}>
                All {combo.pearl.short_name}
              </Link>
              {samePearl.map((c) => (
                <Link key={c.path} href={c.path} className={CHIP}>
                  {c.jewelry.short_name}
                </Link>
              ))}
            </div>
          </div>
        )}
        {sameStyle.length > 0 && (
          <div>
            <p className="eyebrow mb-5">{combo.jewelry.short_name} in other pearls</p>
            <div className="flex flex-wrap gap-2">
              <Link href={`/jewelry/${combo.jewelry.slug}/`} className={CHIP}>
                All {combo.jewelry.short_name}
              </Link>
              {sameStyle.map((c) => (
                <Link key={c.path} href={c.path} className={CHIP}>
                  {c.pearl.short_name}
                </Link>
              ))}
            </div>
          </div>
        )}
      </section>

      <FaqAccordion title={`${combo.name}: questions answered`} faqs={faqs} />
    </>
  );
}
