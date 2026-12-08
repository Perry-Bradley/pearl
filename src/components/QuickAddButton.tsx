"use client";

import Link from "next/link";
import { useBag } from "./BagContext";

export function QuickAddButton({
  id,
  title,
  price,
  url,
  img,
  needsOptions,
  inStock,
}: {
  id: string;
  title: string;
  price: number;
  url: string;
  img: string;
  needsOptions: boolean;
  inStock: boolean;
}) {
  const { addItem } = useBag();
  const cls =
    "w-full block text-center bg-white/95 backdrop-blur text-[#0e1014] text-[10.5px] tracking-[0.2em] uppercase font-semibold py-3.5 hover:bg-[#0e1014] hover:text-white transition-colors cursor-pointer";

  if (!inStock) return null;
  if (needsOptions) {
    return (
      <Link href={url} className={cls} tabIndex={-1}>
        Select Options
      </Link>
    );
  }
  return (
    <button
      type="button"
      className={cls}
      onClick={(e) => {
        e.preventDefault();
        addItem({ id, title, price, url, img });
      }}
      aria-label={`Add ${title} to bag`}
    >
      Add to Bag
    </button>
  );
}
