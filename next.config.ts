import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    // Serve public Supabase Storage & local assets directly so NAT64/private-IP resolution
    // does not trigger /_next/image 400 SSRF rejections in local or IPv6 environments.
    unoptimized: true,
    remotePatterns: [
      {
        protocol: "https",
        hostname: "**.supabase.co",
        pathname: "/storage/v1/object/public/**",
      },
      {
        protocol: "https",
        hostname: "**.supabase.in",
        pathname: "/storage/v1/object/public/**",
      },
    ],
  },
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
