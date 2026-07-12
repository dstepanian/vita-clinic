import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // pdfkit reads font data at runtime — keep it out of the bundler
  serverExternalPackages: ["pdfkit"],
};

export default nextConfig;
