import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Enforce lint/type checks in CI builds. Local `next build` must pass.
  eslint: {
    ignoreDuringBuilds: false,
  },
  typescript: {
    ignoreBuildErrors: false,
  },
};

export default nextConfig;
