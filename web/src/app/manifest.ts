import type { MetadataRoute } from "next";

/** Added to the home screen, it opens like an app: no address bar, and always upright. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Atelier Wrapped",
    short_name: "Wrapped",
    description: "Your year in atelier",
    start_url: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#000000",
    theme_color: "#000000",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon.png", sizes: "512x512", type: "image/png" },
      // Android cuts this one to its own shape. The flower is well inside what it keeps.
      { src: "/icon.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
