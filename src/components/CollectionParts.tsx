import Link from "next/link";
import type { BuyingGuide, Product } from "@/lib/types";

/** Picks an editorial (lifestyle / non-square) image for a set of products, falling back to a packshot. */
export function pickEditorialImage(products: Product[]): { src: string; alt: string } | null {
  for (const p of products) {
    const im = p.images.find((i, idx) => idx > 0 && i.h > i.w * 1.15 && i.w >= 900);
    if (im) return { src: im.src, alt: p.title };
  }
  const first = products.find((p) => p.images.length > 0);
  return first ? { src: first.images[0].src, alt: first.title } : null;
}

export function CollectionHero({
  crumbs,
  eyebrow,
  title,
  intro,
  note,
  count,
  image,
}: {
  crumbs: { name: string; href?: string }[];
  eyebrow: string;
  title: string;
  intro: string;
  note?: string;
  count: number;
  image: { src: string; alt: string } | null;
}) {
  return (
    <section className="bg-[#f3eee5] border-b border-[#e4ddd0]">
      <div className="container-lux grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
        <div className={`${image ? "lg:col-span-7" : "lg:col-span-12"} py-12 lg:py-20`}>
          <nav className="text-[11px] tracking-[0.08em] text-[#7c7a74] mb-8" aria-label="Breadcrumb">
            <ol className="flex flex-wrap gap-x-2">
              {crumbs.map((c, i) => (
                <li key={c.name} className="flex gap-x-2">
                  {i > 0 && <span aria-hidden="true">/</span>}
                  {c.href ? (
                    <Link href={c.href} className="hover:text-[#0e1014]">{c.name}</Link>
                  ) : (
                    <span className="text-[#0e1014]" aria-current="page">{c.name}</span>
                  )}
                </li>
              ))}
            </ol>
          </nav>
          <p className="eyebrow mb-4">{eyebrow} · {count} pieces</p>
          <h1 className="display-title text-4xl sm:text-5xl lg:text-[60px] mb-6">{title}</h1>
          <p className="text-[15px] sm:text-base text-[#45484f] leading-[1.8] max-w-2xl">{intro}</p>
          {note && (
            <p className="text-sm text-[#5d5c57] max-w-2xl mt-6 pl-5 border-l border-[#b5945b] leading-relaxed">
              <span className="eyebrow block mb-1">Specialist note</span>
              {note}
            </p>
          )}
        </div>
        {image && (
          <div className="hidden lg:block lg:col-span-5 self-stretch relative min-h-[460px]">
            <img
              src={image.src}
              alt={image.alt}
              fetchPriority="high"
              decoding="async"
              className="absolute inset-0 w-full h-full object-cover"
            />
          </div>
        )}
      </div>
    </section>
  );
}

export function FaqAccordion({ title, faqs }: { title: string; faqs: { q: string; a: string }[] }) {
  if (faqs.length === 0) return null;
  return (
    <section className="bg-white border-t border-[#e4ddd0] py-20">
      <div className="container-lux grid grid-cols-1 lg:grid-cols-12 gap-10">
        <div className="lg:col-span-4">
          <p className="eyebrow mb-3">Client Care</p>
          <h2 className="display-title text-3xl sm:text-4xl">{title}</h2>
        </div>
        <div className="lg:col-span-8 border-t border-[#e4ddd0]">
          {faqs.map((f, i) => (
            <details key={f.q} className="accordion-item" open={i === 0}>
              <summary>
                <h3 className="font-normal">{f.q}</h3>
              </summary>
              <div className="accordion-body">{f.a}</div>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

export function GuideLinks({ title, guides }: { title: string; guides: BuyingGuide[] }) {
  if (guides.length === 0) return null;
  return (
    <section className="container-lux py-20">
      <p className="eyebrow mb-2">The Pearl Journal</p>
      <h2 className="display-title text-3xl sm:text-4xl mb-10">{title}</h2>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-px bg-[#e4ddd0] border border-[#e4ddd0]">
        {guides.map((g) => (
          <Link key={g.slug} href={`/guides/${g.slug}/`} className="group bg-[#fbf9f5] p-8 hover:bg-white transition-colors flex flex-col">
            <span className="eyebrow">Buying Guide</span>
            <span className="font-serif text-2xl text-[#0e1014] mt-3 mb-3 leading-snug group-hover:text-[#8c6e3b] transition-colors">{g.h1}</span>
            <span className="text-sm text-[#5d5c57] leading-relaxed line-clamp-3">{g.quick_answer}</span>
            <span className="mt-auto pt-6 text-[11px] tracking-[0.18em] uppercase text-[#0e1014]">Read the guide &rarr;</span>
          </Link>
        ))}
      </div>
    </section>
  );
}
