import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "ALARCO CLUB",
    short_name: "ALARCO CLUB",
    description: "Προνόμια και προσφορές μόνο για μέλη του ALARCO CLUB.",
    lang: "el",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#f8f7f3",
    theme_color: "#0a2e49",
    categories: ["shopping", "lifestyle"],
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "Προσφορές", url: "/offers" },
      { name: "Πορτοφόλι", url: "/account/wallet" },
    ],
  };
}
