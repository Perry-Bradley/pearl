/** 640 px WebP version of a product image, made by scripts/optimize_images.mjs. */
export function thumbSrc(src: string): string {
  return src.endsWith(".webp") ? src.replace(/\.webp$/, "-640.webp") : src;
}

/** srcset pairing the 640 px version with the full (max 1600 px) image. */
export function imgSrcSet(src: string, w?: number): string | undefined {
  return src.endsWith(".webp") ? `${thumbSrc(src)} 640w, ${src} ${w || 1600}w` : undefined;
}

export function formatUsd(value: number, opts: { cents?: boolean } = {}): string {
  const cents = opts.cents ?? true;
  return (
    "$" +
    value.toLocaleString("en-US", {
      minimumFractionDigits: cents ? 2 : 0,
      maximumFractionDigits: cents ? 2 : 0,
    })
  );
}

/** True for unset settings or admin placeholders such as "[CONFIRM CLIENT PHONE]". */
export function isPlaceholder(value: string | undefined | null): boolean {
  const v = (value || "").trim();
  return !v || v.startsWith("[") || /CONFIRM/i.test(v);
}

/** Returns the value only when it is real, customer-facing data. */
export function publicValue(value: string | undefined | null): string | undefined {
  return isPlaceholder(value) ? undefined : (value as string).trim();
}

export const PEARL_SHORT_LABELS: Record<string, string> = {
  akoya_pearls: "Japanese Akoya",
  freshwater_pearls: "Freshwater",
  tahitian_pearls: "Tahitian",
  white_south_sea_pearls: "White South Sea",
  golden_south_sea_pearls: "Golden South Sea",
  edison_pearls: "Edison",
  baroque_and_keshi_pearls: "Baroque & Keshi",
  mabe_and_specialty_pearls: "Mabe & Specialty",
  loose_pearls_and_strands: "Loose Pearl",
};

export const JEWELRY_LABELS: Record<string, string> = {
  necklaces_and_strands: "Necklaces & Strands",
  earrings: "Earrings",
  bracelets: "Bracelets",
  rings: "Rings",
  pendants: "Pendants",
  sets: "Sets",
  brooches_and_pins: "Brooches & Pins",
  loose_pearls: "Loose Pearls",
  other_accessories: "Specialty",
};
