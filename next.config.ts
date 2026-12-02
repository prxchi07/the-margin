import type { NextConfig } from "next";

// One id per build, so open pages can notice a newer version (components/update/UpdateWatcher.tsx).
// Kept in process.env because this file runs several times during a build and must give the same answer.
process.env.NEXT_PUBLIC_BUILD_ID ??= `b${Date.now().toString(36)}`;

const nextConfig: NextConfig = {
  /* config options here */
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
