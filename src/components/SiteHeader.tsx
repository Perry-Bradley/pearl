"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronDown, Menu, Search, ShoppingBag, X } from "lucide-react";
import type { BuyingGuide, CategoryMeta } from "@/lib/types";
import { useBag } from "./BagContext";
import { BagDrawer } from "./BagDrawer";

interface HeaderProps {
  pearlCategories: CategoryMeta[];
  jewelryCategories: CategoryMeta[];
  guides: BuyingGuide[];
  spotlightImage: string;
  spotlightTitle: string;
  spotlightUrl: string;
}

const NAV_LINK =
  "inline-flex items-center gap-1.5 px-4 py-4 text-[11.5px] font-medium tracking-[0.2em] uppercase text-[#0e1014] hover:text-[#8c6e3b] transition-colors";
const PANEL_BASE =
  "transition-all duration-200 absolute left-0 right-0 top-full bg-white border-t border-[#ede7db] shadow-[0_30px_60px_-20px_rgba(14,16,20,0.18)] z-50";
const panelCls = (open: boolean) =>
  `${PANEL_BASE} ${open ? "visible opacity-100 translate-y-0" : "invisible opacity-0 translate-y-1 pointer-events-none"}`;

type MenuKey = "pearls" | "jewelry" | "guides";
const COL_TITLE =
  "text-[10.5px] font-semibold tracking-[0.22em] uppercase text-[#8c6e3b] pb-3 mb-4 border-b border-[#ede7db]";

export function Wordmark({ light = false }: { light?: boolean }) {
  return (
    <span className="flex flex-col items-center leading-none">
      <span
        className={`font-serif text-[19px] sm:text-[26px] tracking-[0.2em] sm:tracking-[0.28em] uppercase font-medium whitespace-nowrap ${
          light ? "text-white" : "text-[#0e1014]"
        }`}
      >
        Pearl Reserves
      </span>
      <span className={`text-[8px] sm:text-[9px] tracking-[0.3em] sm:tracking-[0.42em] uppercase mt-1.5 whitespace-nowrap ${light ? "text-[#d8bf8f]" : "text-[#8c6e3b]"}`}>
        Fine Cultured Pearls
      </span>
    </span>
  );
}

