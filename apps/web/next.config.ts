import path from "node:path";
import type { NextConfig } from "next";
import { createMDX } from "fumadocs-mdx/next";

const withMDX = createMDX();

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  transpilePackages: ["@kestrelmq/ui"],
  async redirects() {
    // Legacy /legal → dedicated pages (308), avoiding duplicate legal content.
    return [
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
