"use client";

import Link from "next/link";
import { Lock, Mail, Minus, Plus, ShieldCheck, Sparkles } from "lucide-react";
import { useBag } from "@/components/BagContext";
import { formatUsd } from "@/lib/format";

export default function CartPage() {
  const { items, hydrated, updateQty, removeItem, subtotal, totalCount } = useBag();

  return (
    <div className="container-lux py-12 lg:py-16">
      <div className="border-b border-[#e4ddd0] pb-8 mb-10">
        <p className="eyebrow mb-2">Shopping Bag</p>
        <h1 className="display-title text-4xl sm:text-5xl">
          Your Bag {hydrated && totalCount > 0 && <span className="text-[#8c6e3b] text-3xl">({totalCount})</span>}
        </h1>
      </div>

      {!hydrated ? (
        <p className="text-sm text-[#7c7a74] py-16 text-center">Loading your bag…</p>
      ) : items.length === 0 ? (
        <div className="text-center py-20">
          <p className="font-serif text-3xl text-[#0e1014] mb-3">Your bag is empty</p>
          <p className="text-sm text-[#5d5c57] mb-8">Discover fine cultured pearls from nine origins.</p>
          <div className="flex flex-wrap justify-center gap-3">
            <Link href="/collections/akoya-pearls/" className="btn btn-dark">Shop Akoya Pearls</Link>
            <Link href="/jewelry/necklaces-and-strands/" className="btn btn-outline">Shop Necklaces</Link>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16 items-start">
          <div className="lg:col-span-8">
            <div className="hidden sm:grid grid-cols-12 text-[10.5px] tracking-[0.2em] uppercase text-[#7c7a74] pb-3 border-b border-[#e4ddd0]">
              <span className="col-span-7">Piece</span>
              <span className="col-span-3 text-center">Quantity</span>
              <span className="col-span-2 text-right">Total</span>
            </div>
            <ul className="divide-y divide-[#e4ddd0] border-b border-[#e4ddd0]">
              {items.map((item) => (
                <li key={`${item.id}-${item.variant || ""}`} className="grid grid-cols-12 gap-4 items-center py-7">
                  <div className="col-span-12 sm:col-span-7 flex gap-5">
                    <Link href={item.url} className="w-28 h-32 shrink-0 bg-[#f3eee5] overflow-hidden">
                      <img src={item.img || "/og-cover.jpg"} alt={item.title} width={112} height={128} className="w-full h-full object-cover" />
                    </Link>
                    <div className="min-w-0">
                      <Link href={item.url} className="font-serif text-xl leading-snug text-[#0e1014] hover:text-[#8c6e3b]">
                        {item.title}
                      </Link>
                      {item.variant && <p className="text-xs text-[#5d5c57] mt-1">{item.variant}</p>}
                      <p className="text-sm text-[#45484f] mt-2">{formatUsd(item.price)}</p>
                      <button
                        type="button"
                        onClick={() => removeItem(item.id, item.variant)}
                        className="mt-3 text-[11px] tracking-[0.14em] uppercase text-[#7c7a74] hover:text-[#0e1014] underline underline-offset-4 cursor-pointer"
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                  <div className="col-span-6 sm:col-span-3 flex sm:justify-center">
                    <div className="inline-flex items-center border border-[#dcd4c5] bg-white">
                      <button type="button" onClick={() => updateQty(item.id, item.qty - 1, item.variant)} className="p-3 hover:bg-[#f3eee5] cursor-pointer" aria-label="Decrease quantity">
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="px-3 text-sm min-w-[32px] text-center">{item.qty}</span>
                      <button type="button" onClick={() => updateQty(item.id, item.qty + 1, item.variant)} className="p-3 hover:bg-[#f3eee5] cursor-pointer" aria-label="Increase quantity">
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                  <p className="col-span-6 sm:col-span-2 text-right font-serif text-xl text-[#0e1014]">
                    {formatUsd(item.price * item.qty)}
                  </p>
                </li>
              ))}
            </ul>
            <Link href="/" className="inline-block mt-8 link-underline">Continue Shopping</Link>
          </div>

          <aside className="lg:col-span-4 lg:sticky lg:top-40">
            <div className="bg-white border border-[#e4ddd0] p-7">
              <h2 className="font-serif text-2xl text-[#0e1014] mb-6">Order Summary</h2>
              <div className="space-y-3 text-sm border-b border-[#ede7db] pb-5">
                <div className="flex justify-between">
                  <span className="text-[#5d5c57]">Subtotal</span>
                  <span>{formatUsd(subtotal)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#5d5c57]">Insured shipping</span>
                  <span>Free</span>
                </div>
              </div>
              <div className="flex justify-between items-baseline py-5">
                <span className="text-[11px] tracking-[0.18em] uppercase font-semibold">Estimated total</span>
                <span className="font-serif text-3xl">{formatUsd(subtotal)}</span>
              </div>
              <Link href="/checkout/" className="btn btn-dark w-full !py-5">
                <Lock className="w-3.5 h-3.5" /> Proceed to Checkout
              </Link>
              <p className="text-[11px] text-[#7c7a74] text-center mt-3">
                No payment is taken online. A specialist emails your invoice and secure payment instructions.
              </p>
            </div>
            <ul className="mt-6 space-y-3 text-xs text-[#45484f]">
              <li className="flex gap-3"><Sparkles className="w-4 h-4 text-[#8c6e3b] shrink-0" /> Every piece listed with pearl size, grade, luster and metal</li>
              <li className="flex gap-3"><ShieldCheck className="w-4 h-4 text-[#8c6e3b] shrink-0" /> Payment arranged directly with our team. No card details are stored online.</li>
              <li className="flex gap-3"><Mail className="w-4 h-4 text-[#8c6e3b] shrink-0" /> Personal order confirmation from a pearl specialist</li>
            </ul>
          </aside>
        </div>
      )}
    </div>
  );
}
