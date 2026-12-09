import type { Metadata } from "next";
import { publicValue } from "./format";
import type { SiteSettings } from "./types";
import { returnPolicyJsonLd } from "./policies";

export const BRAND = "Pearl Reserves";

export function buildMetadata(opts: {
  settings: SiteSettings;
  title: string;
  description: string;
  path: string;
  image?: string;
  imageAlt?: string;
  type?: "website" | "article";
  noindex?: boolean;
}): Metadata {
  const domain = opts.settings.domain.replace(/\/$/, "");
  const url = `${domain}${opts.path}`;
  const img = opts.image
    ? opts.image.startsWith("http")
      ? opts.image
      : `${domain}${opts.image}`
    : `${domain}/og-cover.jpg`;

  return {
    // absolute: page titles are already fully written (and brand-suffixed where needed)
    title: { absolute: opts.title },
    description: opts.description,
    alternates: {
      canonical: url,
      languages: { "en-US": url, "x-default": url },
      types: {
        "application/rss+xml": `${domain}/rss.xml`,
      },
    },
    robots: opts.noindex
      ? { index: false, follow: false }
      : {
          index: true,
          follow: true,
          googleBot: {
            index: true,
            follow: true,
            "max-image-preview": "large",
            "max-snippet": -1,
            "max-video-preview": -1,
          },
        },
    openGraph: {
      siteName: BRAND,
      locale: "en_US",
      type: opts.type || "website",
      title: opts.title,
      description: opts.description,
      url,
      images: [{ url: img, alt: opts.imageAlt || opts.title }],
    },
    twitter: {
      card: "summary_large_image",
      title: opts.title,
      description: opts.description,
      images: [img],
    },
    verification: {
      google: opts.settings.gsc_verification || undefined,
      other: opts.settings.bing_verification
        ? { "msvalidate.01": opts.settings.bing_verification }
        : undefined,
    },
  };
}

/**
 * Organization + WebSite structured data.
 * Placeholder business details (e.g. "[CONFIRM CLIENT PHONE]") are never emitted:
 * invalid NAP data in JSON-LD is worse for search than omitting it.
 */
export function orgAndWebsiteJsonLd(settings: SiteSettings) {
  const domain = settings.domain.replace(/\/$/, "");
  const phone = publicValue(settings.business_phone);
  const email = publicValue(settings.business_email);
  const address = publicValue(settings.business_address);
  const hours = publicValue(settings.business_hours);

  const org: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": address ? ["Organization", "JewelryStore"] : "Organization",
    "@id": `${domain}/#organization`,
    name: settings.site_name || BRAND,
    url: `${domain}/`,
    logo: { "@type": "ImageObject", url: `${domain}/icon-512.png` },
    image: `${domain}/og-cover.jpg`,
    description:
      "Fine cultured pearl jewelry: Akoya, Tahitian, White & Golden South Sea, Edison, Freshwater, Baroque and loose pearls with transparent gemological specifications.",
    knowsAbout: [
      "Akoya pearls",
      "Tahitian pearls",
      "South Sea pearls",
      "Freshwater pearls",
      "Pearl grading",
      "Pearl jewelry",
    ],
  };
  if (phone) org.telephone = phone;
  if (email) org.email = email;
  if (address) {
    org.address = { "@type": "PostalAddress", streetAddress: address };
    if (hours) org.openingHours = hours;
  }
  if (phone || email) {
    org.contactPoint = {
      "@type": "ContactPoint",
      contactType: "customer service",
      ...(phone ? { telephone: phone } : {}),
      ...(email ? { email } : {}),
      availableLanguage: ["English"],
    };
  }
  org.hasMerchantReturnPolicy = returnPolicyJsonLd();
  if (settings.same_as && settings.same_as.length > 0) {
    org.sameAs = settings.same_as;
  }

  const website = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": `${domain}/#website`,
    name: BRAND,
    url: `${domain}/`,
    inLanguage: "en-US",
    publisher: { "@id": `${domain}/#organization` },
    potentialAction: {
      "@type": "SearchAction",
      target: {
        "@type": "EntryPoint",
        urlTemplate: `${domain}/search/?q={search_term_string}`,
      },
      "query-input": "required name=search_term_string",
    },
  };
  return [org, website];
}

export function breadcrumbJsonLd(domain: string, items: { name: string; path: string }[]) {
  const base = domain.replace(/\/$/, "");
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, idx) => ({
      "@type": "ListItem",
      position: idx + 1,
      name: item.name,
      item: `${base}${item.path}`,
    })),
  };
}

export function faqJsonLd(faqs: { q: string; a: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((f) => ({
      "@type": "Question",
      name: f.q,
      acceptedAnswer: {
        "@type": "Answer",
        text: f.a,
      },
    })),
  };
}
