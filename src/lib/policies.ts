/**
 * Shipping and returns terms, used by the Shipping & Returns page, product pages and structured data.
 * Free insured worldwide shipping; returns accepted within 30 days of delivery.
 */
export const RETURN_DAYS = 30;

/** Main destination markets listed in Google's shipping markup (it needs country codes). */
export const SHIPPING_COUNTRIES = [
  "US", "CA", "GB", "IE", "FR", "DE", "IT", "ES", "NL", "BE", "CH", "AT", "SE", "NO", "DK",
  "AU", "NZ", "JP", "SG", "HK", "AE", "SA", "QA", "ZA", "NG",
];

export function shippingDetailsJsonLd() {
  return {
    "@type": "OfferShippingDetails",
    shippingRate: { "@type": "MonetaryAmount", value: "0", currency: "USD" },
    shippingDestination: SHIPPING_COUNTRIES.map((c) => ({ "@type": "DefinedRegion", addressCountry: c })),
  };
}

export function returnPolicyJsonLd() {
  return {
    "@type": "MerchantReturnPolicy",
    applicableCountry: SHIPPING_COUNTRIES,
    returnPolicyCategory: "https://schema.org/MerchantReturnFiniteReturnWindow",
    merchantReturnDays: RETURN_DAYS,
    returnMethod: "https://schema.org/ReturnByMail",
    itemCondition: "https://schema.org/NewCondition",
  };
}
