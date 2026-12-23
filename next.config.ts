import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    // Reuse a page already visited for 30 seconds when going back to it. Any
    // change made in this browser clears the cache at once.
    staleTimes: { dynamic: 30, static: 180 },
    serverActions: {
      // Matches the 10MB app-level checks in lib/actions/samples.ts and
      // lib/actions/inventory.ts — the framework's own 1MB default was
      // rejecting uploads before those checks even ran.
      bodySizeLimit: "10mb",
    },
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          // Scan uses the device camera; keep it usable, block what the app doesn't need.
          { key: "Permissions-Policy", value: "camera=(self), microphone=(), geolocation=()" },
        ],
      },
    ];
  },
};

export default nextConfig;
