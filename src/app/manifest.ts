import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Cobros",
    short_name: "Cobros",
    description: "Préstamos, cobros y rutas",
    start_url: "/hoy",
    display: "standalone",
    orientation: "any",
    background_color: "#f4f5f7",
    theme_color: "#059669",
    lang: "es",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icons/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
