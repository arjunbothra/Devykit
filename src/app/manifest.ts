import type { MetadataRoute } from "next";
import { SITE, TOOLS } from "@/lib/tools";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: `${SITE.name}: free private online tools`,
    short_name: SITE.name,
    description: `${TOOLS.length} free tools that run in your browser. Files never leave your device.`,
    start_url: "/",
    display: "standalone",
    background_color: "#101014",
    theme_color: "#101014",
    categories: ["productivity", "utilities", "developer"],
    icons: [
      { src: "/icon.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