export function SiteHeader({
  pearlCategories,
  jewelryCategories,
  guides,
  spotlightImage,
  spotlightTitle,
  spotlightUrl,
}: HeaderProps) {
  const { totalCount, setDrawerOpen } = useBag();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [mobileSearch, setMobileSearch] = useState(false);
  const [openMenu, setOpenMenu] = useState<MenuKey | null>(null);
  const pathname = usePathname();

  const closeAll = () => {
    setOpenMenu(null);
    setMobileOpen(false);
    setMobileSearch(false);
  };

  // Close every menu whenever the route changes
  useEffect(() => {
    closeAll();
  }, [pathname]);

  // Escape closes any open menu
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeAll();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  /** Clicking any link inside the header closes all menus, even when the link points at the current page. */
  const onHeaderClick = (e: React.MouseEvent) => {
    const link = (e.target as HTMLElement).closest("a");
    if (link) {
      closeAll();
      link.blur();
    }
  };

  const menuProps = (key: MenuKey) => ({
    onMouseEnter: () => setOpenMenu(key),
    onMouseLeave: () => setOpenMenu((m) => (m === key ? null : m)),
    onFocus: () => setOpenMenu(key),
    onBlur: (e: React.FocusEvent<HTMLDivElement>) => {
      if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setOpenMenu((m) => (m === key ? null : m));
    },
  });

  // Lock page scroll behind the mobile menu
  useEffect(() => {
    document.body.style.overflow = mobileOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [mobileOpen]);

  const saltwater = pearlCategories.filter((c) =>
    ["akoya_pearls", "tahitian_pearls", "white_south_sea_pearls", "golden_south_sea_pearls"].includes(c.key)
  );
  const freshwaterAndCollector = pearlCategories.filter((c) =>
    ["freshwater_pearls", "edison_pearls", "baroque_and_keshi_pearls", "mabe_and_specialty_pearls", "loose_pearls_and_strands"].includes(c.key)
  );

  return (
    <>
      {/* Announcement bar */}
      <div className="bg-[#0e1014] text-[#ebe4d7] text-[10.5px] tracking-[0.22em] uppercase text-center py-2.5 px-4">
        <Link href="/shipping-and-returns/" className="hover:text-white transition-colors">
          Free Insured Shipping &nbsp;·&nbsp; 30-Day Returns
        </Link>
        <span className="hidden sm:inline">
          &nbsp;·&nbsp;{" "}
          <Link href="/contact/" className="text-[#d8bf8f] hover:text-white transition-colors">
            Speak With a Pearl Specialist
          </Link>
        </span>
      </div>

      <header onClick={onHeaderClick} className="sticky top-0 z-40 bg-[#fbf9f5]/95 backdrop-blur-md border-b border-[#e4ddd0]">
        {/* Row 1: utilities + centred wordmark */}
        <div className="container-lux h-[72px] lg:h-[84px] grid grid-cols-[1fr_auto_1fr] items-center gap-2">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setMobileOpen(!mobileOpen)}
              className="lg:hidden p-2 -ml-2 text-[#0e1014] cursor-pointer"
              aria-label={mobileOpen ? "Close menu" : "Open menu"}
              aria-expanded={mobileOpen}
            >
              {mobileOpen ? <X className="w-6 h-6" strokeWidth={1.4} /> : <Menu className="w-6 h-6" strokeWidth={1.4} />}
            </button>
            <button
              type="button"
              onClick={() => setMobileSearch(!mobileSearch)}
              className="lg:hidden p-2 text-[#0e1014] cursor-pointer"
              aria-label="Search"
            >
              <Search className="w-5 h-5" strokeWidth={1.4} />
            </button>
            <form
              action="/search/"
              method="get"
              role="search"
              className="hidden lg:flex items-center border-b border-[#cfc6b5] focus-within:border-[#0e1014] transition-colors py-1.5 w-56"
            >
              <Search className="w-4 h-4 text-[#5d5c57] mr-2.5" strokeWidth={1.5} />
              <input
                type="search"
                name="q"
                placeholder="Search pearls, sizes, styles"
                aria-label="Search the pearl catalog"
                className="bg-transparent text-[13px] text-[#0e1014] placeholder-[#8e8b84] outline-none w-full"
              />
            </form>
          </div>

          <Link href="/" className="justify-self-center" aria-label="Pearl Reserves home">
            <Wordmark />
          </Link>

          <div className="flex items-center justify-end gap-1 sm:gap-5">
            <Link
              href="/contact/"
              className="hidden lg:inline text-[11px] tracking-[0.2em] uppercase text-[#0e1014] hover:text-[#8c6e3b] transition-colors"
            >
              Concierge
            </Link>
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="relative p-2 -mr-2 text-[#0e1014] hover:text-[#8c6e3b] transition-colors cursor-pointer inline-flex items-center gap-2"
              aria-label={`Open shopping bag, ${totalCount} item${totalCount === 1 ? "" : "s"}`}
            >
              <ShoppingBag className="w-[22px] h-[22px]" strokeWidth={1.4} />
              <span className="hidden lg:inline text-[11px] tracking-[0.2em] uppercase">Bag</span>
              {totalCount > 0 && (
                <span className="absolute top-0.5 left-6 lg:static min-w-[18px] h-[18px] px-1 rounded-full bg-[#b5945b] text-white text-[10px] font-semibold flex items-center justify-center">
                  {totalCount}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Row 2: primary navigation (desktop) */}
        <nav className="hidden lg:flex justify-center items-center border-t border-[#ede7db]" aria-label="Main navigation">
          {/* PEARLS */}
          <div {...menuProps("pearls")}>
            <Link href="/collections/akoya-pearls/" className={NAV_LINK} aria-expanded={openMenu === "pearls"}>
              Pearls <ChevronDown className="w-3 h-3 opacity-60" />
            </Link>
            <div className={panelCls(openMenu === "pearls")}>
              <div className="container-lux py-10 grid grid-cols-12 gap-10">
                <div className="col-span-3">
                  <p className={COL_TITLE}>Saltwater Pearls</p>
                  <ul className="space-y-3">
                    {saltwater.map((c) => (
                      <li key={c.slug}>
                        <Link href={`/collections/${c.slug}/`} className="text-[14px] text-[#16181c] hover:text-[#8c6e3b] transition-colors">
                          {c.name}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="col-span-3">
                  <p className={COL_TITLE}>Freshwater &amp; Collector</p>
                  <ul className="space-y-3">
                    {freshwaterAndCollector.map((c) => (
                      <li key={c.slug}>
                        <Link href={`/collections/${c.slug}/`} className="text-[14px] text-[#16181c] hover:text-[#8c6e3b] transition-colors">
                          {c.name}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="col-span-3">
                  <p className={COL_TITLE}>Essential Reading</p>
                  <ul className="space-y-3">
                    {guides.slice(0, 5).map((g) => (
                      <li key={g.slug}>
                        <Link href={`/guides/${g.slug}/`} className="text-[13.5px] text-[#45484f] hover:text-[#8c6e3b] line-clamp-1 transition-colors">
                          {g.h1}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="col-span-3">
                  <Link href={spotlightUrl} className="block group/spot">
                    <div className="aspect-[4/3] overflow-hidden bg-[#f6f3ec] mb-3">
                      <img
                        src={spotlightImage}
                        alt={spotlightTitle}
                        width={320}
                        height={240}
                        loading="lazy"
                        className="w-full h-full object-cover group-hover/spot:scale-105 transition-transform duration-700"
                      />
                    </div>
                    <p className="eyebrow mb-1">Spotlight</p>
                    <p className="font-serif text-[17px] text-[#0e1014] leading-snug line-clamp-2 group-hover/spot:text-[#8c6e3b]">
                      {spotlightTitle}
                    </p>
                  </Link>
                </div>
              </div>
            </div>
          </div>

          {/* JEWELRY */}
          <div {...menuProps("jewelry")}>
            <Link href="/jewelry/necklaces-and-strands/" className={NAV_LINK} aria-expanded={openMenu === "jewelry"}>
              Jewelry <ChevronDown className="w-3 h-3 opacity-60" />
            </Link>
            <div className={panelCls(openMenu === "jewelry")}>
              <div className="container-lux py-10 grid grid-cols-12 gap-10">
                <div className="col-span-3">
                  <p className={COL_TITLE}>Signature Pieces</p>
                  <ul className="space-y-3">
                    {jewelryCategories.slice(0, 4).map((jc) => (
                      <li key={jc.slug}>
                        <Link href={`/jewelry/${jc.slug}/`} className="text-[14px] text-[#16181c] hover:text-[#8c6e3b] transition-colors">
                          {jc.name}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="col-span-3">
                  <p className={COL_TITLE}>Pendants, Sets &amp; More</p>
                  <ul className="space-y-3">
                    {jewelryCategories.slice(4).map((jc) => (
                      <li key={jc.slug}>
                        <Link href={`/jewelry/${jc.slug}/`} className="text-[14px] text-[#16181c] hover:text-[#8c6e3b] transition-colors">
                          {jc.name}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="col-span-6 grid grid-cols-2 gap-6">
                  <Link href="/jewelry/necklaces-and-strands/" className="group/tile relative block overflow-hidden aspect-[4/3]">
                    <img src="/brand/editorial-multicolor-strand.webp" alt="Multicolor pearl strand necklace worn" loading="lazy" className="absolute inset-0 w-full h-full object-cover object-top group-hover/tile:scale-105 transition-transform duration-700" />
                    <span className="absolute inset-0 bg-gradient-to-t from-black/55 to-transparent" />
                    <span className="absolute bottom-4 left-5 text-white font-serif text-xl">Pearl Necklaces</span>
                  </Link>
                  <Link href="/guides/pearl-size-and-length-guide/" className="bg-[#f3eee5] text-[#0e1014] p-7 flex flex-col justify-between hover:bg-[#ede5d6] transition-colors">
                    <span>
                      <span className="eyebrow block mb-3">Sizing Guide</span>
                      <span className="font-serif text-2xl leading-snug block">Find your perfect length &amp; millimetre size</span>
                    </span>
                    <span className="text-[11px] tracking-[0.2em] uppercase text-[#8c6e3b]">Open size chart &rarr;</span>
                  </Link>
                </div>
              </div>
            </div>
          </div>

          {/* GUIDES */}
          <div {...menuProps("guides")}>
            <Link href="/guides/" className={NAV_LINK} aria-expanded={openMenu === "guides"}>
              Pearl Guides <ChevronDown className="w-3 h-3 opacity-60" />
            </Link>
            <div className={panelCls(openMenu === "guides")}>
              <div className="container-lux py-10 grid grid-cols-12 gap-10">
                <div className="col-span-4">
                  <p className={COL_TITLE}>Pricing &amp; Comparisons</p>
                  <ul className="space-y-3">
                    {guides.slice(0, 5).map((g) => (
                      <li key={g.slug}>
                        <Link href={`/guides/${g.slug}/`} className="text-[14px] text-[#16181c] hover:text-[#8c6e3b] transition-colors">
                          {g.h1}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="col-span-4">
                  <p className={COL_TITLE}>Grading, Authenticity &amp; Care</p>
                  <ul className="space-y-3">
                    {guides.slice(5).map((g) => (
                      <li key={g.slug}>
                        <Link href={`/guides/${g.slug}/`} className="text-[14px] text-[#16181c] hover:text-[#8c6e3b] transition-colors">
                          {g.h1}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
                <Link href="/guides/" className="col-span-4 group/tile relative block overflow-hidden aspect-[16/10]">
                  <img src="/brand/loose-tahitian-pearls.webp" alt="Loose Tahitian pearls showing natural overtones" loading="lazy" className="absolute inset-0 w-full h-full object-cover group-hover/tile:scale-105 transition-transform duration-700" />
                  <span className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
                  <span className="absolute bottom-5 left-6 right-6 text-white">
                    <span className="eyebrow !text-[#d8bf8f] block mb-1">The Pearl Journal</span>
                    <span className="font-serif text-2xl">All buying guides &rarr;</span>
                  </span>
                </Link>
              </div>
            </div>
          </div>

          <Link href="/collections/loose-pearls-and-strands/" className={NAV_LINK}>
            Loose Pearls
          </Link>
          <Link href="/about/" className={NAV_LINK}>
            Our Story
          </Link>
          <Link href="/faq/" className={NAV_LINK}>
            Client Care
          </Link>
        </nav>

        {/* Mobile search */}
        {mobileSearch && (
          <form action="/search/" method="get" role="search" className="lg:hidden container-lux pb-4 flex gap-2">
            <input
              type="search"
              name="q"
              autoFocus
              placeholder="Search pearls, sizes, styles"
              aria-label="Search the pearl catalog"
              className="field-input"
            />
            <button type="submit" className="btn btn-dark !px-5">
              Go
            </button>
          </form>
        )}

        {/* Mobile menu */}
        {mobileOpen && (
          <div className="lg:hidden absolute inset-x-0 top-full h-[calc(100dvh-72px)] bg-[#fbf9f5] border-t border-[#e4ddd0] overflow-y-auto">
            <div className="container-lux py-6 space-y-8">
              <div>
                <p className="eyebrow mb-3">Shop by Pearl</p>
                <ul className="divide-y divide-[#ede7db] border-y border-[#ede7db]">
                  {pearlCategories.map((c) => (
                    <li key={c.slug}>
                      <Link href={`/collections/${c.slug}/`} className="flex justify-between py-3.5 font-serif text-xl text-[#0e1014]">
                        {c.name} <span className="text-[#b5945b]">&rsaquo;</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
              <div>
                <p className="eyebrow mb-3">Shop by Jewelry</p>
                <ul className="grid grid-cols-2 gap-x-4 gap-y-3">
                  {jewelryCategories.map((jc) => (
                    <li key={jc.slug}>
                      <Link href={`/jewelry/${jc.slug}/`} className="text-[15px] text-[#0e1014]">
                        {jc.short_name}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="grid grid-cols-2 gap-3 pt-6 border-t border-[#e4ddd0] text-[12px] tracking-[0.16em] uppercase">
                <Link href="/guides/">Pearl Guides</Link>
                <Link href="/about/">Our Story</Link>
                <Link href="/faq/">Client Care</Link>
                <Link href="/contact/">Contact</Link>
                <Link href="/cart/">Shopping Bag ({totalCount})</Link>
              </div>
            </div>
          </div>
        )}
      </header>
      <BagDrawer />
    </>
  );
}
