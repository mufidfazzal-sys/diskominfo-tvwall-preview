import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "export",
  transpilePackages: ["zod", "lucide-react"],
  images: {
    unoptimized: true,
  },
  trailingSlash: true,
};

export default nextConfig;
