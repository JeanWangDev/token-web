/**
 * 官网首页的目录数据。
 * 数值与 token-api 目录表保持一致（USD / 1M tokens），改价时同步这里即可。
 */

export type LandingModel = {
  name: string;
  vendor: "Alibaba" | "DeepSeek";
  input: number;
  output: number;
  cache: number;
  ctx: number;
  zh: { role: string; for: string };
  en: { role: string; for: string };
  hot?: boolean;
};

export const LANDING_MODELS: LandingModel[] = [
  {
    name: "qwen4-max",
    vendor: "Alibaba",
    input: 2.042325,
    output: 6.12683,
    cache: 0.10208,
    ctx: 1048576,
    hot: true,
    zh: { role: "通义旗舰", for: "复杂推理、代码重构、百万字长文" },
    en: { role: "Qwen flagship", for: "hard reasoning, refactors, million-token docs" },
  },
  {
    name: "qwen3.8-max",
    vendor: "Alibaba",
    input: 2.450645,
    output: 7.35208,
    cache: 0.24505,
    ctx: 262144,
    zh: { role: "上一代旗舰", for: "稳定长文、批量 Prompt、结构化输出" },
    en: { role: "Previous flagship", for: "long-doc stability, batch prompts, JSON" },
  },
  {
    name: "qwen3.8-flash",
    vendor: "Alibaba",
    input: 0.163415,
    output: 0.551435,
    cache: 0.020445,
    ctx: 1048576,
    zh: { role: "高并发档", for: "流量洪峰、预处理、轻量抽取" },
    en: { role: "High throughput", for: "burst traffic, pre-processing, extraction" },
  },
  {
    name: "deepseek-v4-pro",
    vendor: "DeepSeek",
    input: 1.914,
    output: 5.742,
    cache: 0.0638,
    ctx: 1048576,
    hot: true,
    zh: { role: "深度推理", for: "长任务、数学、复杂代码理解" },
    en: { role: "Deep reasoning", for: "long tasks, math, large codebases" },
  },
  {
    name: "deepseek-flash",
    vendor: "DeepSeek",
    input: 0.435,
    output: 1.74,
    cache: 0.0087,
    ctx: 1048576,
    zh: { role: "性价比主力", for: "图文输入、客服问答、日常生成" },
    en: { role: "Value pick", for: "vision input, support Q&A, day-to-day" },
  },
  {
    name: "deepseek-reasoner",
    vendor: "DeepSeek",
    input: 1.914,
    output: 5.742,
    cache: 0.0638,
    ctx: 1048576,
    zh: { role: "命名兼容", for: "已有代码沿用旧模型名即可" },
    en: { role: "Name-compatible", for: "keep old model names in existing code" },
  },
  {
    name: "deepseek-chat",
    vendor: "DeepSeek",
    input: 0.435,
    output: 1.74,
    cache: 0.0087,
    ctx: 1048576,
    zh: { role: "命名兼容", for: "旧版 SDK 直连，无需改字段" },
    en: { role: "Name-compatible", for: "legacy SDKs connect untouched" },
  },
];

export const LANDING_FACTS = {
  models: LANDING_MODELS.length,
  vendors: Array.from(new Set(LANDING_MODELS.map((m) => m.vendor))).length,
  maxCtx: Math.max(...LANDING_MODELS.map((m) => m.ctx)),
  cheapest: Math.min(...LANDING_MODELS.map((m) => m.input)),
};

/** 价格口径：与 model-profiles 中的规则同步 */
export const LANDING_PRICING = {
  offPeakWindow: "00:00 – 08:00",
  offPeakFactor: 0.8,
  tiers: [
    { from: 0, factor: 1 },
    { from: 500, factor: 0.98 },
    { from: 2000, factor: 0.95 },
    { from: 5000, factor: 0.9 },
  ],
  cacheNote: "缓存命中按缓存价计，约为输入价的 1/10",
};

export const LANDING_SCENES = [
  {
    tag: "01",
    zh: { title: "独立开发者", line: "不想为每家模型各开一个账号、各管一套账单。" },
    en: { title: "Solo builders", line: "No more one account per vendor, one invoice per vendor." },
    points: [
      { zh: "一个 Key 覆盖全部模型", en: "One key for every model" },
      { zh: "余额随用随付，不预付套餐", en: "Pay per use, no prepaid bundles" },
      { zh: "换模型只改 model 字段", en: "Switch models by changing one field" },
    ],
  },
  {
    tag: "02",
    zh: { title: "产品团队", line: "同一个应用里，简单请求走便宜档，难请求走旗舰档。" },
    en: { title: "Product teams", line: "Route easy traffic to cheap models, hard traffic to flagships." },
    points: [
      { zh: "按请求维度分流，不必重写接入层", en: "Route per request, keep one integration" },
      { zh: "调用日志可追溯到每一笔 token", en: "Trace every token back to a call" },
      { zh: "谷时批处理再降 20%", en: "Off-peak batches cost 20% less" },
    ],
  },
  {
    tag: "03",
    zh: { title: "企业技术团队", line: "模型要换得快，但账、票、权限一样不能乱。" },
    en: { title: "Enterprise teams", line: "Swap models fast without breaking billing or access control." },
    points: [
      { zh: "子团队各自限额，互不影响", en: "Per-team quotas that don't bleed" },
      { zh: "发票、退款、对账都在控制台", en: "Invoices, refunds, reconciliation in one place" },
      { zh: "可对接私有化与专线", en: "Private deployment and dedicated lines" },
    ],
  },
];
