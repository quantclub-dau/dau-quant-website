import type { NextConfig } from "next";
const config: NextConfig = {
  devIndicators: false,
  async redirects() {
    return [
      { source: "/icon.svg", destination: "/quant-club.jpg", permanent: true },
    ];
  },
  images: {
    remotePatterns: [{ protocol: "https", hostname: "res.cloudinary.com" }],
  },
  experimental: { cpus: 4 },
};
export default config;
