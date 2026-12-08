import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    unoptimized: true,
  },
  trailingSlash: true,
  async headers() {
    return [
      {
        source: "/admin/:path*",
        headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }],
      },
      {
        source: "/api/:path*",
        headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }],
      },
      {
        source: "/cart/",
        headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }],
      },
      {
        source: "/checkout/",
        headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }],
      },
      {
        source: "/search/",
        headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }],
      },
      {
        source: "/media/:path*",
        headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }],
      },
    ];
  },
  async redirects() {
    return [
      { source: "/index.html", destination: "/", permanent: true },
      { source: "/pearl_catalog", destination: "/", permanent: true },
      { source: "/pearl_catalog/akoya_pearls/:path*", destination: "/collections/akoya-pearls/", permanent: true },
      { source: "/pearl_catalog/freshwater_pearls/:path*", destination: "/collections/freshwater-pearls/", permanent: true },
      { source: "/pearl_catalog/tahitian_pearls/:path*", destination: "/collections/tahitian-pearls/", permanent: true },
      { source: "/pearl_catalog/white_south_sea_pearls/:path*", destination: "/collections/white-south-sea-pearls/", permanent: true },
      { source: "/pearl_catalog/golden_south_sea_pearls/:path*", destination: "/collections/golden-south-sea-pearls/", permanent: true },
      { source: "/pearl_catalog/edison_pearls/:path*", destination: "/collections/edison-pearls/", permanent: true },
      { source: "/pearl_catalog/baroque_and_keshi_pearls/:path*", destination: "/collections/baroque-and-keshi-pearls/", permanent: true },
      { source: "/pearl_catalog/mabe_and_specialty_pearls/:path*", destination: "/collections/mabe-and-specialty-pearls/", permanent: true },
      { source: "/pearl_catalog/loose_pearls_and_strands/:path*", destination: "/collections/loose-pearls-and-strands/", permanent: true },
      { source: "/pearl_catalog/:path*", destination: "/", permanent: true },
    ];
  },
};

export default nextConfig;
