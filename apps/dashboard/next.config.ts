import path from "node:path";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  transpilePackages: ["@kestrelmq/ui", "@kestrelmq/api-client"],
  experimental: {
    turbopackAdditionalRoots: {
      kestrelSdk: {
        path: path.join(__dirname, "../../../kestrelmq/sdk"),
        ignoreIfMissing: true,
      },
    },
  },
  turbopack: {
    root: path.join(__dirname, "../.."),
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
