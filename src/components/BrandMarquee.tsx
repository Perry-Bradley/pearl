/**
 * Continuous sliding band under the hero. Shows the brands entered in Admin → Site Settings
 * ("Brands we work with"); until some are entered it shows the pearl origins we source from.
 */
const ORIGINS = [
  "Akoya · Japan",
  "Tahitian · French Polynesia",
  "White South Sea · Australia",
  "Golden South Sea · Philippines",
  "Freshwater · China",
  "Edison · Zhuji",
  "Keshi · South Seas",
  "Mabe · Indonesia",
];

export function BrandMarquee({ brands }: { brands?: string[] }) {
  const real = (brands || []).filter(Boolean);
  const items = real.length ? real : ORIGINS;
  // repeat so the band is always wider than the screen, then duplicate for a seamless loop
  const row = Array.from({ length: Math.ceil(12 / items.length) }, () => items).flat();

  return (
    <section data-no-reveal className="bg-white text-[#0e1014] border-y border-[#e4ddd0] py-8 sm:py-10 overflow-hidden">
      <p className="sr-only">{real.length ? "Brands we work with" : "Pearl origins we source from"}</p>
      <p className="text-center text-[10px] tracking-[0.32em] uppercase text-[#8c6e3b] mb-5">
        {real.length ? "Brands We Work With" : "Sourced From The World's Pearl Waters"}
      </p>
      <div className="marquee" aria-hidden="true">
        {[0, 1].map((copy) => (
          <ul key={copy} className="marquee-row">
            {row.map((name, i) => (
              <li key={`${copy}-${i}`} className="flex items-center gap-10 sm:gap-14 shrink-0">
                <span className="font-serif text-[22px] sm:text-[28px] tracking-[0.04em] whitespace-nowrap text-[#0e1014]">{name}</span>
                <span className="w-1.5 h-1.5 rounded-full bg-[#b5945b] shrink-0" />
              </li>
            ))}
          </ul>
        ))}
      </div>
    </section>
  );
}
