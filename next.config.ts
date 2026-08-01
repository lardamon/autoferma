import type { NextConfig } from "next";

const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
const distDir = process.env.NEXT_DIST_DIR ?? ".next";
const isGithubPages = process.env.GITHUB_PAGES === "true";

const nextConfig: NextConfig = {
  basePath,
  distDir,
  output: isGithubPages ? "export" : undefined,
  images: isGithubPages ? { unoptimized: true } : undefined,
  trailingSlash: isGithubPages,
  turbopack: {
    root: process.cwd(),
  },
};

export default nextConfig;
