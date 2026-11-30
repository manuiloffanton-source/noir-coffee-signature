import type { NextConfig } from "next";

const isGithubPages = process.env.GITHUB_PAGES === "true";
const basePath = isGithubPages
  ? process.env.NEXT_PUBLIC_BASE_PATH || "/noir-coffee-signature"
  : "";

const nextConfig: NextConfig = {
  ...(isGithubPages
    ? {
        output: "export",
        basePath,
        assetPrefix: basePath,
        trailingSlash: true,
        images: {
          unoptimized: true,
        },
      }
    : {
        serverExternalPackages: ["sharp"],
        images: {
          formats: ["image/avif", "image/webp"],
          deviceSizes: [360, 640, 750, 828, 1080, 1280, 1440, 1920],
        },
      }),
};

export default nextConfig;
