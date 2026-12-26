import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Keep Next.js inside this repository, even if an ancestor has a lockfile.
  outputFileTracingRoot: process.cwd(),
};

export default nextConfig;
