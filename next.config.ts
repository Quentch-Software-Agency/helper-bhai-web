import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  allowedDevOrigins: ["192.168.0.106"],

  /* config options here */
  experimental: {
    agentFeedback: true,
    useTypeScriptCli: false,
  },
  // The admin console now shares the customer sign-in.
  redirects: async () => [{ source: "/admin/login", destination: "/login?next=/admin", permanent: false }],
  cacheComponents: true,
  partialPrefetching: true,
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
