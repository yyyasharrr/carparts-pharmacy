import type { NextConfig } from "next";

const apiInternal = process.env.API_INTERNAL_URL ?? "http://127.0.0.1:4000";
const storefrontInternal = process.env.STOREFRONT_INTERNAL_URL ?? "http://127.0.0.1:3001";

const nextConfig: NextConfig = {
  async rewrites() {
    return [
      {
        source: "/api/:path*",
        destination: `${apiInternal}/:path*`,
      },
      // عکس‌های کاتالوگ و هیرو در public فروشگاه‌اند؛ پنل همان نشانی‌های /products و /hero را نشان می‌دهد.
      {
        source: "/products/:file",
        destination: `${storefrontInternal}/products/:file`,
      },
      {
        source: "/hero/:file",
        destination: `${storefrontInternal}/hero/:file`,
      },
    ];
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
