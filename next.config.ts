import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // In development Next.js prints server action arguments, which would include passwords.
  logging: { serverFunctions: false },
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
