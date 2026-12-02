import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: ["zod", "lucide-react"],
  images: {
    unoptimized: true,
  },
  trailingSlash: true,
};

export default nextConfig;
