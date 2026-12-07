/**
 * Starflow 控制台 · 运行环境配置
 *
 * 与 trading-client 保持同一套约定：用 NEXT_PUBLIC_APP_ENV 决定默认域名。
 *
 *   development → 控制台 localhost:3000        ｜ 网关 127.0.0.1:8080
 *   test        → 控制台 token-test.aipassly.com ｜ 网关 token-test-api.aipassly.com
 *   production  → 控制台 token.aipassly.com       ｜ 网关 token-api.aipassly.com
 *
 * 显式设置 NEXT_PUBLIC_API_BASE / NEXT_PUBLIC_GATEWAY_URL / API_PROXY_TARGET
 * 时优先使用显式值，便于临时指向别的后端。
 */
export type AppEnv = "development" | "test" | "production";

const VALID_ENVS: AppEnv[] = ["development", "test", "production"];

export function getAppEnv(): AppEnv {
  const raw = process.env.NEXT_PUBLIC_APP_ENV?.trim();
  if (raw && VALID_ENVS.includes(raw as AppEnv)) return raw as AppEnv;
  return process.env.NODE_ENV === "production" ? "production" : "development";
}

export const APP_ENV: AppEnv = getAppEnv();

/** 控制台站点地址：OAuth 回跳、邮件链接、分享链接都用它 */
export const CONSOLE_ORIGIN_BY_ENV: Record<AppEnv, string> = {
  development: "http://localhost:3000",
  test: "https://token-test.aipassly.com",
  production: "https://token.aipassly.com",
};

/** 网关（模型调用）域名：展示给用户复制的 base_url */
export const API_ORIGIN_BY_ENV: Record<AppEnv, string> = {
  development: "http://127.0.0.1:8080",
  test: "https://token-test-api.aipassly.com",
  production: "https://token-api.aipassly.com",
};

export const CONSOLE_ORIGIN =
  process.env.NEXT_PUBLIC_CONSOLE_ORIGIN ?? CONSOLE_ORIGIN_BY_ENV[APP_ENV];

/** 后端接口根地址。空串 = 同源（浏览器走 /api/*，由 next rewrite 或 Cloudflare 反代转发） */
export const API_BASE = process.env.NEXT_PUBLIC_API_BASE ?? "";

/** 网关对外 base_url（用户侧 SDK / curl 里粘贴的地址） */
export const GATEWAY_BASE_URL =
  process.env.NEXT_PUBLIC_GATEWAY_URL ?? API_ORIGIN_BY_ENV[APP_ENV];

/** 环境徽标（顶栏 / 登录页展示，生产不显示） */
export const ENV_LABEL: Record<AppEnv, string> = {
  development: "DEV",
  test: "TEST",
  production: "",
};

export const BRAND_NAME = process.env.NEXT_PUBLIC_BRAND_NAME ?? "Starflow";
export const BRAND_SUFFIX = "LLM Gateway";

export const IS_DEV = APP_ENV === "development";
export const IS_TEST = APP_ENV === "test";
export const IS_PROD = APP_ENV === "production";
