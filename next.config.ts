import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  devIndicators: false,
  async rewrites() {
    if (process.env.NODE_ENV !== "development") return [];
    const api = (process.env.INTERNAL_API_URL || "http://127.0.0.1:4000/api/v1").replace(/\/+$/, "");
    return [{ source: "/api/v1/:path*", destination: `${api}/:path*` }];
  },
};

export default nextConfig;
