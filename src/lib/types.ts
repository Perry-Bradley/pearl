import type { PaymentMethod } from "./payments";

export interface ProductImage {
  src: string;
  w: number;
  h: number;
}

export interface Product {
  product_id: string;
  sku: string;
  url_slug: string;
  pearl_category: string;
  jewelry_category: string;
  title: string;
  seo_title: string;
  seo_description: string;
  description: string;
  price_usd: number;
  max_price_usd: number;
  original_price_usd: number | null;
  currency: string;
  in_stock: boolean;
  pearl_type_raw: string;
  pearl_size: string;
  pearl_color: string;
  pearl_shape: string;
  pearl_quality: string;
  pearl_luster: string;
  metal_type: string;
  origin: string;
  length: string;
  dimensions: string;
  tags: string[];
  variants: unknown;
  images: ProductImage[];
  updated_at: string;
}

export interface CategoryMeta {
  slug: string;
  key: string;
  name: string;
  short_name: string;
  h1: string;
  title: string;
  meta_description: string;
  primary_keyword: string;
  intro: string;
  buying_notes?: string;
  related_guides: string[];
  faqs: { q: string; a: string }[];
}

export interface GuideSection {
  id: string;
  heading: string;
  html: string;
}

export interface BuyingGuide {
  slug: string;
  title: string;
  h1: string;
  meta_description: string;
  primary_keyword: string;
  published_at: string;
  updated_at: string;
  quick_answer: string;
  sources: { label: string; url: string }[];
  sections: GuideSection[];
  faqs: { q: string; a: string }[];
  /** Journal grouping, e.g. "Gifting & Occasions". Missing = "Buying Guides". */
  category?: string;
  /** Products to feature under "Shop the story" */
  shop?: { pearl_category?: string; jewelry_category?: string; label?: string };
}

export interface SiteSettings {
  site_name: string;
  domain: string;
  business_address: string;
  business_phone: string;
  business_email: string;
  business_hours: string;
  same_as: string[];
  ga4_id: string;
  gsc_verification: string;
  bing_verification: string;
  indexnow_key: string;
  prices_confirmed: boolean;
  /** Brands the store really works with, one name each. Shown in the homepage brand slider. */
  partner_brands?: string[];
  /** Public Trustpilot review page, e.g. https://www.trustpilot.com/review/pearlreserves.com */
  trustpilot_url?: string;
  /** Trustpilot "Business Unit ID" for the official TrustBox widget (from Trustpilot Business). */
  trustpilot_business_id?: string;
  /** Checkout payment methods, editable in Admin → Payments. Falls back to DEFAULT_PAYMENT_METHODS. */
  payment_methods?: PaymentMethod[];
  cookie_secret: string;
  admin_password_hash: string;
}

export interface ConnectionsConfig {
  gsc_property: string;
  ga4_property_id: string;
  service_account_json: string;
  updated_at: string;
}
