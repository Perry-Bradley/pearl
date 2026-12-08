import Link from "next/link";
import { publicValue } from "@/lib/format";
import { enabledPaymentMethods } from "@/lib/payments";
import type { BuyingGuide, CategoryMeta, SiteSettings } from "@/lib/types";
import { Wordmark } from "./SiteHeader";

function socialLabel(url: string): string {
  const host = url.replace(/^https?:\/\/(www\.)?/, "").split("/")[0];
  const name = host.split(".")[0];
  return name.charAt(0).toUpperCase() + name.slice(1);
}

export function SiteFooter({
  settings,
  pearlCategories,
  jewelryCategories,
  guides,
}: {
  settings: SiteSettings;
  pearlCategories: CategoryMeta[];
  jewelryCategories: CategoryMeta[];
  guides: BuyingGuide[];
}) {
  const email = publicValue(settings.business_email);
  const phone = publicValue(settings.business_phone);
  const address = publicValue(settings.business_address);
  const hours = publicValue(settings.business_hours);
  const payLine = enabledPaymentMethods(settings)
    .filter((m) => m.kind !== "other")
    .map((m) => m.label)
    .join(" · ");
  const guide = (slug: string) => guides.find((g) => g.slug === slug);
  const careLinks = [
    { href: "/contact/", label: "Contact the Concierge" },
    { href: "/faq/", label: "Frequently Asked Questions" },
    { href: "/shipping-and-returns/", label: "Shipping & 30-Day Returns" },
    guide("pearl-import-permits-cites-and-customs") && { href: "/guides/pearl-import-permits-cites-and-customs/", label: "International Delivery & CITES" },
    guide("pearl-size-and-length-guide") && { href: "/guides/pearl-size-and-length-guide/", label: "Size & Length Guide" },
    guide("pearl-care-cleaning-and-restringing") && { href: "/guides/pearl-care-cleaning-and-restringing/", label: "Pearl Care & Restringing" },
    { href: "/guides/", label: "All Buying Guides" },
    { href: "/about/", label: "Our Story" },
  ].filter(Boolean) as { href: string; label: string }[];

  const heading = "text-[10.5px] font-semibold tracking-[0.24em] uppercase text-[#d8bf8f] mb-5";
  const link = "text-[13.5px] text-[#bdb6a9] hover:text-white transition-colors";

  return (
    <footer className="bg-[#0e1014] text-[#d7d0c3]">
      {/* Concierge band */}
      <div className="border-b border-white/10">
        <div className="container-lux py-12 flex flex-col lg:flex-row items-center justify-between gap-6 text-center lg:text-left">
          <div>
            <p className="font-serif text-3xl text-white">Personal advice from a pearl specialist</p>
            <p className="text-sm text-[#a59e91] mt-2">Help with sizing, matching, gifting and significant purchases.</p>
          </div>
          <div className="flex flex-wrap justify-center gap-3">
            {email && (
              <a href={`mailto:${email}`} className="btn btn-outline-light">
                Email {email}
              </a>
            )}
            <Link href="/contact/" className="btn btn-gold">Contact Concierge</Link>
          </div>
        </div>
      </div>

      <div className="container-lux py-16 grid grid-cols-2 lg:grid-cols-12 gap-10">
        <div className="col-span-2 lg:col-span-4 lg:pr-10">
          <Link href="/" aria-label="Pearl Reserves home" className="inline-block mb-6">
            <Wordmark light />
          </Link>
          <p className="text-[13.5px] text-[#a59e91] leading-relaxed mb-6 max-w-sm">
            Fine saltwater and freshwater cultured pearl jewelry: Akoya, Tahitian, White &amp; Golden South Sea, Edison,
            Baroque, Mabe and loose pearls, each graded and fully documented.
          </p>
          {(phone || address || hours) && (
            <address className="not-italic text-[13px] text-[#a59e91] space-y-1.5">
              {address && <p>{address}</p>}
              {phone && (
                <p>
                  <a href={`tel:${phone}`} className="hover:text-white">{phone}</a>
                </p>
              )}
              {hours && <p>{hours}</p>}
            </address>
          )}
          {settings.same_as?.length > 0 && (
            <ul className="flex flex-wrap gap-5 mt-6">
              {settings.same_as.map((u) => (
                <li key={u}>
                  <a href={u} rel="noopener me" target="_blank" className="text-[11px] tracking-[0.18em] uppercase text-[#d8bf8f] hover:text-white">
                    {socialLabel(u)}
                  </a>
                </li>
              ))}
            </ul>
          )}
        </div>

        <nav className="lg:col-span-3" aria-label="Pearl collections">
          <h2 className={heading}>Shop by Pearl</h2>
          <ul className="space-y-2.5">
            {pearlCategories.map((c) => (
              <li key={c.slug}>
                <Link href={`/collections/${c.slug}/`} className={link}>{c.name}</Link>
              </li>
            ))}
          </ul>
        </nav>

        <nav className="lg:col-span-2" aria-label="Jewelry categories">
          <h2 className={heading}>Jewelry</h2>
          <ul className="space-y-2.5">
            {jewelryCategories.map((jc) => (
              <li key={jc.slug}>
                <Link href={`/jewelry/${jc.slug}/`} className={link}>{jc.short_name}</Link>
              </li>
            ))}
          </ul>
        </nav>

        <nav className="col-span-2 lg:col-span-3" aria-label="Client care">
          <h2 className={heading}>Client Care</h2>
          <ul className="space-y-2.5">
            {careLinks.map((l) => (
              <li key={l.href}>
                <Link href={l.href} className={link}>{l.label}</Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>

      <div className="border-t border-white/10">
        <div className="container-lux py-6 flex flex-col md:flex-row justify-between items-center gap-3 text-[11.5px] text-[#8f897e]">
          <span>&copy; {new Date().getFullYear()} Pearl Reserves. All rights reserved.</span>
          <span className="tracking-[0.04em] text-center max-w-xl">
            {payLine ? `${payLine}. ` : ""}Payment details are sent by email.
          </span>
          <div className="flex gap-5">
            <a href="/sitemap.xml" className="hover:text-white">Sitemap</a>
            <a href="/rss.xml" className="hover:text-white">RSS</a>
          </div>
        </div>
      </div>
    </footer>
  );
}
