import Link from "next/link";
import { imgSrcSet, formatUsd, PEARL_SHORT_LABELS } from "@/lib/format";
import type { Product } from "@/lib/types";
import { QuickAddButton } from "./QuickAddButton";
import { Stars } from "./Stars";

export type RatingMap = Record<string, { avg: number; count: number }>;

function hasRealOptions(product: Product): boolean {
  if (!Array.isArray(product.variants)) return false;
  const v = product.variants as Record<string, unknown>[];
  return v.length > 1 && String(v[0]?.title || v[0]?.name || "") !== "Default Title";
}

/** Descriptive alt text for image search, e.g. "8-9mm Akoya pearl necklace, white, 14K gold". */
function altFor(product: Product): string {
  const bits = [product.pearl_color, product.metal_type].filter(Boolean).join(", ");
  return bits ? `${product.title}, ${bits}` : product.title;
}

export function ProductCard({
  product,
  eager = false,
  rating,
}: {
  product: Product;
  eager?: boolean;
  rating?: { avg: number; count: number };
}) {
  const primary = product.images[0] || { src: "/og-cover.jpg", w: 800, h: 800 };
  const secondary = product.images[1];
  const url = `/products/${product.url_slug}/`;
  const specs = [product.pearl_size, product.pearl_quality].filter(Boolean).join(" · ");
  const onSale = product.original_price_usd && product.original_price_usd > product.price_usd;

  return (
    <article className="group flex flex-col">
      <div className="relative aspect-[4/5] bg-[#f3efe8] overflow-hidden">
        <Link href={url} className="absolute inset-0 block" aria-label={product.title}>
          <img
            src={primary.src}
            srcSet={imgSrcSet(primary.src, primary.w)}
            sizes="(min-width: 1024px) 25vw, 50vw"
            alt={altFor(product)}
            width={primary.w}
            height={primary.h}
            loading={eager ? "eager" : "lazy"}
            decoding="async"
            className={`pr-photo absolute inset-0 w-full h-full object-cover transition-all duration-700 ease-out ${
              secondary ? "group-hover:opacity-0" : "group-hover:scale-[1.04]"
            }`}
          />
          {secondary && (
            <img
              src={secondary.src}
              srcSet={imgSrcSet(secondary.src, secondary.w)}
              sizes="(min-width: 1024px) 25vw, 50vw"
              alt=""
              aria-hidden="true"
              width={secondary.w}
              height={secondary.h}
              loading="lazy"
              decoding="async"
              className="pr-photo absolute inset-0 w-full h-full object-cover opacity-0 transition-all duration-700 ease-out group-hover:opacity-100 group-hover:scale-[1.03]"
            />
          )}
        </Link>
        {!product.in_stock && (
          <span className="absolute top-3 left-3 pointer-events-none bg-[#0e1014]/85 text-white text-[9.5px] tracking-[0.18em] uppercase px-2.5 py-1">
            Sold Out
          </span>
        )}
        <div className="absolute inset-x-3 bottom-3 lg:translate-y-[calc(100%+12px)] lg:group-hover:translate-y-0 lg:group-focus-within:translate-y-0 transition-transform duration-300">
          <QuickAddButton
            id={product.product_id}
            title={product.title}
            price={product.price_usd}
            url={url}
            img={primary.src}
            inStock={product.in_stock}
            needsOptions={hasRealOptions(product)}
          />
        </div>
      </div>

      <div className="pt-4 pb-2 flex flex-col flex-1 text-center items-center">
        <span className="text-[10px] font-semibold tracking-[0.2em] uppercase text-[#8c6e3b] mb-1.5">
          {PEARL_SHORT_LABELS[product.pearl_category] || "Cultured Pearl"}
        </span>
        <h3 className="font-serif text-[18px] leading-snug text-[#0e1014] line-clamp-2 max-w-[95%]">
          <Link href={url} className="hover:text-[#8c6e3b] transition-colors">
            {product.title}
          </Link>
        </h3>
        {specs && <p className="text-[12px] text-[#7c7a74] mt-1">{specs}</p>}
        {rating && rating.count > 0 && (
          <Link href={`${url}#reviews`} className="flex items-center gap-1.5 mt-1.5" aria-label={`Rated ${rating.avg.toFixed(1)} out of 5 from ${rating.count} reviews`}>
            <Stars value={rating.avg} size={11} />
            <span className="text-[11px] text-[#7c7a74]">({rating.count})</span>
          </Link>
        )}
        <div className="mt-2 flex items-baseline gap-2">
          <span className="text-[14px] text-[#0e1014] tracking-wide">{formatUsd(product.price_usd)}</span>
          {onSale && <span className="text-xs text-[#9b968d] line-through">{formatUsd(product.original_price_usd as number)}</span>}
        </div>
      </div>
    </article>
  );
}
