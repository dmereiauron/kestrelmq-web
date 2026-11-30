import path from "node:path";
import type { NextConfig } from "next";

const indexingDisabled = process.env.DISABLE_INDEXING !== "false";

const nextConfig: NextConfig = {
  async headers() {
    if (!indexingDisabled) return [];
    return [
      {
        source: "/:path*",
        headers: [
          {
            key: "X-Robots-Tag",
            value: "noindex, nofollow, noarchive, nosnippet",
          },
        ],
      },
    ];
  },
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
