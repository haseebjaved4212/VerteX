/**
 * @file Next.js runtime configuration for the VerteX web application.
 * Sets up reverse-proxy rewrites for PostHog EU ingestion endpoints, disables trailing-slash
 * redirects required by PostHog requests, and allowlists Sanity's image CDN for `next/image`.
 */

import type { NextConfig } from "next";

/** Next.js configuration object defining rewrites, trailing-slash behavior, and image hosts. */
const nextConfig: NextConfig = {
  async rewrites() {
    return [
      {
        source: "/ingest/static/:path*",
        destination: "https://eu-assets.i.posthog.com/static/:path*",
      },
      {
        source: "/ingest/array/:path*",
        destination: "https://eu-assets.i.posthog.com/array/:path*",
      },
      {
        source: "/ingest/:path*",
        destination: "https://eu.i.posthog.com/:path*",
      },
    ];
  },
  // Required to support PostHog trailing slash API requests
  skipTrailingSlashRedirect: true,
  images: {
    // Content images are served from the Sanity asset CDN. Scoped to that host only.
    remotePatterns: [
      {
        protocol: "https",
        hostname: "cdn.sanity.io",
        pathname: "/images/**",
      },
    ],
  },
};

export default nextConfig;
