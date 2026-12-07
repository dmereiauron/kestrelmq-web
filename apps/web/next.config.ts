import path from "node:path";
import type { NextConfig } from "next";
import { createMDX } from "fumadocs-mdx/next";

const withMDX = createMDX();

const indexingDisabled = process.env.DISABLE_INDEXING === "true";

const nextConfig: NextConfig = {
  output: "standalone",
  outputFileTracingRoot: path.join(__dirname, "../.."),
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
  transpilePackages: ["@kestrelmq/ui"],
  async redirects() {
    // Legacy /legal → dedicated pages (308), avoiding duplicate legal content.
    return [
      { source: "/pricing", destination: "/#pricing", permanent: true },
      {
        source: "/legal",
        has: [{ type: "query", key: "tab", value: "privacy" }],
        destination: "/privacy",
        permanent: true,
      },
      {
        source: "/legal",
        destination: "/terms",
        permanent: true,
      },
    ];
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

export default withMDX(nextConfig);
