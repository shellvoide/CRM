import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Keep these out of the server bundle: Prisma's engine binary, and the
  // Pi SDK (heavy, ESM, dynamic requires — load it at runtime instead).
  serverExternalPackages: [
    "@prisma/client",
    "prisma",
    "@earendil-works/pi-coding-agent",
  ],
  eslint: {
    // Lint is run separately; don't block production builds on it.
    ignoreDuringBuilds: true,
  },
};

export default nextConfig;
