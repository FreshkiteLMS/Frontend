import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  images: {
    formats: ["image/avif", "image/webp"],
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'images.unsplash.com',
      },
    ],
  },
  async redirects() {
    return [
      { source: "/about", destination: "/team", permanent: true },
      { source: "/projects", destination: "/products", permanent: true },
      { source: "/projects/:slug", destination: "/products/:slug", permanent: true },
    ];
  },
};


export default nextConfig;
