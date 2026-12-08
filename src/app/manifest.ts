import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Pearl Reserves",
    short_name: "Pearl Reserves",
    description: "Fine cultured pearls and pearl jewelry, graded and documented.",
    start_url: "/",
    display: "standalone",
    background_color: "#fbf9f5",
    theme_color: "#0e1014",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
  };
}
