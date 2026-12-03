import type { NextConfig } from "next";

// One id per build, so open pages can notice a newer version (components/update/UpdateWatcher.tsx).
// Kept in process.env because this file runs several times during a build and must give the same answer.
process.env.NEXT_PUBLIC_BUILD_ID ??= `b${Date.now().toString(36)}`;

const nextConfig: NextConfig = {
  poweredByHeader: false, // don't advertise what we run
  // Instructions to the browser that make common attacks harder
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" }, // never guess a file's type
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" }, // other sites don't learn which page you were on
          { key: "Permissions-Policy", value: "camera=(), geolocation=(), payment=(), usb=(), microphone=(self)" }, // the mic is for dictation
          { key: "Strict-Transport-Security", value: "max-age=31536000" }, // always https
          // Other sites can't show us inside a frame (clickjacking), and injected plug-ins or <base> tags do nothing
          { key: "Content-Security-Policy", value: "frame-ancestors 'none'; object-src 'none'; base-uri 'self'" },
          { key: "X-Frame-Options", value: "DENY" }, // the same, for old browsers
        ],
      },
    ];
  },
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
