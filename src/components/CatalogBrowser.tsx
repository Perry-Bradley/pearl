"use client";

import React, { useMemo, useState } from "react";
import type { Product } from "@/lib/types";
import { JEWELRY_LABELS } from "@/lib/format";
import { ProductCard, type RatingMap } from "./ProductCard";


export function CatalogBrowser({ products, ratings = {} }: { products: Product[]; ratings?: RatingMap }) {
  const [jewelryFilter, setJewelryFilter] = useState("ALL");
  const [priceFilter, setPriceFilter] = useState("ALL");
  const [sortMode, setSortMode] = useState("default");
  const [inStockOnly, setInStockOnly] = useState(false);

  const jewelryOptions = useMemo(() => {
    const keys = Array.from(new Set(products.map((p) => p.jewelry_category)));
    return keys.sort();
  }, [products]);

  const filtered = useMemo(() => {
    let list = products.slice();
    if (jewelryFilter !== "ALL") {
      list = list.filter((p) => p.jewelry_category === jewelryFilter);
    }
    if (inStockOnly) {
      list = list.filter((p) => p.in_stock);
    }
    if (priceFilter === "under-250") list = list.filter((p) => p.price_usd < 250);
    else if (priceFilter === "250-1000") list = list.filter((p) => p.price_usd >= 250 && p.price_usd <= 1000);
    else if (priceFilter === "1000-3000") list = list.filter((p) => p.price_usd > 1000 && p.price_usd <= 3000);
    else if (priceFilter === "over-3000") list = list.filter((p) => p.price_usd > 3000);

    if (sortMode === "price-asc") list.sort((a, b) => a.price_usd - b.price_usd);
    else if (sortMode === "price-desc") list.sort((a, b) => b.price_usd - a.price_usd);
    else if (sortMode === "title-asc") list.sort((a, b) => a.title.localeCompare(b.title));
    else if (sortMode === "rating") list.sort((a, b) => (ratings[b.product_id]?.avg || 0) - (ratings[a.product_id]?.avg || 0) || (ratings[b.product_id]?.count || 0) - (ratings[a.product_id]?.count || 0));
    return list;
  }, [products, jewelryFilter, priceFilter, sortMode, inStockOnly, ratings]);

  const selectCls =
    "border border-[#dcd4c5] bg-white pl-3 pr-8 py-2.5 text-[12px] text-[#0e1014] cursor-pointer focus:border-[#0e1014] outline-none";

  return (
    <div>
      {jewelryOptions.length > 1 && (
        <div className="flex flex-wrap gap-2 mb-6" role="group" aria-label="Filter by jewelry type">
          {["ALL", ...jewelryOptions].map((k) => (
            <button
              key={k}
              type="button"
              onClick={() => setJewelryFilter(k)}
              aria-pressed={jewelryFilter === k}
              className={`px-4 py-2 text-[11px] tracking-[0.16em] uppercase border transition-colors cursor-pointer ${
                jewelryFilter === k
                  ? "bg-[#0e1014] text-white border-[#0e1014]"
                  : "bg-transparent text-[#0e1014] border-[#dcd4c5] hover:border-[#0e1014]"
              }`}
            >
              {k === "ALL" ? "All" : JEWELRY_LABELS[k] || k}
            </button>
          ))}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-4 py-4 mb-10 border-y border-[#e4ddd0]">
        <div className="flex flex-wrap items-center gap-4">
          <select aria-label="Filter by price range" value={priceFilter} onChange={(e) => setPriceFilter(e.target.value)} className={selectCls}>
            <option value="ALL">All prices</option>
            <option value="under-250">Under $250</option>
            <option value="250-1000">$250 – $1,000</option>
            <option value="1000-3000">$1,000 – $3,000</option>
            <option value="over-3000">$3,000+</option>
          </select>
          <label className="inline-flex items-center gap-2 text-[12px] text-[#16181c] cursor-pointer">
            <input type="checkbox" checked={inStockOnly} onChange={(e) => setInStockOnly(e.target.checked)} className="w-4 h-4 accent-[#0e1014]" />
            In stock only
          </label>
        </div>
        <div className="flex items-center gap-4">
          <span className="text-[12px] text-[#7c7a74]" aria-live="polite">
            {filtered.length} {filtered.length === 1 ? "piece" : "pieces"}
          </span>
          <label htmlFor="sort-select" className="sr-only">Sort by</label>
          <select id="sort-select" value={sortMode} onChange={(e) => setSortMode(e.target.value)} className={selectCls}>
            <option value="default">Sort: Featured</option>
            <option value="price-asc">Price: Low to High</option>
            <option value="price-desc">Price: High to Low</option>
            <option value="title-asc">Name: A to Z</option>
            {Object.keys(ratings).length > 0 && <option value="rating">Top Rated</option>}
          </select>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="py-20 text-center">
          <p className="font-serif text-3xl text-[#0e1014] mb-3">No pieces match those filters</p>
          <button
            type="button"
            onClick={() => {
              setJewelryFilter("ALL");
              setPriceFilter("ALL");
              setInStockOnly(false);
            }}
            className="btn btn-dark mt-3"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-x-4 sm:gap-x-6 gap-y-12">
          {filtered.map((p, idx) => (
            <ProductCard key={p.product_id} product={p} eager={idx < 4} rating={ratings[p.product_id]} />
          ))}
        </div>
      )}
    </div>
  );
}
