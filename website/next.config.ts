import type { NextConfig } from "next";

// `npm run build:static` makes the public site: plain files in `out`, with no server behind them.
// Then only `*.tsx` and `*.static.ts` count as routes, so a route that needs a server (a plain
// `route.ts`) is left out, and the headers come from `public/_headers` instead of from here.
const fixed = process.env.STATIC_SITE === "1";

const nextConfig: NextConfig = {
  pageExtensions: fixed ? ["tsx", "static.ts"] : ["tsx", "static.ts", "ts"],
  ...(fixed && { output: "export", images: { unoptimized: true } }),
  headers: fixed ? undefined : async () => {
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
  turbopack: {
    rules: {
      "*.css": {
        condition: { not: { path: /\.module\.css$/ } },
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
