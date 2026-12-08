import Link from "next/link";
import Script from "next/script";
import { Gem, RotateCcw, ShieldCheck, Truck } from "lucide-react";
import { Stars } from "./Stars";

/**
 * Trust section. Shows the real average rating from approved reviews (nothing when there are
 * none), the store guarantees, and the official Trustpilot TrustBox once the business ID is set
 * in Admin → Site Settings. No rating is ever invented.
 */
export function TrustBand({
  rating,
  trustpilotUrl,
  trustpilotBusinessId,
  domain,
}: {
  rating: { avg: number; count: number };
  trustpilotUrl?: string;
  trustpilotBusinessId?: string;
  domain: string;
}) {
  const promises = [
    { icon: Truck, title: "Free insured shipping", body: "Worldwide, tracked, fully insured." },
    { icon: RotateCcw, title: "30-day returns", body: "Not right? Return it within 30 days." },
    { icon: Gem, title: "Graded & documented", body: "Size, grade and metal disclosed in full." },
    { icon: ShieldCheck, title: "Secure ordering", body: "No card details ever entered online." },
  ];
  return (
    <section className="bg-[#fbf9f5] border-y border-[#e4ddd0] py-16 lg:py-20">
      <div className="container-lux grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16 items-center">
        <div className="lg:col-span-4 text-center lg:text-left" data-reveal>
          <p className="eyebrow mb-3">Why Clients Trust Us</p>
          {rating.count > 0 ? (
            <>
              <div className="flex items-baseline gap-3 justify-center lg:justify-start">
                <span className="font-serif text-6xl text-[#0e1014] leading-none">{rating.avg.toFixed(1)}</span>
                <span className="text-sm text-[#7c7a74]">out of 5</span>
              </div>
              <div className="mt-3 flex justify-center lg:justify-start">
                <Stars value={rating.avg} size={18} />
              </div>
              <p className="text-sm text-[#5d5c57] mt-3">
                Based on {rating.count} verified client review{rating.count === 1 ? "" : "s"}
              </p>
            </>
          ) : (
            <h2 className="display-title text-4xl sm:text-5xl">The Pearl Reserves promise</h2>
          )}
          {trustpilotBusinessId ? (
            <div className="mt-6">
              <Script src="https://widget.trustpilot.com/bootstrap/v5/tp.widget.bootstrap.min.js" strategy="lazyOnload" />
              <div
                className="trustpilot-widget"
                data-locale="en-US"
                data-template-id="5419b6a8b0d04a076446a9ad"
                data-businessunit-id={trustpilotBusinessId}
                data-style-height="24px"
                data-style-width="100%"
                data-theme="light"
              >
                <a href={trustpilotUrl || `https://www.trustpilot.com/review/${domain}`} target="_blank" rel="noopener">
                  Trustpilot
                </a>
              </div>
            </div>
          ) : trustpilotUrl ? (
            <a href={trustpilotUrl} target="_blank" rel="noopener" className="inline-block mt-6 text-[11px] tracking-[0.18em] uppercase text-[#0e1014] border-b border-[#0e1014] pb-1 hover:text-[#8c6e3b] hover:border-[#8c6e3b]">
              Read our reviews on Trustpilot
            </a>
          ) : null}
        </div>
        <ul className="lg:col-span-8 grid grid-cols-2 gap-px bg-[#e4ddd0] border border-[#e4ddd0]">
          {promises.map(({ icon: Icon, title, body }) => (
            <li key={title} className="bg-[#fbf9f5] p-6 sm:p-8 group" data-reveal>
              <Icon className="w-6 h-6 text-[#8c6e3b] transition-transform duration-500 group-hover:-translate-y-0.5" strokeWidth={1.3} />
              <p className="font-serif text-xl sm:text-2xl text-[#0e1014] mt-4">{title}</p>
              <p className="text-[13px] text-[#5d5c57] mt-1.5 leading-relaxed">{body}</p>
            </li>
          ))}
        </ul>
      </div>
      <div className="container-lux mt-8 text-center">
        <Link href="/shipping-and-returns/" className="text-[11px] tracking-[0.18em] uppercase text-[#7c7a74] hover:text-[#0e1014]">
          Shipping &amp; returns details →
        </Link>
      </div>
    </section>
  );
}
