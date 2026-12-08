"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Gem, Mail, Minus, Plus, ShieldCheck, Truck, RotateCcw, ChevronLeft, ChevronRight } from "lucide-react";
import { formatUsd, imgSrcSet, thumbSrc } from "@/lib/format";
import type { Product } from "@/lib/types";
import { useBag } from "./BagContext";
import { Stars } from "./Stars";

interface VariantOpt {
  label: string;
  price: number;
  available: boolean;
}

export function ProductDetailClient({
  product,
  pearlCatName,
  pearlCatSlug,
  jewelryCatName,
  jewelryCatSlug,
  pricesConfirmed,
  rating,
}: {
  product: Product;
  pearlCatName: string;
  pearlCatSlug: string;
  jewelryCatName: string;
  jewelryCatSlug: string;
  pricesConfirmed: boolean;
  rating?: { avg: number; count: number };
}) {
  const { addItem } = useBag();
  const router = useRouter();
  const images = product.images.length > 0 ? product.images : [{ src: "/og-cover.jpg", w: 800, h: 800 }];
  const [activeIdx, setActiveIdx] = useState(0);
  const [qty, setQty] = useState(1);

  const variantList: VariantOpt[] = Array.isArray(product.variants)
    ? product.variants
        .filter((v): v is Record<string, unknown> => Boolean(v && typeof v === "object"))
        .map((v) => ({
          label: String(v.title || v.name || "Standard"),
          price: Number(v.price) > 0 ? Number(v.price) : product.price_usd,
          available: v.available !== false,
        }))
    : [];
  const hasOptions = variantList.length > 1 && variantList[0].label !== "Default Title";

  const [selectedVarIdx, setSelectedVarIdx] = useState(0);
  const currentVariant = hasOptions ? variantList[selectedVarIdx] : undefined;
  const displayPrice = currentVariant ? currentVariant.price : product.price_usd;
  const purchasable = product.in_stock && (!currentVariant || currentVariant.available);
  const trackRef = useRef<HTMLDivElement>(null);
  function goTo(idx: number) {
    const track = trackRef.current;
    if (!track) return;
    const i = Math.max(0, Math.min(images.length - 1, idx));
    track.scrollTo({ left: i * track.clientWidth, behavior: "smooth" });
    setActiveIdx(i);
  }
  // the photo that is mostly on screen becomes the active one (swipe, trackpad, arrows or thumbnails)
  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) setActiveIdx(Number((e.target as HTMLElement).dataset.idx));
        }
      },
      { root: track, threshold: 0.6 },
    );
    track.querySelectorAll<HTMLElement>(".gallery-slide").forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [images.length]);

  const keySpecs = [
    product.pearl_size && { k: "Size", v: product.pearl_size },
    product.pearl_quality && { k: "Grade", v: product.pearl_quality },
    product.pearl_luster && { k: "Luster", v: product.pearl_luster },
    product.metal_type && { k: "Metal", v: product.metal_type },
  ].filter(Boolean) as { k: string; v: string }[];

  function add(openDrawer: boolean) {
    addItem(
      {
        id: product.product_id,
        title: product.title,
        price: displayPrice,
        url: `/products/${product.url_slug}/`,
        img: images[0].src,
        variant: currentVariant?.label,
      },
      { qty, openDrawer }
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16 items-start">
      {/* Gallery: swipe on phones, arrows / trackpad on desktop, thumbnails jump to a photo */}
      <div className="lg:col-span-7 flex flex-col-reverse lg:flex-row gap-4">
        {images.length > 1 && (
          <div className="hidden sm:flex lg:flex-col gap-3 overflow-x-auto lg:overflow-visible lg:w-20 shrink-0">
            {images.map((im, idx) => (
              <button
                key={im.src}
                type="button"
                onClick={() => goTo(idx)}
                aria-label={`View image ${idx + 1} of ${images.length}`}
                aria-current={idx === activeIdx}
                className={`w-20 h-24 shrink-0 overflow-hidden cursor-pointer transition-all duration-300 border bg-[#f3efe8] ${
                  idx === activeIdx ? "border-[#0e1014]" : "border-transparent opacity-60 hover:opacity-100"
                }`}
              >
                <img src={thumbSrc(im.src)} alt="" width={80} height={96} loading="lazy" decoding="async" className="pr-photo w-full h-full object-cover" />
              </button>
            ))}
          </div>
        )}
        <div className="relative flex-1 group/gallery">
          <div
            ref={trackRef}
            className="gallery-track aspect-[4/5] bg-[#f3efe8]"
            aria-roledescription="carousel"
            aria-label={`${product.title} photos`}
          >
            {images.map((im, idx) => (
              <div key={im.src} data-idx={idx} className="gallery-slide" aria-roledescription="slide" aria-label={`${idx + 1} of ${images.length}`}>
                <img
                  src={im.src}
                  srcSet={imgSrcSet(im.src, im.w)}
                  sizes="(min-width: 1024px) 50vw, 100vw"
                  alt={idx === 0 ? product.title : `${product.title} – view ${idx + 1}`}
                  width={im.w}
                  height={im.h}
                  loading={idx === 0 ? "eager" : "lazy"}
                  fetchPriority={idx === 0 ? "high" : "auto"}
                  decoding="async"
                  draggable={false}
                  className="pr-photo w-full h-full object-cover"
                />
              </div>
            ))}
          </div>
          {images.length > 1 && (
            <>
              <button
                type="button"
                onClick={() => goTo(activeIdx - 1)}
                disabled={activeIdx === 0}
                aria-label="Previous image"
                className="hidden sm:flex absolute left-4 top-1/2 -translate-y-1/2 w-11 h-11 items-center justify-center bg-white/85 backdrop-blur text-[#0e1014] opacity-0 group-hover/gallery:opacity-100 disabled:!opacity-0 transition-opacity duration-300"
              >
                <ChevronLeft className="w-5 h-5" strokeWidth={1.4} />
              </button>
              <button
                type="button"
                onClick={() => goTo(activeIdx + 1)}
                disabled={activeIdx === images.length - 1}
                aria-label="Next image"
                className="hidden sm:flex absolute right-4 top-1/2 -translate-y-1/2 w-11 h-11 items-center justify-center bg-white/85 backdrop-blur text-[#0e1014] opacity-0 group-hover/gallery:opacity-100 disabled:!opacity-0 transition-opacity duration-300"
              >
                <ChevronRight className="w-5 h-5" strokeWidth={1.4} />
              </button>
              <div className="absolute bottom-4 inset-x-0 flex justify-center gap-2 pointer-events-none">
                {images.map((im, idx) => (
                  <span
                    key={im.src}
                    className={`h-[3px] rounded-full transition-all duration-500 ${idx === activeIdx ? "w-6 bg-[#0e1014]" : "w-2 bg-[#0e1014]/25"}`}
                  />
                ))}
              </div>
              <span className="absolute top-4 right-4 text-[10.5px] tracking-[0.18em] text-[#0e1014]/70 bg-white/70 backdrop-blur px-2.5 py-1">
                {activeIdx + 1} / {images.length}
              </span>
            </>
          )}
        </div>
      </div>

      {/* Purchase rail */}
      <div className="lg:col-span-5 lg:sticky lg:top-40">
        <div className="flex flex-wrap items-center gap-2 eyebrow mb-4">
          <Link href={`/collections/${pearlCatSlug}/`} className="hover:text-[#0e1014]">{pearlCatName}</Link>
          <span className="text-[#cfc6b5]">/</span>
          <Link href={`/jewelry/${jewelryCatSlug}/`} className="hover:text-[#0e1014]">{jewelryCatName}</Link>
        </div>
        <h1 className="display-title text-[32px] sm:text-[40px] leading-[1.12]">{product.title}</h1>
        <a href="#reviews" className="mt-3 inline-flex items-center gap-2 text-xs text-[#5d5c57] hover:text-[#0e1014]">
          {rating ? (
            <>
              <Stars value={rating.avg} size={13} />
              <span>
                {rating.avg.toFixed(1)} · {rating.count} review{rating.count === 1 ? "" : "s"}
              </span>
            </>
          ) : (
            <span className="underline underline-offset-4">Be the first to review</span>
          )}
        </a>

        <div className="flex items-baseline gap-3 mt-5">
          <span className="text-[22px] text-[#0e1014] tracking-wide">{formatUsd(displayPrice)}</span>
          {product.original_price_usd && product.original_price_usd > displayPrice && (
            <span className="text-base text-[#9b968d] line-through">{formatUsd(product.original_price_usd)}</span>
          )}
        </div>
        <p className="mt-2 flex items-center gap-2 text-xs text-[#45484f]">
          <span className={`w-2 h-2 rounded-full ${purchasable ? "bg-[#3c8a5f]" : "bg-[#b4ada1]"}`} />
          {purchasable ? "In stock, ready to reserve" : "Currently unavailable"}
          {!pricesConfirmed && <span className="text-[#7c7a74]">· Final price confirmed on your invoice</span>}
        </p>

        {keySpecs.length > 0 && (
          <dl className="grid grid-cols-2 gap-px bg-[#e4ddd0] border border-[#e4ddd0] mt-7">
            {keySpecs.map((s) => (
              <div key={s.k} className="bg-[#fbf9f5] px-4 py-3">
                <dt className="text-[10px] tracking-[0.18em] uppercase text-[#7c7a74]">{s.k}</dt>
                <dd className="text-sm text-[#0e1014] mt-0.5 line-clamp-1">{s.v}</dd>
              </div>
            ))}
          </dl>
        )}

        {hasOptions && (
          <div className="mt-7">
            <label htmlFor="variant" className="field-label">
              Option
            </label>
            <select
              id="variant"
              value={selectedVarIdx}
              onChange={(e) => setSelectedVarIdx(Number(e.target.value))}
              className="field-input cursor-pointer"
            >
              {variantList.slice(0, 40).map((v, i) => (
                <option key={`${v.label}-${i}`} value={i} disabled={!v.available}>
                  {v.label} — {formatUsd(v.price)}
                  {v.available ? "" : " (unavailable)"}
                </option>
              ))}
            </select>
          </div>
        )}

        <div className="mt-7 flex gap-3">
          <div className="inline-flex items-center border border-[#0e1014]">
            <button type="button" onClick={() => setQty((q) => Math.max(1, q - 1))} className="px-3.5 h-full hover:bg-[#f3eee5] cursor-pointer" aria-label="Decrease quantity">
              <Minus className="w-3.5 h-3.5" />
            </button>
            <span className="w-8 text-center text-sm" aria-live="polite">{qty}</span>
            <button type="button" onClick={() => setQty((q) => Math.min(20, q + 1))} className="px-3.5 h-full hover:bg-[#f3eee5] cursor-pointer" aria-label="Increase quantity">
              <Plus className="w-3.5 h-3.5" />
            </button>
          </div>
          <button type="button" disabled={!purchasable} onClick={() => add(true)} className="btn btn-dark flex-1 !py-[1.15rem]">
            {purchasable ? "Add to Bag" : "Unavailable"}
          </button>
        </div>
        {purchasable && (
          <button
            type="button"
            onClick={() => {
              add(false);
              router.push("/checkout/");
            }}
            className="btn btn-outline w-full mt-3"
          >
            Buy Now
          </button>
        )}
        <Link href="/contact/" className="mt-4 flex items-center justify-center gap-2 text-[11px] tracking-[0.18em] uppercase text-[#0e1014] hover:text-[#8c6e3b]">
          <Mail className="w-3.5 h-3.5" /> Ask a pearl specialist
        </Link>

        <ul className="mt-8 border-t border-[#e4ddd0] pt-6 space-y-3.5 text-[13px] text-[#45484f]">
          <li className="flex gap-3"><Gem className="w-4 h-4 text-[#8c6e3b] shrink-0 mt-0.5" /> Pearl type, size, grade and metal disclosed in full</li>
          <li className="flex gap-3"><ShieldCheck className="w-4 h-4 text-[#8c6e3b] shrink-0 mt-0.5" /> No payment taken online. Secure payment is arranged with your invoice.</li>
          <li className="flex gap-3"><RotateCcw className="w-4 h-4 text-[#8c6e3b] shrink-0 mt-0.5" /> 30-day returns on every piece</li>
          <li className="flex gap-3"><Truck className="w-4 h-4 text-[#8c6e3b] shrink-0 mt-0.5" /> Free insured shipping worldwide, with CITES and customs guidance</li>
        </ul>

        <div className="mt-8 border-t border-[#e4ddd0]">
          <details className="accordion-item">
            <summary className="!text-lg">How ordering &amp; payment work</summary>
            <div className="accordion-body !text-sm">
              Place your order request at checkout. Your piece is reserved immediately and nothing is charged. Within one
              business day we email your invoice with the payment details for the payment method you chose at checkout. Your
              pearls are dispatched once payment clears.
            </div>
          </details>
          <details className="accordion-item">
            <summary className="!text-lg">Free shipping &amp; 30-day returns</summary>
            <div className="accordion-body !text-sm">
              Shipping is free and fully insured, worldwide. Any import duties for your country are confirmed on your invoice
              before you pay. If the piece is not right, you can return it within 30 days of delivery. See{" "}
              <Link href="/shipping-and-returns/" className="underline underline-offset-2">shipping &amp; returns</Link> and our{" "}
              <Link href="/guides/pearl-import-permits-cites-and-customs/" className="underline underline-offset-2">international delivery &amp; CITES guide</Link>.
            </div>
          </details>
          <details className="accordion-item">
            <summary className="!text-lg">Pearl care</summary>
            <div className="accordion-body !text-sm">
              Put pearls on last, after perfume and hairspray. Wipe with a soft, damp cloth after wearing and store them flat
              in a breathable pouch. Never use ultrasonic cleaners.
            </div>
          </details>
        </div>
      </div>
    </div>
  );
}
