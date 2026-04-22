import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  allowedDevOrigins: ['slapstick-skintight-submersed.ngrok-free.dev'],
  async rewrites() {
    return {
      beforeFiles: [
        {
          source: '/backend/:path*',
          destination: `${process.env.API_URL || 'http://localhost:3000'}/:path*`,
        },
      ],
      afterFiles: [],
      fallback: [],
    };
  },
};

export default nextConfig;
