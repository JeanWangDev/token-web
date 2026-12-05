import type { NextConfig } from "next";
import { API_ORIGIN_BY_ENV, getAppEnv } from "./src/config/env";

/**
 * 浏览器侧所有 /api/* 请求走同源反向代理：
 *   - 本地 / `next start`：由 next rewrite 转发到 API_PROXY_TARGET
 *   - Cloudflare Workers：由 OpenNext 的 rewrite 转发（见 wrangler.jsonc vars）
 */
const API_PROXY_TARGET =
  process.env.API_PROXY_TARGET ??
  process.env.NEXT_PUBLIC_API_BASE ??
  API_ORIGIN_BY_ENV[getAppEnv()];

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  // 构建产物与 dev 分离，避免 `npm run deploy` 写 .next 把正在跑的 dev 打崩
  distDir: process.env.NEXT_DIST_DIR ?? ".next",
  async rewrites() {
    return [
      {
        source: "/api/:path*",
        destination: `${API_PROXY_TARGET.replace(/\/$/, "")}/api/:path*`,
      },
    ];
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        ],
      },
    ];
  },
};

export default nextConfig;
