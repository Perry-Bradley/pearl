"use client";

import { useEffect } from "react";
import Link from "next/link";
import { Lock, Minus, Plus, ShoppingBag, X } from "lucide-react";
import { formatUsd } from "@/lib/format";
import { useBag } from "./BagContext";

export function BagDrawer() {
  const { items, drawerOpen, setDrawerOpen, updateQty, removeItem, subtotal, totalCount } = useBag();

  useEffect(() => {
    if (!drawerOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setDrawerOpen(false);
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [drawerOpen, setDrawerOpen]);

  if (!drawerOpen) return null;
  const close = () => setDrawerOpen(false);

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div className="fixed inset-0 bg-[#0e1014]/50 backdrop-blur-[2px]" onClick={close} aria-hidden="true" />
      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Shopping bag"
        className="animate-slide-in relative z-10 w-full max-w-[440px] bg-[#fbf9f5] h-full shadow-2xl flex flex-col"
      >
        <div className="px-7 py-6 border-b border-[#e4ddd0] flex items-center justify-between">
          <h2 className="font-serif text-2xl text-[#0e1014]">
            Your Bag <span className="text-[#8c6e3b] text-lg">({totalCount})</span>
          </h2>
          <button type="button" onClick={close} aria-label="Close shopping bag" className="p-1.5 -mr-1.5 text-[#0e1014] hover:text-[#8c6e3b] cursor-pointer">
            <X className="w-5 h-5" strokeWidth={1.5} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-7 py-2">
          {items.length === 0 ? (
            <div className="text-center py-20">
              <ShoppingBag className="w-10 h-10 mx-auto text-[#cfc6b5] mb-5" strokeWidth={1} />
              <p className="font-serif text-2xl text-[#0e1014] mb-2">Your bag is empty</p>
              <p className="text-sm text-[#5d5c57] mb-8 max-w-xs mx-auto">
                Discover graded Akoya, South Sea, Tahitian and Edison pearls, each with full specifications.
              </p>
              <Link href="/collections/akoya-pearls/" onClick={close} className="btn btn-dark">
                Explore Collections
              </Link>
            </div>
          ) : (
            <ul className="divide-y divide-[#e4ddd0]">
              {items.map((item) => (
                <li key={`${item.id}-${item.variant || ""}`} className="flex gap-4 py-5">
                  <Link href={item.url} onClick={close} className="w-24 h-28 shrink-0 bg-[#f3eee5] overflow-hidden">
                    <img src={item.img || "/og-cover.jpg"} alt={item.title} width={96} height={112} className="w-full h-full object-cover" />
                  </Link>
                  <div className="flex-1 min-w-0 flex flex-col">
                    <Link href={item.url} onClick={close} className="font-serif text-[17px] leading-snug text-[#0e1014] hover:text-[#8c6e3b] line-clamp-2">
                      {item.title}
                    </Link>
                    {item.variant && <p className="text-xs text-[#5d5c57] mt-1">{item.variant}</p>}
                    <p className="text-sm text-[#0e1014] mt-1.5">{formatUsd(item.price * item.qty)}</p>
                    <div className="flex items-center justify-between mt-auto pt-3">
                      <div className="inline-flex items-center border border-[#dcd4c5]">
                        <button type="button" onClick={() => updateQty(item.id, item.qty - 1, item.variant)} className="p-2 hover:bg-[#f3eee5] cursor-pointer" aria-label="Decrease quantity">
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="px-2.5 text-xs font-medium min-w-[24px] text-center">{item.qty}</span>
                        <button type="button" onClick={() => updateQty(item.id, item.qty + 1, item.variant)} className="p-2 hover:bg-[#f3eee5] cursor-pointer" aria-label="Increase quantity">
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>
                      <button type="button" onClick={() => removeItem(item.id, item.variant)} className="text-[11px] tracking-[0.14em] uppercase text-[#7c7a74] hover:text-[#0e1014] underline underline-offset-4 cursor-pointer">
                        Remove
                      </button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {items.length > 0 && (
          <div className="px-7 py-6 border-t border-[#e4ddd0] bg-white space-y-4">
            <div className="flex justify-between items-baseline">
              <span className="text-[11px] tracking-[0.18em] uppercase text-[#45484f]">Subtotal</span>
              <span className="font-serif text-2xl text-[#0e1014]">{formatUsd(subtotal)}</span>
            </div>
            <p className="text-xs text-[#5d5c57] leading-relaxed">
              Free insured shipping and 30-day returns. No payment is taken online. A specialist emails secure payment instructions after you submit your order.
            </p>
            <Link href="/checkout/" onClick={close} className="btn btn-dark w-full">
              <Lock className="w-3.5 h-3.5" /> Proceed to Checkout
            </Link>
            <Link href="/cart/" onClick={close} className="block text-center text-[11px] tracking-[0.18em] uppercase text-[#0e1014] hover:text-[#8c6e3b] underline underline-offset-4">
              View Full Bag
            </Link>
          </div>
        )}
      </aside>
    </div>
  );
}
