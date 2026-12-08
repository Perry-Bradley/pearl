import { BrandMarquee } from "@/components/BrandMarquee";
import { TrustBand } from "@/components/TrustBand";
import Link from "next/link";
import { Gem, Globe2, Sparkles, UserRound } from "lucide-react";
import { pickEditorialImage } from "@/components/CollectionParts";
import { JsonLd } from "@/components/JsonLd";
import { ProductCard } from "@/components/ProductCard";
import { Stars } from "@/components/Stars";
import { getLatestApprovedReviews, getRatingSummaryMap } from "@/lib/reviews";
import { formatUsd, imgSrcSet } from "@/lib/format";
import { enabledPaymentMethods, joinMethodLabels } from "@/lib/payments";
import { buildMetadata, faqJsonLd, orgAndWebsiteJsonLd } from "@/lib/seo";
import { getCategories, getGuides, getProducts, getSettings } from "@/lib/store";
import type { Product } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  const settings = await getSettings();
  return buildMetadata({
    settings,
    title: "Pearl Reserves | Fine Cultured Pearls & Pearl Jewelry Online",
    description:
      "Shop fine cultured pearl jewelry: Akoya, Tahitian, White & Golden South Sea, Edison, Freshwater, Baroque and loose pearls, each graded with full specifications.",
    path: "/",
    image: "/og-cover.jpg",
    imageAlt: "Pearl Reserves fine cultured pearl jewelry",
  });
}

const SALTWATER_KEYS = ["akoya_pearls", "tahitian_pearls", "white_south_sea_pearls", "golden_south_sea_pearls"];

const SERVICES = [
  { icon: Gem, title: "Graded & Documented", body: "Size, grade, luster and metal disclosed on every piece." },
  { icon: UserRound, title: "Pearl Specialists", body: "Personal guidance from selection to delivery." },
  { icon: Sparkles, title: "Bespoke Matching", body: "Custom strand lengths and loose-pearl matching." },
  { icon: Globe2, title: "Free Insured Shipping", body: "Free worldwide shipping and 30-day returns." },
];

const COMPARISON = [
  { key: "akoya_pearls", name: "Akoya", origin: "Japan & China", size: "2 – 10 mm", colour: "White, cream, silver-blue with rose overtones", trait: "Mirror-like luster; the classic strand" },
  { key: "freshwater_pearls", name: "Freshwater", origin: "China", size: "2 – 15 mm", colour: "White, pink, peach, lavender", trait: "Exceptional value; solid nacre" },
  { key: "tahitian_pearls", name: "Tahitian", origin: "French Polynesia", size: "8 – 18 mm", colour: "Natural charcoal, peacock, aubergine, green", trait: "Exotic natural dark colors" },
  { key: "white_south_sea_pearls", name: "White South Sea", origin: "Australia, Indonesia", size: "9 – 20 mm", colour: "White, silver, with rose or blue overtones", trait: "The largest, rarest cultured pearl" },
  { key: "golden_south_sea_pearls", name: "Golden South Sea", origin: "Philippines, Indonesia", size: "9 – 18 mm", colour: "Champagne to deep 24K gold", trait: "Satin glow; naturally golden nacre" },
];

