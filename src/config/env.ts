export const BRAND_NAME = process.env.NEXT_PUBLIC_BRAND_NAME ?? "星流 API";
export const BRAND_SUFFIX = "AI 模型网关";

/** 网关对外地址：控制台同源，模型调用用独立域名时可单独覆盖 */
export const GATEWAY_BASE_URL =
  process.env.NEXT_PUBLIC_GATEWAY_URL ?? "http://127.0.0.1:8080";

export const IS_DEV = process.env.NODE_ENV !== "production";
