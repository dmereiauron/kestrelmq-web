import path from "node:path";
import type { NextConfig } from "next";

const isCloudMode = process.env.NEXT_PUBLIC_DEPLOYMENT_MODE === "cloud";
const indexingDisabled = process.env.DISABLE_INDEXING !== "false";

const nextConfig: NextConfig = {
  output: "standalone",
  outputFileTracingRoot: path.join(__dirname, "../.."),
  async rewrites() {
    // Billing exists only on KestrelMQ Cloud. The Polar checkout success URL targets /settings/billing.
    // Self-hosted: shadow the real page with a non-existent path so it answers with a genuine HTTP 404.
    if (!isCloudMode) {
      return {
        beforeFiles: [
          {
            source: "/dashboard/settings/billing",
            destination: "/billing-disabled-in-self-hosted",
          },
        ],
      };
    }
    return [
      { source: "/settings/billing", destination: "/dashboard/settings/billing" },
    ];
  },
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
