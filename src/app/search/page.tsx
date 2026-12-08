import { ProductCard } from "@/components/ProductCard";
import { buildMetadata } from "@/lib/seo";
import { getRatingSummaryMap } from "@/lib/reviews";
import { getProducts, getSettings } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  const settings = await getSettings();
  return buildMetadata({
    settings,
    title: "Search Catalog | Pearl Reserves",
    description: "Search Pearl Reserves pearl jewelry catalog.",
    path: "/search/",
    noindex: true,
  });
}

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q = "" } = await searchParams;
  const query = q.trim();
  const [products, ratings] = await Promise.all([getProducts(), getRatingSummaryMap()]);
  const terms = query.toLowerCase().split(/\s+/).filter(Boolean);
  const hits = terms.length
    ? products.filter((p) => {
        const hay = `${p.title} ${p.pearl_category} ${p.jewelry_category} ${p.pearl_size} ${p.pearl_color} ${p.metal_type} ${p.sku} ${p.pearl_shape} ${p.pearl_quality} ${(p.tags || []).join(" ")}`.toLowerCase();
        return terms.every((t) => hay.includes(t));
      })
    : [];

  return (
    <div className="container-lux py-12 lg:py-16">
      <p className="eyebrow mb-2">Search</p>
      <h1 className="display-title text-4xl sm:text-5xl mb-8">{query ? `Results for “${query}”` : "Search the collection"}</h1>
      <form action="/search/" method="get" className="flex gap-3 mb-8 max-w-2xl">
        <input
          type="search"
          name="q"
          defaultValue={query}
          placeholder="Search Akoya, Tahitian, 12mm, 14K gold..."
          className="field-input flex-1"
        />
        <button type="submit" className="btn btn-dark">
          Search
        </button>
      </form>

      {query ? (
        <>
          <p className="text-sm text-[#5d5c57] mb-6">
            {hits.length} matching pieces for &ldquo;{query}&rdquo;
          </p>
          <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-x-4 sm:gap-x-6 gap-y-12">
            {hits.slice(0, 48).map((p) => (
              <ProductCard key={p.product_id} product={p} rating={ratings[p.product_id]} />
            ))}
          </div>
        </>
      ) : (
        <p className="text-sm text-[#5d5c57]">Enter a pearl variety, millimeter size, color, or metal to search 450 pieces.</p>
      )}
    </div>
  );
}
