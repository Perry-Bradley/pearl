"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

/**
 * Scroll-reveal for the storefront. Sections and product cards fade up gently as they enter
 * the screen. Content is only hidden once this script has tagged it, so the HTML that search
 * engines and no-JS visitors receive is always fully visible. Respects "reduce motion".
 */
const TARGETS = [
  "main section:not(:first-child):not([data-no-reveal]) > div > h2",
  "main section:not(:first-child):not([data-no-reveal]) > div > div > h2",
  "main section:not(:first-child):not([data-no-reveal]) .eyebrow",
  "main article",
  "main figure",
  "main [data-reveal]",
  "main section:not(:first-child) .grid > a",
  "main section:not(:first-child) img.reveal-img",
].join(",");

export function Motion() {
  const pathname = usePathname();

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const vh = window.innerHeight;
    const els = Array.from(document.querySelectorAll<HTMLElement>(TARGETS)).filter(
      (el) => !el.dataset.revealDone && el.getBoundingClientRect().top > vh * 0.92,
    );
    if (!els.length) return;

    // stagger siblings in the same grid row
    const counts = new Map<Element | null, number>();
    for (const el of els) {
      const n = counts.get(el.parentElement) || 0;
      counts.set(el.parentElement, n + 1);
      el.style.setProperty("--reveal-delay", `${(n % 4) * 90}ms`);
      el.classList.add("reveal");
    }

    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting) continue;
          const el = e.target as HTMLElement;
          el.classList.add("is-visible");
          el.dataset.revealDone = "1";
          io.unobserve(el);
        }
      },
      { rootMargin: "0px 0px -6% 0px", threshold: 0.01 },
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [pathname]);

  return null;
}
