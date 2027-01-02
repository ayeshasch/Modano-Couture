import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // On Vercel, a website that was given no server address shows itself as a preview.
  env: {
    NEXT_PUBLIC_SITE_PREVIEW:
      process.env.VERCEL && !process.env.NEXT_PUBLIC_API_BASE_URL ? "true" : "",
  },
  // Lets tests build beside a demo that is already open.
  distDir: process.env.NEXT_DIST_DIR || ".next",
};

export default nextConfig;
