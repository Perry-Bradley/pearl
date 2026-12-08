import Link from "next/link";

export function PageHeader({
  eyebrow,
  title,
  intro,
  crumb,
  centered = false,
}: {
  eyebrow: string;
  title: string;
  intro?: string;
  crumb?: string;
  centered?: boolean;
}) {
  return (
    <section className="bg-[#f3eee5] border-b border-[#e4ddd0]">
      <div className={`container-lux py-14 lg:py-20 ${centered ? "text-center" : ""}`}>
        {crumb && (
          <nav className="text-[11px] tracking-[0.08em] text-[#7c7a74] mb-8" aria-label="Breadcrumb">
            <ol className={`flex gap-x-2 ${centered ? "justify-center" : ""}`}>
              <li><Link href="/" className="hover:text-[#0e1014]">Home</Link></li>
              <li aria-hidden="true">/</li>
              <li className="text-[#0e1014]" aria-current="page">{crumb}</li>
            </ol>
          </nav>
        )}
        <p className="rise eyebrow mb-4">{eyebrow}</p>
        <h1 className={`rise rise-1 display-title text-4xl sm:text-5xl lg:text-6xl max-w-4xl ${centered ? "mx-auto" : ""}`}>{title}</h1>
        {intro && (
          <p className={`rise rise-2 text-[15px] sm:text-base text-[#45484f] leading-[1.8] max-w-2xl mt-6 ${centered ? "mx-auto" : ""}`}>{intro}</p>
        )}
      </div>
    </section>
  );
}
