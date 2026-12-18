import type { NextConfig } from "next";
import path from "node:path";

const nextConfig: NextConfig = {
  // This is an authenticated internal tool: pages read cookies / search
  // params and call the backend per-request, so no static prerendering
  // of protected data is attempted.
  turbopack: {
    // Pin the project root: a stray package.json in the user's home
    // directory otherwise makes Turbopack infer the home folder as root.
    root: path.resolve(__dirname),
  },
};

export default nextConfig;
