import type { NextConfig } from "next";
const config: NextConfig = {
  devIndicators: false,
  async redirects() {
    return [
      { source: "/icon.svg", destination: "/quant-q.png", permanent: true },
      // Codeforces standings lived at /league first. Keep every shared link working.
      ...["week", "month", "view"].map((key) => ({
        source: "/league",
        has: [{ type: "query" as const, key }],
        destination: "/league/coding",
        permanent: false,
      })),
    ];
  },
  images: {
    remotePatterns: [{ protocol: "https", hostname: "res.cloudinary.com" }],
  },
  experimental: { cpus: 4 },
};
export default config;
