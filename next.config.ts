import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Omit the X-Powered-By header — no need to advertise the stack
  poweredByHeader: false,

  // Enable gzip/brotli compression for self-hosted deployments
  compress: true,

  // Standalone output bundles only what's needed — smaller Docker images,
  // faster cold starts on Railway/Fly/ECS
  output: "standalone",

  serverExternalPackages: ["@prisma/client", "prisma", "better-sqlite3"],

  images: {
    // Limit image sizes to prevent memory spikes from huge uploads
    deviceSizes: [640, 750, 828, 1080, 1200],
    imageSizes: [16, 32, 64, 96, 128, 256],
    remotePatterns: [
      { protocol: "https", hostname: "*.supabase.co" },
      { protocol: "https", hostname: "lh3.googleusercontent.com" },
    ],
  },

  async headers() {
    const isProd = process.env.NODE_ENV === "production";
    return [
      // Production: content-hashed chunks → safe to cache forever.
      // Development: Turbopack uses path-based chunk names (no content hash), so
      //   the same URL serves different content after every edit. no-store forces
      //   the browser to always fetch a fresh copy, preventing stale-JS hydration
      //   mismatches when nav items or other module-level JSX arrays change.
      {
        source: "/_next/static/:path*",
        headers: [
          {
            key: "Cache-Control",
            value: isProd
              ? "public, max-age=31536000, immutable"
              : "no-store",
          },
        ],
      },
      {
        // Uploaded photos — cache at CDN for 1 hour
        source: "/uploads/:path*",
        headers: [{ key: "Cache-Control", value: "public, max-age=3600, s-maxage=86400" }],
      },
    ];
  },
};

export default nextConfig;
