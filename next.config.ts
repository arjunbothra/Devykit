import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The resume builder now lives in the LaTeX editor as a ready-made template.
  async redirects() {
    return [{ source: "/resume", destination: "/latex?template=resume", permanent: true }];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
