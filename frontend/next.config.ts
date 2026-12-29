import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Lets tests build beside a demo that is already open.
  distDir: process.env.NEXT_DIST_DIR || ".next",
};

export default nextConfig;
