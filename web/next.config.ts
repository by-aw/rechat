import { hostname, networkInterfaces } from "node:os";
import type { NextConfig } from "next";

// This computer's own addresses, so phones on the same Wi-Fi can open the dev server. They're looked up when it
// starts: restart it after changing networks.
const here = Object.values(networkInterfaces())
  .flatMap((addresses) => addresses ?? [])
  .filter(({ family, internal }) => family === "IPv4" && !internal)
  .map(({ address }) => address);

const nextConfig: NextConfig = {
  allowedDevOrigins: [...here, hostname().toLowerCase()],
  // The server reads the font to draw EffectText, so it has to be deployed with it.
  outputFileTracingIncludes: { "/*": ["./fonts/*"] },
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
