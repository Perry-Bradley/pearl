import { returnPolicyJsonLd, shippingDetailsJsonLd } from "@/lib/policies";
import Link from "next/link";
import { notFound } from "next/navigation";
import { JsonLd } from "@/components/JsonLd";
import { ProductCard } from "@/components/ProductCard";
import { ProductDetailClient } from "@/components/ProductDetailClient";
import { ReviewsSection } from "@/components/ReviewsSection";
import { getApprovedReviewsForProduct, getRatingSummaryMap } from "@/lib/reviews";
import { buildMetadata, breadcrumbJsonLd } from "@/lib/seo";
import { getCategories, getGuides, getProductBySlug, getProducts, getSettings, trimLen } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [settings, product] = await Promise.all([getSettings(), getProductBySlug(slug)]);
  if (!product) return {};
  return buildMetadata({
    settings,
    title: product.seo_title,
    description: product.seo_description,
    path: `/products/${product.url_slug}/`,
    image: product.images[0]?.src || "/og-cover.jpg",
  });
}

export default async function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [settings, cats, guides, allProducts, product] = await Promise.all([
    getSettings(),
    getCategories(),
    getGuides(),
    getProducts(),
    getProductBySlug(slug),
  ]);

  if (!product) notFound();
  const [{ reviews, summary }, ratings] = await Promise.all([
    getApprovedReviewsForProduct(product.product_id),
    getRatingSummaryMap(),
  ]);

  const pcat = cats.pearl_categories.find((c) => c.key === product.pearl_category) || cats.pearl_categories[0];
  const jcat = cats.jewelry_categories.find((c) => c.key === product.jewelry_category) || cats.jewelry_categories[0];
  const relProducts = allProducts
    .filter((p) => p.pearl_category === product.pearl_category && p.product_id !== product.product_id)
    .slice(0, 4);
  const relGuides = guides.filter((g) => pcat.related_guides.includes(g.slug));

  const domain = settings.domain.replace(/\/$/, "");
  const pPath = `/products/${product.url_slug}/`;

  const additionalProperty = [
    ["Pearl type", pcat.name],
    ["Pearl size", product.pearl_size],
    ["Pearl shape", product.pearl_shape],
    ["Quality grade", product.pearl_quality],
    ["Luster", product.pearl_luster],
    ["Origin", product.origin],
    ["Length", product.length],
  ]
    .filter(([, v]) => Boolean(v))
    .map(([name, value]) => ({ "@type": "PropertyValue", name, value }));

  const priceValidUntil = new Date(Date.now() + 1000 * 60 * 60 * 24 * 90).toISOString().slice(0, 10);

  const productLd: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "Product",
    "@id": `${domain}${pPath}#product`,
    name: product.title,
    description: trimLen((product.description || product.title).replace(/\s+/g, " "), 500),
    sku: product.sku || product.product_id,
    mpn: product.product_id,
    category: `Apparel & Accessories > Jewelry > ${jcat.name}`,
    brand: { "@type": "Brand", name: "Pearl Reserves" },
    image: product.images.length > 0 ? product.images.slice(0, 6).map((i) => `${domain}${i.src}`) : [`${domain}/og-cover.jpg`],
    url: `${domain}${pPath}`,
    ...(product.pearl_color ? { color: product.pearl_color } : {}),
    ...(product.metal_type ? { material: `Cultured pearl, ${product.metal_type}` } : { material: "Cultured pearl" }),
    ...(additionalProperty.length ? { additionalProperty } : {}),
    offers: {
      "@type": "Offer",
      url: `${domain}${pPath}`,
      priceCurrency: "USD",
      price: product.price_usd.toFixed(2),
      priceValidUntil,
      itemCondition: "https://schema.org/NewCondition",
      availability: product.in_stock ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
      seller: { "@type": "Organization", name: "Pearl Reserves", "@id": `${domain}/#organization` },
      shippingDetails: shippingDetailsJsonLd(),
      hasMerchantReturnPolicy: returnPolicyJsonLd(),
    },
  };
  // Only genuine, approved reviews are exposed to search engines.
  if (summary.count > 0) {
    productLd.aggregateRating = {
      "@type": "AggregateRating",
      ratingValue: summary.avg.toFixed(1),
      reviewCount: summary.count,
      bestRating: "5",
      worstRating: "1",
    };
    productLd.review = reviews.slice(0, 5).map((r) => ({
      "@type": "Review",
      name: r.title,
      reviewBody: r.body,
      datePublished: r.created_at.slice(0, 10),
      author: { "@type": "Person", name: r.author_name },
      reviewRating: { "@type": "Rating", ratingValue: String(r.rating), bestRating: "5", worstRating: "1" },
    }));
  }

  const specRows: [string, string][] = [
    ["Pearl Variety", pcat.name],
    ["Jewelry Category", jcat.name],
    ["Pearl Size", product.pearl_size || "See description"],
    ["Color / Overtone", product.pearl_color || "Natural finish"],
    ["Shape", product.pearl_shape || "See imagery"],
    ["Quality Grade", product.pearl_quality || "Fine graded"],
    ["Luster", product.pearl_luster || "High luster"],
    ["Metal / Setting", product.metal_type || "See description"],
    ["Origin", product.origin || "Cultured origin"],
    ["Length / Dimensions", product.length || product.dimensions || "Standard fit"],
    ["SKU / Reference ID", product.sku || product.product_id],
  ];

  const descParas = (product.description || "")
    .split("\n")
    .map((s) => s.trim())
    .filter(Boolean);
  // Lines starting with "-" or "•" are grouped into one bullet list; the rest stay paragraphs.
  const descBlocks: (string | string[])[] = [];
  for (const line of descParas) {
    const bullet = line.match(/^[-•–]\s*(.+)$/);
    if (bullet) {
      const last = descBlocks[descBlocks.length - 1];
      if (Array.isArray(last)) last.push(bullet[1]);
      else descBlocks.push([bullet[1]]);
    } else {
      descBlocks.push(line);
    }
  }

  return (
    <>
      <JsonLd
        data={[
          productLd,
          breadcrumbJsonLd(domain, [
            { name: "Home", path: "/" },
            { name: pcat.name, path: `/collections/${pcat.slug}/` },
            { name: product.title, path: pPath },
          ]),
        ]}
      />

      <div className="container-lux py-6 lg:py-8">
        <nav className="text-[11px] tracking-[0.08em] text-[#7c7a74] mb-6 lg:mb-8" aria-label="Breadcrumb">
          <ol className="flex flex-wrap items-center gap-x-2">
            <li><Link href="/" className="hover:text-[#0e1014]">Home</Link></li>
            <li aria-hidden="true">/</li>
            <li><Link href={`/collections/${pcat.slug}/`} className="hover:text-[#0e1014]">{pcat.name}</Link></li>
            <li aria-hidden="true">/</li>
            <li className="text-[#0e1014] line-clamp-1" aria-current="page">{product.title}</li>
          </ol>
        </nav>

        <ProductDetailClient
          product={product}
          pearlCatName={pcat.name}
          pearlCatSlug={pcat.slug}
          jewelryCatName={jcat.name}
          jewelryCatSlug={jcat.slug}
          pricesConfirmed={settings.prices_confirmed}
          rating={summary.count > 0 ? { avg: summary.avg, count: summary.count } : undefined}
        />

        {/* Description & Gemological Specifications */}
        <section className="mt-20 lg:mt-28 pt-14 border-t border-[#e4ddd0] grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-20">
          <div className="lg:col-span-6 space-y-5">
            <p className="eyebrow">The Piece</p>
            <h2 className="display-title text-3xl sm:text-4xl">About this {jcat.short_name.replace(/s$/, "").toLowerCase()}</h2>
            {descBlocks.map((block, i) =>
              Array.isArray(block) ? (
                <ul key={i} className="pr-points">
                  {block.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              ) : (
                <p key={i} className={i === 0 ? "font-serif text-[22px] leading-[1.5] text-[#0e1014]" : "text-[15px] text-[#32353d] leading-[1.85]"}>
                  {block}
                </p>
              ),
            )}
            <p className="text-sm text-[#45484f] bg-[#f3eee5] p-5 leading-relaxed">
              <strong className="text-[#0e1014]">At a glance:</strong> {product.title} is part of our{" "}
              <Link href={`/collections/${pcat.slug}/`} className="underline text-[#8c6e3b]">
                {pcat.name}
              </Link>{" "}
              collection
              {product.pearl_size ? `, measuring ${product.pearl_size}` : ""}
              {product.pearl_color ? ` in ${product.pearl_color}` : ""}
              {product.metal_type ? ` with ${product.metal_type} hardware` : ""}. Reference SKU: {product.sku || product.product_id}.
            </p>
          </div>

          <div className="lg:col-span-6">
            <p className="eyebrow mb-5">Specifications</p>
            <table className="w-full text-sm border-t border-[#0e1014]">
              <caption className="sr-only">{product.title} specifications</caption>
              <tbody>
                {specRows.map(([label, val]) => (
                  <tr key={label} className="border-b border-[#e4ddd0]">
                    <th scope="row" className="py-3.5 pr-4 text-left font-normal text-[#7c7a74] w-48 align-top">
                      {label}
                    </th>
                    <td className="py-3.5 text-[#0e1014]">{val}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <ReviewsSection
          productId={product.product_id}
          productTitle={product.title}
          reviews={reviews}
          summary={summary}
        />

        {/* Buying Guides */}
        {relGuides.length > 0 && (
          <section className="mt-20 pt-14 border-t border-[#e4ddd0]">
            <p className="eyebrow mb-2">The Pearl Journal</p>
            <h2 className="display-title text-3xl mb-8">Know your {pcat.short_name || pcat.name}</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-px bg-[#e4ddd0] border border-[#e4ddd0]">
              {relGuides.map((g) => (
                <Link key={g.slug} href={`/guides/${g.slug}/`} className="group bg-[#fbf9f5] p-7 hover:bg-white transition-colors">
                  <span className="eyebrow">Guide</span>
                  <p className="font-serif text-xl text-[#0e1014] mt-2 group-hover:text-[#8c6e3b] transition-colors">{g.h1}</p>
                  <span className="mt-4 inline-block text-[11px] tracking-[0.18em] uppercase text-[#0e1014]">Read &rarr;</span>
                </Link>
              ))}
            </div>
          </section>
        )}

        {/* Related Products */}
        {relProducts.length > 0 && (
          <section className="mt-20 pt-14 border-t border-[#e4ddd0]">
            <div className="flex items-end justify-between gap-4 mb-10">
              <div>
                <p className="eyebrow mb-2">You May Also Admire</p>
                <h2 className="display-title text-3xl sm:text-4xl">More {pcat.name}</h2>
              </div>
              <Link href={`/collections/${pcat.slug}/`} className="link-underline shrink-0">View Collection</Link>
            </div>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-x-5 gap-y-10">
              {relProducts.map((rp) => (
                <ProductCard key={rp.product_id} product={rp} rating={ratings[rp.product_id]} />
              ))}
            </div>
          </section>
        )}
      </div>
    </>
  );
}
