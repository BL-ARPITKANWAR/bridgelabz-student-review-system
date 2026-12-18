import type { NextConfig } from "next";
import path from "node:path";

const nextConfig: NextConfig = {
  // This is an authenticated internal tool: pages read cookies / search
  // params and call the backend per-request, so no static prerendering
  // of protected data is attempted.
  poweredByHeader: false,
  compress: true,
  turbopack: {
    // Pin the project root: a stray package.json in the user's home
    // directory otherwise makes Turbopack infer the home folder as root.
    root: path.resolve(__dirname),
  },
  experimental: {
    // Tree-shake the icon barrel so only used icons ship to the browser.
    optimizePackageImports: ["lucide-react"],
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        ],
      },
    ];
  },
};

export default nextConfig;
