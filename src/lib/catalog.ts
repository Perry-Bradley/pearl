import { formatUsd } from "./format";
import type { CategoryMeta, Product } from "./types";

/** A "pearl type × jewelry style" landing page, e.g. /collections/akoya-pearls/earrings/ */
export interface StyleCombo {
  pearl: CategoryMeta;
  jewelry: CategoryMeta;
  products: Product[];
  name: string;
  path: string;
  facts: ComboFacts;
}

export interface ComboFacts {
  count: number;
  inStock: number;
  minPrice: number;
  maxPrice: number;
  sizeRange: string | null;
  metals: string[];
  colors: string[];
  grades: string[];
}

export const MIN_COMBO_PRODUCTS = 4;

/** "Akoya Pearls" → "Akoya Pearl"; "Baroque & Keshi Pearls" → "Baroque & Keshi Pearl" */
export function pearlSingular(cat: CategoryMeta): string {
  return cat.name.replace(/\s*Pearls\b/, " Pearl").replace(/\s+/g, " ").trim();
}

function topValues(values: string[], n: number): string[] {
  const counts = new Map<string, { label: string; c: number }>();
  for (const raw of values) {
    const v = raw.trim();
    if (!v || v.length > 40) continue;
    const key = v.toLowerCase();
    const cur = counts.get(key);
    counts.set(key, { label: cur?.label || v, c: (cur?.c || 0) + 1 });
  }
  return [...counts.values()].sort((a, b) => b.c - a.c).slice(0, n).map((x) => x.label);
}

export function computeFacts(products: Product[]): ComboFacts {
  const prices = products.map((p) => p.price_usd).filter((n) => n > 0);
  const mm: number[] = [];
  for (const p of products) {
    for (const m of (p.pearl_size || "").matchAll(/(\d+(?:\.\d+)?)/g)) {
      const n = Number(m[1]);
      if (n >= 2 && n <= 22) mm.push(n);
    }
  }
  const lo = mm.length ? Math.min(...mm) : null;
  const hi = mm.length ? Math.max(...mm) : null;
  return {
    count: products.length,
    inStock: products.filter((p) => p.in_stock).length,
    minPrice: prices.length ? Math.min(...prices) : 0,
    maxPrice: prices.length ? Math.max(...prices) : 0,
    sizeRange: lo !== null && hi !== null ? (lo === hi ? `${lo}mm` : `${lo}–${hi}mm`) : null,
    metals: topValues(products.map((p) => p.metal_type), 3),
    colors: topValues(products.map((p) => p.pearl_color), 4),
    grades: topValues(products.map((p) => p.pearl_quality), 3),
  };
}

export function buildStyleCombos(
  cats: { pearl_categories: CategoryMeta[]; jewelry_categories: CategoryMeta[] },
  products: Product[]
): StyleCombo[] {
  const out: StyleCombo[] = [];
  for (const pearl of cats.pearl_categories) {
    const inPearl = products.filter((p) => p.pearl_category === pearl.key);
    for (const jewelry of cats.jewelry_categories) {
      const list = inPearl.filter((p) => p.jewelry_category === jewelry.key);
      // Skip thin pages, and combos that would duplicate the whole pearl collection
      if (list.length < MIN_COMBO_PRODUCTS || list.length === inPearl.length) continue;
      out.push({
        pearl,
        jewelry,
        products: list,
        name: `${pearlSingular(pearl)} ${jewelry.short_name}`,
        path: `/collections/${pearl.slug}/${jewelry.slug}/`,
        facts: computeFacts(list),
      });
    }
  }
  return out;
}

export function comboIntro(c: StyleCombo): string {
  const f = c.facts;
  const parts = [
    `Our ${c.name.toLowerCase()} collection brings together ${f.count} pieces`,
    f.sizeRange ? `with pearls from ${f.sizeRange}` : "",
    f.metals.length ? `set in ${joinList(f.metals.map((m) => m.toLowerCase()))}` : "",
  ].filter(Boolean);
  let text = parts.join(" ") + ".";
  if (f.colors.length) text += ` Colors include ${joinList(f.colors.map((x) => x.toLowerCase()))}.`;
  if (f.minPrice) text += ` Prices start at ${formatUsd(f.minPrice, { cents: false })}.`;
  text += " Every piece lists its pearl size, grade, luster and metal, so you can compare like for like.";
  return text;
}

export function comboFaqs(c: StyleCombo): { q: string; a: string }[] {
  const f = c.facts;
  const lower = c.name.toLowerCase();
  const faqs: { q: string; a: string }[] = [];
  if (f.minPrice) {
    faqs.push({
      q: `How much do ${lower} cost?`,
      a: `${c.name} in our collection range from ${formatUsd(f.minPrice, { cents: false })} to ${formatUsd(f.maxPrice, { cents: false })}. Price depends mainly on pearl size, quality grade, luster and the setting metal. Larger, higher-grade pearls cost more.`,
    });
  }
  if (f.sizeRange) {
    faqs.push({
      q: `What pearl sizes are available in ${lower}?`,
      a: `Our ${lower} use pearls from ${f.sizeRange}. Each product page lists the exact millimetre size. See our pearl size guide to choose the right proportion for you.`,
    });
  }
  if (f.metals.length) {
    faqs.push({
      q: `What metals are ${lower} set in?`,
      a: `The most common settings in this collection are ${joinList(f.metals)}. The exact metal and karat are listed on every product page.`,
    });
  }
  faqs.push({
    q: `How do I pay for ${lower}?`,
    a: "Add your piece to the bag and choose your preferred payment method at checkout. No payment is taken online. We email your invoice with the payment details within one business day, and your piece is reserved meanwhile.",
  });
  return faqs;
}

export function joinList(items: string[]): string {
  if (items.length <= 1) return items.join("");
  return `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`;
}
