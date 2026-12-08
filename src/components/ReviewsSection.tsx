import type { ProductReview, RatingSummary } from "@/lib/reviews";
import { ReviewForm } from "./ReviewForm";
import { Stars } from "./Stars";

export function ReviewsSection({
  productId,
  productTitle,
  reviews,
  summary,
}: {
  productId: string;
  productTitle: string;
  reviews: ProductReview[];
  summary: RatingSummary;
}) {
  const sorted = [...reviews].sort((a, b) => b.created_at.localeCompare(a.created_at));
  return (
    <section id="reviews" className="mt-20 pt-14 border-t border-[#e4ddd0] scroll-mt-40">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
        <div className="lg:col-span-4">
          <p className="eyebrow mb-2">Client Reviews</p>
          <h2 className="display-title text-3xl sm:text-4xl mb-6">
            {summary.count > 0 ? "What clients say" : "Be the first to review"}
          </h2>
          {summary.count > 0 ? (
            <>
              <div className="flex items-center gap-4 mb-2">
                <span className="font-serif text-6xl text-[#0e1014] leading-none">{summary.avg.toFixed(1)}</span>
                <div>
                  <Stars value={summary.avg} size={18} />
                  <p className="text-xs text-[#5d5c57] mt-1">
                    Based on {summary.count} review{summary.count === 1 ? "" : "s"}
                  </p>
                </div>
              </div>
              <ul className="mt-6 space-y-2">
                {([5, 4, 3, 2, 1] as const).map((n) => {
                  const c = summary.distribution[n];
                  const pct = summary.count ? Math.round((c / summary.count) * 100) : 0;
                  return (
                    <li key={n} className="flex items-center gap-3 text-xs text-[#45484f]">
                      <span className="w-10">{n} star</span>
                      <span className="flex-1 h-1.5 bg-[#ece6da]">
                        <span className="block h-full bg-[#b5945b]" style={{ width: `${pct}%` }} />
                      </span>
                      <span className="w-6 text-right">{c}</span>
                    </li>
                  );
                })}
              </ul>
            </>
          ) : (
            <p className="text-sm text-[#5d5c57] leading-relaxed">
              Own this piece? Share your experience of its luster, size and wear to help other clients choose.
            </p>
          )}
          <div className="mt-8">
            <ReviewForm productId={productId} productTitle={productTitle} />
          </div>
        </div>

        <div className="lg:col-span-8">
          {sorted.length > 0 && (
            <ul className="divide-y divide-[#e4ddd0] border-t border-[#e4ddd0]">
              {sorted.slice(0, 30).map((r) => (
                <li key={r.id} className="py-7">
                  <div className="flex flex-wrap items-center justify-between gap-3 mb-2">
                    <Stars value={r.rating} />
                    <time dateTime={r.created_at} className="text-xs text-[#7c7a74]">
                      {new Date(r.created_at).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" })}
                    </time>
                  </div>
                  <h3 className="font-serif text-xl text-[#0e1014] mb-2">{r.title}</h3>
                  <p className="text-[15px] text-[#45484f] leading-relaxed whitespace-pre-line">{r.body}</p>
                  <p className="text-xs text-[#7c7a74] mt-3 tracking-wide">
                    {r.author_name}
                    {r.author_location ? ` · ${r.author_location}` : ""}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
}
