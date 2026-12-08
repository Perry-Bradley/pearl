import { Motion } from "@/components/Motion";
import type { Metadata, Viewport } from "next";
import { Cormorant_Garamond, Plus_Jakarta_Sans } from "next/font/google";
import Script from "next/script";
import "./globals.css";
import { BagProvider } from "@/components/BagContext";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { getCategories, getGuides, getProducts, getSettings } from "@/lib/store";

const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  style: ["normal", "italic"],
  variable: "--font-cormorant",
  display: "swap",
});

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-jakarta",
  display: "swap",
});

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getSettings();
  const domain = settings.domain.replace(/\/$/, "");
  return {
    metadataBase: new URL(domain),
    title: {
      default: "Pearl Reserves | Fine Cultured Pearls & Jewelry Online",
      template: "%s | Pearl Reserves",
    },
    description:
      "Shop Pearl Reserves for graded Akoya, Tahitian, White & Golden South Sea, Edison, Freshwater, Baroque, and loose pearls with full specs.",
    applicationName: "Pearl Reserves",
    category: "shopping",
    creator: "Pearl Reserves",
    publisher: "Pearl Reserves",
    formatDetection: { telephone: false, email: false, address: false },
  };
}

export const viewport: Viewport = {
  themeColor: "#0e1014",
  width: "device-width",
  initialScale: 1,
};

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [settings, cats, guides, products] = await Promise.all([
    getSettings(),
    getCategories(),
    getGuides(),
    getProducts(),
  ]);

  const spotlight =
    products.find((p) => p.pearl_category === "golden_south_sea_pearls" && p.images.length > 0) ||
    products[0];

  return (
    <html lang="en" className={`${cormorant.variable} ${jakarta.variable}`}>
      <body className="min-h-screen flex flex-col bg-[#fbf9f5] text-[#16181c]">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[100] focus:bg-white focus:px-4 focus:py-2 focus:text-sm"
        >
          Skip to content
        </a>
        {settings.ga4_id ? (
          <>
            <Script
              src={`https://www.googletagmanager.com/gtag/js?id=${settings.ga4_id}`}
              strategy="afterInteractive"
            />
            <Script id="ga4-init" strategy="afterInteractive">
              {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','${settings.ga4_id}');`}
            </Script>
          </>
        ) : null}
        <BagProvider>
          <SiteHeader
            pearlCategories={cats.pearl_categories}
            jewelryCategories={cats.jewelry_categories}
            guides={guides}
            spotlightImage={spotlight?.images[0]?.src || "/og-cover.jpg"}
            spotlightTitle={spotlight?.title || "Pearl Reserves Signature Collection"}
            spotlightUrl={spotlight ? `/products/${spotlight.url_slug}/` : "/collections/akoya-pearls/"}
          />
          <main id="main-content" className="flex-1">{children}</main>
          <Motion />
          <SiteFooter
            settings={settings}
            pearlCategories={cats.pearl_categories}
            jewelryCategories={cats.jewelry_categories}
            guides={guides}
          />
        </BagProvider>
      </body>
    </html>
  );
}