export default async function HomePage() {
  const [settings, cats, guides, products, ratings, latestReviews] = await Promise.all([
    getSettings(),
    getCategories(),
    getGuides(),
    getProducts(),
    getRatingSummaryMap(),
    getLatestApprovedReviews(3),
  ]);
  const siteRating = Object.values(ratings).reduce(
    (acc, r) => ({ sum: acc.sum + r.avg * r.count, count: acc.count + r.count }),
    { sum: 0, count: 0 },
  );
  const productById = new Map(products.map((p) => [p.product_id, p]));

  const byPearlCat = new Map<string, Product[]>();
  const byJewelryCat = new Map<string, Product[]>();
  for (const p of products) {
    if (!byPearlCat.has(p.pearl_category)) byPearlCat.set(p.pearl_category, []);
    byPearlCat.get(p.pearl_category)!.push(p);
    if (!byJewelryCat.has(p.jewelry_category)) byJewelryCat.set(p.jewelry_category, []);
    byJewelryCat.get(p.jewelry_category)!.push(p);
  }
  const minPrice = (key: string) => {
    const list = (byPearlCat.get(key) || []).filter((p) => p.in_stock && p.price_usd > 0);
    return list.length ? Math.min(...list.map((p) => p.price_usd)) : null;
  };

  const saltwater = cats.pearl_categories.filter((c) => SALTWATER_KEYS.includes(c.key));
  const collector = cats.pearl_categories.filter((c) => !SALTWATER_KEYS.includes(c.key));

  // Representative image per pearl type: prefer a necklace, then earrings, then anything
  const tileProduct = (key: string) => {
    const list = (byPearlCat.get(key) || []).filter((p) => p.images.length > 0);
    return (
      list.find((p) => p.jewelry_category === "necklaces_and_strands") ||
      list.find((p) => p.jewelry_category === "earrings") ||
      list[0]
    );
  };

  // Signature grid: one in-stock piece per pearl type, rotating through jewelry styles for variety
  const STYLE_ROTATION = ["necklaces_and_strands", "earrings", "rings", "pendants", "necklaces_and_strands", "earrings", "bracelets", "pendants", "rings"];
  const used = new Set<string>();
  const signature: Product[] = [];
  cats.pearl_categories.forEach((c, i) => {
    const pool = (byPearlCat.get(c.key) || []).filter((x) => x.in_stock && x.images.length > 0 && !used.has(x.product_id));
    const pick = pool.find((x) => x.jewelry_category === STYLE_ROTATION[i % STYLE_ROTATION.length]) || pool.find((x) => x.jewelry_category !== "bracelets") || pool[0];
    if (pick && signature.length < 8) {
      used.add(pick.product_id);
      signature.push(pick);
    }
  });

  const jewelryTiles = ["necklaces_and_strands", "earrings", "bracelets", "rings"]
    .map((key) => {
      const cat = cats.jewelry_categories.find((c) => c.key === key);
      if (!cat) return null;
      return { cat, img: pickEditorialImage(byJewelryCat.get(key) || []), count: byJewelryCat.get(key)?.length || 0 };
    })
    .filter((x): x is NonNullable<typeof x> => Boolean(x));

  const homeFaqs = [
    {
      q: "What types of pearls does Pearl Reserves offer?",
      a: "Our collection spans nine pearl categories: Japanese Akoya, Freshwater, Tahitian, White South Sea, Golden South Sea, Edison, Baroque & Keshi, Mabe & Specialty, and loose, unmounted pearls.",
    },
    {
      q: "Are pearl sizes, grades and metals disclosed on every piece?",
      a: "Yes. Every product page lists the pearl type, millimetre size, colour and overtone, quality grade, luster, setting metal and SKU, so you can compare pieces with confidence.",
    },
    {
      q: "How do I pay for my order?",
      a: `Choose your payment method at checkout (${joinMethodLabels(enabledPaymentMethods(settings).filter((m) => m.kind !== "other"))}) and place your order. Nothing is charged online. Within one business day we email your invoice with the payment details for your chosen method. Your pieces are reserved while you complete payment.`,
    },
    {
      q: "Does Pearl Reserves ship internationally?",
      a: "Yes. Shipping is free and fully insured worldwide, and every piece can be returned within 30 days of delivery. Any import duties are confirmed on your invoice before you pay. Our international delivery and CITES guide explains the customs rules for each pearl species.",
    },
  ];

  return (
    <>
      <JsonLd data={[...orgAndWebsiteJsonLd(settings), faqJsonLd(homeFaqs)]} />

      {/* ============ HERO ============ */}
      <section className="relative bg-[#1a1512] overflow-hidden">
        <div className="grid grid-cols-1 lg:grid-cols-2 h-[78vh] min-h-[560px] max-h-[860px]">
          <img
            src="/brand/hero-peacock-strand.webp"
            alt="Peacock baroque freshwater pearl necklace worn against warm light"
            width={1066}
            height={1600}
            fetchPriority="high"
            decoding="async"
            className="hero-settle w-full h-full object-cover object-[center_35%]"
          />
          <img
            src="/brand/editorial-baroque-set.webp"
            alt="White baroque pearl necklace and earrings set"
            width={933}
            height={1400}
            decoding="async"
            className="hero-settle hidden lg:block w-full h-full object-cover object-[center_30%]"
          />
        </div>
        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-black/10" />
        <div className="absolute inset-x-0 bottom-0">
          <div className="container-lux pb-14 lg:pb-20 text-center text-white">
            <span className="hero-rule" aria-hidden="true" />
            <p className="rise rise-1 eyebrow !text-[#e5d2a8] mb-5">Pearl Reserves · Fine Cultured Pearls</p>
            <h1 className="rise rise-2 font-serif font-light text-[40px] sm:text-6xl lg:text-[76px] leading-[1.02] tracking-[-0.01em] max-w-4xl mx-auto">
              Fine Cultured Pearl Jewelry from Nine Origins
            </h1>
            <p className="rise rise-3 mt-6 text-[15px] sm:text-[17px] text-white/85 max-w-2xl mx-auto leading-relaxed">
              Akoya, Tahitian, South Sea and rare collector pearls, each graded and fully documented.
            </p>
            <div className="rise rise-4 mt-9 flex flex-wrap justify-center gap-3">
              <Link href="/jewelry/necklaces-and-strands/" className="btn bg-white text-[#0e1014] border border-white hover:bg-transparent hover:text-white">
                Shop Pearl Necklaces
              </Link>
              <a href="#shop-by-pearl" className="btn btn-outline-light">
                Discover by Pearl
              </a>
            </div>
          </div>
        </div>
      </section>

      <BrandMarquee brands={settings.partner_brands} />

      {/* ============ SERVICES ============ */}
      <section className="border-b border-[#e4ddd0] bg-[#fbf9f5]">
        <div className="container-lux grid grid-cols-2 lg:grid-cols-4">
          {SERVICES.map(({ icon: Icon, title, body }, i) => (
            <div
              key={title}
              className={`py-8 px-2 sm:px-6 text-center ${i % 2 === 0 ? "border-r" : ""} ${i < 2 ? "border-b lg:border-b-0" : ""} lg:border-r last:border-r-0 border-[#e4ddd0]`}
            >
              <Icon className="w-5 h-5 mx-auto text-[#8c6e3b] mb-3" strokeWidth={1.3} />
              <p className="text-[11px] tracking-[0.2em] uppercase font-semibold text-[#0e1014]">{title}</p>
              <p className="text-xs text-[#5d5c57] mt-1.5 leading-relaxed max-w-[220px] mx-auto">{body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ============ SHOP BY PEARL ============ */}
      <section id="shop-by-pearl" className="container-lux py-20 lg:py-28 scroll-mt-32">
        <div className="text-center mb-14">
          <p className="eyebrow mb-3">The Collections</p>
          <h2 className="display-title text-4xl sm:text-5xl">Shop by Pearl</h2>
          <p className="text-[15px] text-[#5d5c57] mt-4 max-w-xl mx-auto">
            Every pearl type has its own character. Explore by origin and find the luster, color and size that speak to you.
          </p>
        </div>

        <h3 className="eyebrow !text-[#7c7a74] mb-5">Saltwater Pearls</h3>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6 mb-16">
          {saltwater.map((cat) => {
            const img = tileProduct(cat.key)?.images[0] || { src: "/og-cover.jpg", w: 800, h: 800 };
            const from = minPrice(cat.key);
            return (
              <Link key={cat.slug} href={`/collections/${cat.slug}/`} className="group block">
                <div className="aspect-[4/5] overflow-hidden bg-[#f3efe8]">
                  <img
                    src={img.src}
                    srcSet={imgSrcSet(img.src, img.w)}
                    sizes="(min-width: 1024px) 25vw, 50vw"
                    alt={`${cat.name} jewelry`}
                    width={img.w}
                    height={img.h}
                    loading="lazy"
                    decoding="async"
                    className="pr-photo w-full h-full object-cover group-hover:scale-[1.04] transition-transform duration-700"
                  />
                </div>
                <div className="pt-4 text-center">
                  <p className="font-serif text-2xl text-[#0e1014] group-hover:text-[#8c6e3b] transition-colors">{cat.name}</p>
                  <p className="text-[11px] tracking-[0.16em] uppercase text-[#7c7a74] mt-1">
                    {byPearlCat.get(cat.key)?.length || 0} pieces{from ? ` · from ${formatUsd(from, { cents: false })}` : ""}
                  </p>
                </div>
              </Link>
            );
          })}
        </div>

        <h3 className="eyebrow !text-[#7c7a74] mb-5">Freshwater &amp; Collector Pearls</h3>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4 sm:gap-6">
          {collector.map((cat) => {
            const img = tileProduct(cat.key)?.images[0] || { src: "/og-cover.jpg", w: 800, h: 800 };
            return (
              <Link key={cat.slug} href={`/collections/${cat.slug}/`} className="group block">
                <div className="aspect-square overflow-hidden bg-[#f3efe8]">
                  <img
                    src={img.src}
                    srcSet={imgSrcSet(img.src, img.w)}
                    sizes="(min-width: 1024px) 25vw, 50vw"
                    alt={`${cat.name} jewelry`}
                    width={img.w}
                    height={img.h}
                    loading="lazy"
                    decoding="async"
                    className="pr-photo w-full h-full object-cover group-hover:scale-[1.04] transition-transform duration-700"
                  />
                </div>
                <p className="pt-3 font-serif text-xl text-center text-[#0e1014] group-hover:text-[#8c6e3b] transition-colors">{cat.name}</p>
              </Link>
            );
          })}
        </div>
      </section>

      {/* ============ EDITORIAL SPLIT ============ */}
      <section className="bg-[#f3eee5]">
        <div className="grid grid-cols-1 lg:grid-cols-2">
          <div className="relative min-h-[420px] lg:min-h-[680px]">
            <img
              src="/brand/editorial-multicolor-strand.webp"
              alt="Multicolor freshwater pearl strand necklace worn"
              width={933}
              height={1400}
              loading="lazy"
              decoding="async"
              className="absolute inset-0 w-full h-full object-cover object-top"
            />
          </div>
          <div className="flex items-center">
            <div className="px-6 sm:px-12 lg:px-20 py-16 lg:py-24 max-w-2xl">
              <p className="eyebrow mb-4">The Pearl Strand</p>
              <h2 className="display-title text-4xl sm:text-5xl mb-6">A strand for every chapter</h2>
              <p className="text-[15px] text-[#45484f] leading-[1.85] mb-5">
                From the 16-inch princess strand worn every day to an opera-length heirloom, each necklace is matched for size, color
                and luster, and listed with its exact length and clasp metal.
              </p>
              <p className="text-[15px] text-[#45484f] leading-[1.85] mb-9">
                Not sure which length or millimetre size suits you? Our sizing guide compares choker, princess, matinee and
                opera lengths, from 6 mm to 15 mm and beyond.
              </p>
              <div className="flex flex-wrap gap-6 items-center">
                <Link href="/jewelry/necklaces-and-strands/" className="btn btn-dark">Shop Necklaces</Link>
                <Link href="/guides/pearl-size-and-length-guide/" className="link-underline">Size &amp; Length Guide</Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ============ SIGNATURE PIECES ============ */}
      <section className="container-lux py-20 lg:py-28">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6 mb-12">
          <div>
            <p className="eyebrow mb-3">Curated Selection</p>
            <h2 className="display-title text-4xl sm:text-5xl">Signature Pieces</h2>
          </div>
          <Link href="/collections/white-south-sea-pearls/" className="link-underline self-start sm:self-auto">
            Shop South Sea Pearls
          </Link>
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-x-4 sm:gap-x-6 gap-y-12">
          {signature.map((p, idx) => (
            <ProductCard key={p.product_id} product={p} eager={idx < 4} rating={ratings[p.product_id]} />
          ))}
        </div>
      </section>

      <TrustBand
        rating={{ avg: siteRating.count ? siteRating.sum / siteRating.count : 0, count: siteRating.count }}
        trustpilotUrl={settings.trustpilot_url}
        trustpilotBusinessId={settings.trustpilot_business_id}
        domain={settings.domain.replace(/^https?:\/\//, "").replace(/\/$/, "")}
      />

      {/* ============ CLIENT REVIEWS (only when genuine approved reviews exist) ============ */}
      {latestReviews.length > 0 && (
        <section className="bg-[#f3eee5] border-y border-[#e4ddd0] py-20 lg:py-24">
          <div className="container-lux">
            <div className="text-center mb-12">
              <p className="eyebrow mb-3">Client Reviews</p>
              <h2 className="display-title text-4xl sm:text-5xl">In their words</h2>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {latestReviews.map((r) => {
                const prod = productById.get(r.product_id);
                return (
                  <figure key={r.id} className="bg-[#fbf9f5] p-8 flex flex-col">
                    <Stars value={r.rating} size={14} />
                    <blockquote className="mt-5 mb-6">
                      <p className="font-serif text-2xl text-[#0e1014] leading-snug mb-3">&ldquo;{r.title}&rdquo;</p>
                      <p className="text-sm text-[#45484f] leading-relaxed line-clamp-5">{r.body}</p>
                    </blockquote>
                    <figcaption className="mt-auto text-xs text-[#7c7a74]">
                      {r.author_name}
                      {r.author_location ? ` · ${r.author_location}` : ""}
                      {prod && (
                        <>
                          <br />
                          <Link href={`/products/${prod.url_slug}/`} className="text-[#8c6e3b] hover:underline">
                            {prod.title}
                          </Link>
                        </>
                      )}
                    </figcaption>
                  </figure>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* ============ SHOP BY JEWELRY ============ */}
      <section className="border-t border-[#e4ddd0] bg-white py-20 lg:py-28">
        <div className="container-lux">
          <div className="text-center mb-12">
            <p className="eyebrow mb-3">Pearl Jewelry</p>
            <h2 className="display-title text-4xl sm:text-5xl">Shop by Style</h2>
          </div>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
            {jewelryTiles.map(({ cat, img, count }) => (
              <Link key={cat.slug} href={`/jewelry/${cat.slug}/`} className="group relative block aspect-[3/4] overflow-hidden bg-[#f3efe8]">
                {img && (
                  <img
                    src={img.src}
                    alt={`Pearl ${cat.short_name.toLowerCase()} – ${img.alt}`}
                    loading="lazy"
                    decoding="async"
                    className="absolute inset-0 w-full h-full object-cover group-hover:scale-[1.05] transition-transform duration-700"
                  />
                )}
                <span className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/5 to-transparent" />
                <span className="absolute bottom-0 inset-x-0 p-5 sm:p-7 text-white">
                  <span className="font-serif text-2xl sm:text-3xl block">{cat.short_name}</span>
                  <span className="text-[10.5px] tracking-[0.2em] uppercase text-white/80 mt-1 block">
                    {count} designs &rarr;
                  </span>
                </span>
              </Link>
            ))}
          </div>
          <div className="flex flex-wrap justify-center gap-x-8 gap-y-3 mt-10">
            {cats.jewelry_categories
              .filter((c) => !jewelryTiles.some((t) => t.cat.slug === c.slug))
              .map((c) => (
                <Link key={c.slug} href={`/jewelry/${c.slug}/`} className="link-underline">
                  {c.short_name}
                </Link>
              ))}
          </div>
        </div>
      </section>

      {/* ============ ORIGINS STORY ============ */}
      <section className="bg-[#f3eee5] text-[#0e1014] border-y border-[#e4ddd0]">
        <div className="grid grid-cols-1 lg:grid-cols-12">
          <div className="lg:col-span-6 flex items-center order-2 lg:order-1">
            <div className="container-lux lg:!pr-16 py-16 lg:py-24 max-w-2xl lg:ml-auto">
              <p className="eyebrow mb-4">From Lagoon to Clasp</p>
              <h2 className="font-serif font-light text-4xl sm:text-5xl leading-[1.08] mb-6 text-[#0e1014]">
                Each pearl is years in the making
              </h2>
              <p className="text-[15px] text-[#45484f] leading-[1.85] mb-5">
                A cultured pearl grows slowly inside a living oyster or mussel. That takes around a year for an Akoya and
                two years or more for a South Sea pearl. Warm lagoons, clean water and patient pearl farmers decide its
                luster, color and size.
              </p>
              <p className="text-[15px] text-[#45484f] leading-[1.85] mb-10">
                We describe every pearl clearly: its species, origin, millimetre size, grade and setting metal. You
                know exactly what you are choosing.
              </p>
              <dl className="grid grid-cols-3 gap-6 border-t border-[#dcd4c5] pt-8 mb-10">
                <div>
                  <dt className="text-[10.5px] tracking-[0.18em] uppercase text-[#7c7a74]">Pearl origins</dt>
                  <dd className="font-serif text-4xl text-[#0e1014] mt-1">{cats.pearl_categories.length}</dd>
                </div>
                <div>
                  <dt className="text-[10.5px] tracking-[0.18em] uppercase text-[#7c7a74]">Curated pieces</dt>
                  <dd className="font-serif text-4xl text-[#0e1014] mt-1">{products.length}</dd>
                </div>
                <div>
                  <dt className="text-[10.5px] tracking-[0.18em] uppercase text-[#7c7a74]">Expert guides</dt>
                  <dd className="font-serif text-4xl text-[#0e1014] mt-1">{guides.length}</dd>
                </div>
              </dl>
              <Link href="/about/" className="btn btn-outline">Our Story</Link>
            </div>
          </div>
          <div className="lg:col-span-6 relative min-h-[380px] lg:min-h-[720px] order-1 lg:order-2">
            <img
              src="/brand/origin-pearl-farm.webp"
              alt="Diver tending cultured pearl oysters on an ocean pearl farm"
              width={1000}
              height={1500}
              loading="lazy"
              decoding="async"
              className="absolute inset-0 w-full h-full object-cover"
            />
          </div>
        </div>
      </section>

      {/* ============ COMPARISON TABLE ============ */}
      <section className="container-lux py-20 lg:py-28">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 mb-12">
          <div className="lg:col-span-5">
            <p className="eyebrow mb-3">Pearl Education</p>
            <h2 className="display-title text-4xl sm:text-5xl">Which pearl is right for you?</h2>
          </div>
          <p className="lg:col-span-6 lg:col-start-7 text-[15px] text-[#45484f] leading-[1.85] self-end">
            The five principal cultured pearl types differ in origin, size, natural color and price. Compare them at a
            glance, then read our{" "}
            <Link href="/guides/" className="text-[#8c6e3b] underline underline-offset-4">in-depth buying guides</Link>.
          </p>
        </div>
        <div className="overflow-x-auto -mx-5 px-5">
          <table className="w-full min-w-[820px] text-sm text-left border-t border-[#0e1014]">
            <caption className="sr-only">Comparison of cultured pearl types by origin, size, color and starting price</caption>
            <thead>
              <tr className="border-b border-[#e4ddd0] text-[10.5px] tracking-[0.18em] uppercase text-[#7c7a74]">
                <th scope="col" className="py-4 pr-4 font-medium">Pearl type</th>
                <th scope="col" className="py-4 pr-4 font-medium">Origin</th>
                <th scope="col" className="py-4 pr-4 font-medium">Typical size</th>
                <th scope="col" className="py-4 pr-4 font-medium">Natural colors</th>
                <th scope="col" className="py-4 pr-4 font-medium">Known for</th>
                <th scope="col" className="py-4 font-medium text-right">From</th>
              </tr>
            </thead>
            <tbody>
              {COMPARISON.map((row) => {
                const cat = cats.pearl_categories.find((c) => c.key === row.key);
                const from = minPrice(row.key);
                return (
                  <tr key={row.key} className="border-b border-[#e4ddd0] align-top">
                    <th scope="row" className="py-5 pr-4 font-normal">
                      {cat ? (
                        <Link href={`/collections/${cat.slug}/`} className="font-serif text-xl text-[#0e1014] hover:text-[#8c6e3b]">
                          {row.name}
                        </Link>
                      ) : (
                        <span className="font-serif text-xl">{row.name}</span>
                      )}
                    </th>
                    <td className="py-5 pr-4 text-[#45484f]">{row.origin}</td>
                    <td className="py-5 pr-4 text-[#45484f] whitespace-nowrap">{row.size}</td>
                    <td className="py-5 pr-4 text-[#45484f]">{row.colour}</td>
                    <td className="py-5 pr-4 text-[#45484f]">{row.trait}</td>
                    <td className="py-5 text-right text-[#0e1014] whitespace-nowrap">{from ? formatUsd(from, { cents: false }) : "—"}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* ============ JOURNAL ============ */}
      <section className="bg-[#f3eee5] border-y border-[#e4ddd0] py-20 lg:py-28">
        <div className="container-lux">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6 mb-12">
            <div>
              <p className="eyebrow mb-3">The Pearl Journal</p>
              <h2 className="display-title text-4xl sm:text-5xl">Buying Guides &amp; Expertise</h2>
            </div>
            <Link href="/guides/" className="link-underline self-start sm:self-auto">All {guides.length} guides</Link>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-px bg-[#ddd4c3] border border-[#ddd4c3]">
            {guides.slice(0, 3).map((g, i) => (
              <article key={g.slug} className="bg-[#f3eee5] hover:bg-[#fbf9f5] transition-colors p-8 lg:p-10 flex flex-col">
                <span className="font-serif text-5xl text-[#d8bf8f] leading-none mb-6">0{i + 1}</span>
                <h3 className="font-serif text-2xl leading-snug text-[#0e1014] mb-4">
                  <Link href={`/guides/${g.slug}/`} className="hover:text-[#8c6e3b]">{g.h1}</Link>
                </h3>
                <p className="text-sm text-[#5d5c57] leading-relaxed line-clamp-4 mb-8">{g.quick_answer}</p>
                <Link href={`/guides/${g.slug}/`} className="mt-auto link-underline self-start">Read the guide</Link>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* ============ FAQ ============ */}
      <section className="container-lux py-20 lg:py-28 grid grid-cols-1 lg:grid-cols-12 gap-10">
        <div className="lg:col-span-4">
          <p className="eyebrow mb-3">Client Care</p>
          <h2 className="display-title text-4xl sm:text-5xl mb-6">Questions, answered</h2>
          <Link href="/faq/" className="link-underline">View all FAQs</Link>
        </div>
        <div className="lg:col-span-8 border-t border-[#e4ddd0]">
          {homeFaqs.map((f, i) => (
            <details key={f.q} className="accordion-item" open={i === 0}>
              <summary>
                <h3 className="font-normal">{f.q}</h3>
              </summary>
              <div className="accordion-body">{f.a}</div>
            </details>
          ))}
        </div>
      </section>

      {/* ============ CONCIERGE CTA ============ */}
      <section className="relative overflow-hidden">
        <img
          src="/brand/loose-golden-pearls.webp"
          alt="Loose golden South Sea baroque pearls"
          loading="lazy"
          decoding="async"
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-[#fbf9f5]/80" />
        <div className="relative container-lux py-24 lg:py-32 text-center text-[#0e1014]">
          <p className="eyebrow mb-4">Bespoke Service</p>
          <h2 className="font-serif font-light text-4xl sm:text-5xl lg:text-6xl max-w-3xl mx-auto leading-[1.08]">
            Let a pearl specialist find your perfect piece
          </h2>
          <p className="mt-6 text-[15px] text-[#45484f] max-w-xl mx-auto leading-relaxed">
            Custom strand lengths, loose-pearl matching for engagement and heirloom commissions, and personal guidance for
            significant purchases.
          </p>
          <div className="mt-10 flex flex-wrap justify-center gap-3">
            <Link href="/contact/" className="btn btn-dark">
              Contact Our Concierge
            </Link>
            <Link href="/collections/loose-pearls-and-strands/" className="btn btn-outline">Shop Loose Pearls</Link>
          </div>
        </div>
      </section>
    </>
  );
}
