/**
 * 模型资料库
 * 平台侧的编辑口径描述：用于模型矩阵列表与详情抽屉。
 * 价格 / 上下文等硬数据一律以接口返回为准，这里只补充「这个模型适合干什么」。
 */

export type CapKey = "reasoning" | "coding" | "vision" | "tools" | "long" | "json" | "cheap" | "fast";

export const CAP_META: Record<CapKey, { zh: string; en: string }> = {
  reasoning: { zh: "深度推理", en: "Reasoning" },
  coding: { zh: "代码", en: "Coding" },
  vision: { zh: "图像理解", en: "Vision" },
  tools: { zh: "工具调用", en: "Tool use" },
  long: { zh: "长上下文", en: "Long context" },
  json: { zh: "结构化输出", en: "JSON mode" },
  cheap: { zh: "低成本", en: "Low cost" },
  fast: { zh: "低延迟", en: "Low latency" },
};

export type Bi = { zh: string; en: string };

export interface ModelProfile {
  /** 匹配前缀，长的优先 */
  key: string;
  family: Bi;
  tagline: Bi;
  summary: Bi;
  /** 典型用法，3–5 条 */
  bestFor: Bi[];
  /** 平台评分，0–5，仅作横向比较 */
  rating: { reasoning: number; coding: number; chinese: number; speed: number; value: number };
  caps: CapKey[];
  specs: {
    maxOutput: number;
    knowledge: string;
    release: string;
    input: Bi;
    output: Bi;
    languages: Bi;
    limit: string;
  };
  notes: Bi;
  /** 别名模型：实际路由目标 */
  aliasOf?: string;
}

const P: ModelProfile[] = [
  {
    key: "qwen4-max",
    family: { zh: "通义 · 旗舰", en: "Qwen · Flagship" },
    tagline: { zh: "复杂推理与代码重构的主力档", en: "Flagship for hard reasoning and refactors" },
    summary: {
      zh: "通义系列当前最强的旗舰档，面向多步推理、跨文件代码修改和长材料分析。它对超长输入做了分段注意力优化，几百页文档里关键条款的召回明显好于轻量档；工具调用遵循 OpenAI function calling 协议，多轮编排时参数漂移小。预算允许时，适合作为生产环境的默认「重活」模型。",
      en: "The strongest Qwen tier: multi-step reasoning, cross-file refactors and long-document analysis. Segmented attention keeps key clauses retrievable across hundreds of pages, and OpenAI-style function calling stays stable across multi-turn tool loops.",
    },
    bestFor: [
      { zh: "跨文件的重构与缺陷定位", en: "Cross-file refactors and bug hunting" },
      { zh: "合同 / 标书 / 研报的长文审阅", en: "Contract, tender and research review" },
      { zh: "多轮工具编排的 Agent 主脑", en: "Agent planner over multi-turn tools" },
      { zh: "需要严格 JSON 的业务流转", en: "Strict JSON pipelines" },
    ],
    rating: { reasoning: 4.8, coding: 4.7, chinese: 4.9, speed: 3.6, value: 2.9 },
    caps: ["reasoning", "coding", "long", "tools", "json", "vision"],
    specs: {
      maxOutput: 32768,
      knowledge: "2025 Q4",
      release: "2026-03",
      input: { zh: "文本 / 图片", en: "Text / Image" },
      output: { zh: "文本", en: "Text" },
      languages: { zh: "中 / 英 / 多语种", en: "ZH / EN / multi" },
      limit: "RPM 600 · 并发 20",
    },
    notes: {
      zh: "长输入下首字延迟会随 token 数线性上升，交互式场景建议先做上下文裁剪；纯问答类请求用轻量档能省下 80% 以上成本。",
      en: "Time-to-first-token grows with input length — trim context for chat UIs; use a light tier for simple Q&A to cut cost by 80%+.",
    },
  },
  {
    key: "qwen3.8-max",
    family: { zh: "通义 · 上一代旗舰", en: "Qwen · Prev flagship" },
    tagline: { zh: "价格更低的稳定旗舰", en: "Steady flagship at a lower price" },
    summary: {
      zh: "上一代旗舰，能力接近 qwen4-max，单价低一半左右，256K 上下文足够覆盖绝大多数业务文档。如果你的长尾任务已经在 4-max 上跑通，把它迁到这一档通常只掉几个点的准确率，账单却明显下来。",
      en: "Previous flagship: close to qwen4-max in quality, roughly half the price, 256K context covers most real workloads. Migrating stable prompts here usually costs a few accuracy points and saves a lot of budget.",
    },
    bestFor: [
      { zh: "已定型 Prompt 的批量生产", en: "Batch production on stable prompts" },
      { zh: "中等长度文档问答", en: "Mid-length document QA" },
      { zh: "成本敏感的线上客服", en: "Cost-sensitive support bots" },
    ],
    rating: { reasoning: 4.5, coding: 4.3, chinese: 4.7, speed: 3.9, value: 3.8 },
    caps: ["reasoning", "coding", "long", "tools", "json"],
    specs: {
      maxOutput: 16384,
      knowledge: "2025 Q2",
      release: "2025-11",
      input: { zh: "文本", en: "Text" },
      output: { zh: "文本", en: "Text" },
      languages: { zh: "中 / 英", en: "ZH / EN" },
      limit: "RPM 600 · 并发 20",
    },
    notes: {
      zh: "不支持图像输入；超过 200K 输入时建议压缩历史轮次。",
      en: "No image input; compress history beyond 200K tokens.",
    },
  },
  {
    key: "qwen3.8-flash",
    family: { zh: "通义 · 轻量", en: "Qwen · Light" },
    tagline: { zh: "高并发批处理的性价比档", en: "Value tier for high-QPS batch" },
    summary: {
      zh: "主打吞吐和价格的轻量档，1M 上下文仍然给满，适合把「读一遍再分类 / 抽取 / 改写」这类任务铺到海量请求上。响应快、单元成本低，是长尾流量最经济的落点，但不适合承担需要多步自我校验的推理任务。",
      en: "Built for throughput: full 1M context, tiny unit cost — ideal for read-then-classify/extract/rewrite at scale. Fast and cheap, but not for tasks needing self-verification loops.",
    },
    bestFor: [
      { zh: "批量分类、抽取、清洗", en: "Bulk classify / extract / clean" },
      { zh: "日志与工单的实时摘要", en: "Realtime log and ticket summaries" },
      { zh: "RAG 的初筛与重写", en: "RAG pre-filter and rewrite" },
    ],
    rating: { reasoning: 3.4, coding: 3.3, chinese: 4.3, speed: 4.9, value: 4.9 },
    caps: ["fast", "cheap", "long", "json", "tools"],
    specs: {
      maxOutput: 8192,
      knowledge: "2025 Q2",
      release: "2025-11",
      input: { zh: "文本", en: "Text" },
      output: { zh: "文本", en: "Text" },
      languages: { zh: "中 / 英", en: "ZH / EN" },
      limit: "RPM 1200 · 并发 40",
    },
    notes: {
      zh: "复杂推理容易中途「跳步」，需要链路追踪的任务请升到 max 档。",
      en: "Skips steps on complex reasoning — escalate to a max tier for chain-of-thought work.",
    },
  },
  {
    key: "deepseek-v4-pro",
    family: { zh: "DeepSeek · 推理旗舰", en: "DeepSeek · Reasoning" },
    tagline: { zh: "长任务与数学 / 代码推理", en: "Long tasks, math and code reasoning" },
    summary: {
      zh: "V4 系列的推理主力。回答前会先展开一段思维链，在数学证明、竞赛题、复杂 SQL 和长链路调试上优势明显；1M 上下文让它能一口气读完整个仓库的主要文件。代价是输出 token 更多、整体时延更高，更适合异步任务而不是实时对话。",
      en: "V4 reasoning tier: emits a chain of thought before answering, strong on proofs, contest math, complex SQL and long debugging sessions. 1M context lets it read a whole repo's core files, at the cost of more output tokens and higher latency.",
    },
    bestFor: [
      { zh: "数学 / 算法题的逐步求解", en: "Step-by-step math and algorithm work" },
      { zh: "大型仓库的定位与重构", en: "Large-repo localization and refactor" },
      { zh: "复杂 SQL 与数据校验", en: "Complex SQL and data validation" },
      { zh: "异步跑批的深度分析", en: "Async deep analysis" },
    ],
    rating: { reasoning: 4.9, coding: 4.5, chinese: 4.5, speed: 3.2, value: 3.9 },
    caps: ["reasoning", "coding", "long", "tools", "json"],
    specs: {
      maxOutput: 65536,
      knowledge: "2025 Q3",
      release: "2026-01",
      input: { zh: "文本", en: "Text" },
      output: { zh: "文本（含思维链）", en: "Text (with CoT)" },
      languages: { zh: "中 / 英", en: "ZH / EN" },
      limit: "RPM 300 · 并发 10",
    },
    notes: {
      zh: "思维链会占用输出额度，请把 max_tokens 留够；实时对话场景建议关闭推理或用 flash。",
      en: "Reasoning tokens bill as output — budget max_tokens accordingly; use flash for realtime chat.",
    },
  },
  {
    key: "deepseek-flash",
    family: { zh: "DeepSeek · 轻量", en: "DeepSeek · Light" },
    tagline: { zh: "便宜的 1M 上下文 + 图片输入", en: "Cheap 1M context with image input" },
    summary: {
      zh: "V4.1 的轻量版本，价格压到每百万输入 0.3 美元，却能吃下 1M 上下文并支持图片输入——扫描件、截图、报表都能直接丢进来。适合做文档理解的前置处理，把结构化结果再交给更贵的模型精修。",
      en: "V4.1 light tier: $0.3 per 1M input tokens, 1M context and image input — screenshots, scans and reports go straight in. Good as a cheap pre-processing stage before a pricier model refines the result.",
    },
    bestFor: [
      { zh: "截图 / 扫描件的文字与结构提取", en: "OCR-style extraction from screenshots" },
      { zh: "超长文档的第一遍通读", en: "First pass over huge documents" },
      { zh: "多模态数据的批量标注", en: "Bulk multimodal labeling" },
    ],
    rating: { reasoning: 3.6, coding: 3.4, chinese: 4.2, speed: 4.7, value: 4.9 },
    caps: ["vision", "fast", "cheap", "long", "json"],
    specs: {
      maxOutput: 16384,
      knowledge: "2025 Q3",
      release: "2026-01",
      input: { zh: "文本 / 图片", en: "Text / Image" },
      output: { zh: "文本", en: "Text" },
      languages: { zh: "中 / 英", en: "ZH / EN" },
      limit: "RPM 900 · 并发 30",
    },
    notes: {
      zh: "图像理解在密集表格上易丢列，关键字段建议二次校验。",
      en: "Dense tables may lose columns — re-validate key fields.",
    },
  },
  {
    key: "deepseek-reasoner",
    family: { zh: "DeepSeek · 兼容别名", en: "DeepSeek · Alias" },
    tagline: { zh: "OpenAI 命名的兼容入口", en: "OpenAI-style compatibility entry" },
    summary: {
      zh: "沿用 OpenAI 命名习惯的兼容别名，请求会按同一倍率路由到 deepseek-v4-pro。已有代码里写死 deepseek-reasoner 的项目可以零改动接入，计费与限流跟目标模型一致。",
      en: "OpenAI-style alias that routes 1:1 to deepseek-v4-pro at the same rate. Existing code that hardcodes deepseek-reasoner works without changes.",
    },
    bestFor: [
      { zh: "迁移已有 OpenAI SDK 代码", en: "Migrating existing OpenAI SDK code" },
      { zh: "保留旧模型名的多环境配置", en: "Keeping legacy model names per environment" },
    ],
    rating: { reasoning: 4.9, coding: 4.5, chinese: 4.5, speed: 3.2, value: 3.9 },
    caps: ["reasoning", "coding", "long", "tools"],
    specs: {
      maxOutput: 65536,
      knowledge: "2025 Q3",
      release: "2026-01",
      input: { zh: "文本", en: "Text" },
      output: { zh: "文本（含思维链）", en: "Text (with CoT)" },
      languages: { zh: "中 / 英", en: "ZH / EN" },
      limit: "同 deepseek-v4-pro",
    },
    notes: {
      zh: "别名只做路由，参数与能力完全由目标模型决定。",
      en: "Alias only routes; parameters and abilities come from the target model.",
    },
    aliasOf: "deepseek-v4-pro",
  },
  {
    key: "deepseek-chat",
    family: { zh: "DeepSeek · 兼容别名", en: "DeepSeek · Alias" },
    tagline: { zh: "通用对话的兼容入口", en: "Compatibility entry for chat" },
    summary: {
      zh: "最常用的兼容别名，按同一倍率路由到 deepseek-flash。适合把原来指向 chat 的存量请求整体接过来，再逐步按任务类型分流到更合适的档位。",
      en: "The most common alias, routed to deepseek-flash at the same rate. Great for absorbing legacy chat traffic first, then splitting by task type.",
    },
    bestFor: [
      { zh: "存量 chat 请求平移", en: "Lifting legacy chat traffic" },
      { zh: "灰度切换新模型的对照组", en: "A/B baseline while switching models" },
    ],
    rating: { reasoning: 3.6, coding: 3.4, chinese: 4.2, speed: 4.7, value: 4.9 },
    caps: ["fast", "cheap", "long", "json"],
    specs: {
      maxOutput: 16384,
      knowledge: "2025 Q3",
      release: "2026-01",
      input: { zh: "文本 / 图片", en: "Text / Image" },
      output: { zh: "文本", en: "Text" },
      languages: { zh: "中 / 英", en: "ZH / EN" },
      limit: "同 deepseek-flash",
    },
    notes: {
      zh: "别名只做路由，实际能力以 deepseek-flash 为准。",
      en: "Routing only — abilities follow deepseek-flash.",
    },
    aliasOf: "deepseek-flash",
  },
  {
    key: "gpt-4o-mini",
    family: { zh: "OpenAI · 轻量多模态", en: "OpenAI · Light multimodal" },
    tagline: { zh: "便宜量大的日常档", en: "The everyday cheap tier" },
    summary: {
      zh: "OpenAI 的轻量多模态模型，文本与图片输入都支持，价格是同代旗舰的十分之一左右。适合分类打标、信息抽取、客服问答、代码补全这类高频低难度请求，也是做批量任务时最经济的默认选择。",
      en: "OpenAI's light multimodal model at roughly a tenth of flagship pricing. A sensible default for classification, extraction, support Q&A and code completion at scale.",
    },
    bestFor: [
      { zh: "批量分类与信息抽取", en: "Batch classification and extraction" },
      { zh: "客服 / FAQ 自动应答", en: "Support and FAQ automation" },
      { zh: "代码补全与注释生成", en: "Code completion and docstrings" },
    ],
    rating: { reasoning: 3.5, coding: 3.9, chinese: 3.8, speed: 4.5, value: 4.7 },
    caps: ["vision", "tools", "json", "cheap", "fast"],
    specs: {
      maxOutput: 16384,
      knowledge: "2023-10",
      release: "2024-07",
      input: { zh: "文本 / 图片", en: "Text / Image" },
      output: { zh: "文本", en: "Text" },
      languages: { zh: "中 / 英 / 多语种", en: "ZH / EN / multi" },
      limit: "按渠道配额",
    },
    notes: {
      zh: "复杂推理任务建议切到旗舰或推理档，轻量档在多步逻辑上容易跳步。",
      en: "Switch to a flagship or reasoning tier for multi-step logic; the light tier tends to skip steps.",
    },
  },
  {
    key: "gpt-4o",
    family: { zh: "OpenAI · 多模态旗舰", en: "OpenAI · Multimodal flagship" },
    tagline: { zh: "图文混合与工具编排的主力", en: "Flagship for mixed media and tool loops" },
    summary: {
      zh: "OpenAI 上一代多模态旗舰，文本、图片统一编码，工具调用与结构化输出成熟稳定。生态兼容性最好的一档：主流 SDK、Agent 框架默认都按它的协议实现，接第三方工具时踩坑最少。",
      en: "The previous-generation multimodal flagship: unified text/image encoding, mature tool calling and structured output. Best ecosystem compatibility — most SDKs and agent frameworks target its protocol.",
    },
    bestFor: [
      { zh: "图文混合理解（截图、票据、图表）", en: "Mixed media understanding" },
      { zh: "Function calling 工具编排", en: "Function-calling tool loops" },
      { zh: "需要严格 JSON 输出的业务流", en: "Strict JSON pipelines" },
    ],
    rating: { reasoning: 4.3, coding: 4.4, chinese: 4.4, speed: 4.0, value: 3.4 },
    caps: ["vision", "tools", "json", "coding", "long"],
    specs: {
      maxOutput: 16384,
      knowledge: "2023-10",
      release: "2024-05",
      input: { zh: "文本 / 图片", en: "Text / Image" },
      output: { zh: "文本", en: "Text" },
      languages: { zh: "中 / 英 / 多语种", en: "ZH / EN / multi" },
      limit: "按渠道配额",
    },
    notes: {
      zh: "长文档与多轮 Agent 场景可优先考虑推理档；单纯对话与图像描述用轻量档更划算。",
      en: "Prefer a reasoning tier for long documents and agent loops; the light tier is cheaper for plain chat and image captioning.",
    },
  },
  {
    key: "o4-mini",
    family: { zh: "OpenAI · 推理档", en: "OpenAI · Reasoning" },
    tagline: { zh: "会先想再答的小型推理模型", en: "Small reasoning model that thinks first" },
    summary: {
      zh: "OpenAI 的推理系列轻量款：回答前先生成思考过程，数学、代码、逻辑链路题的正确率明显高于同价位对话模型。代价是首字延迟更高、输出里含推理 token，交互式场景要预留等待时间。",
      en: "A light member of OpenAI's reasoning line: it thinks before answering, which lifts accuracy on math, code and logic. The trade-off is higher time-to-first-token and reasoning tokens in the billed output.",
    },
    bestFor: [
      { zh: "数学与逻辑推理题", en: "Math and logic problems" },
      { zh: "复杂缺陷定位与算法改写", en: "Hard debugging and algorithm rewrites" },
      { zh: "需要自检的多步任务", en: "Multi-step tasks needing self-check" },
    ],
    rating: { reasoning: 4.7, coding: 4.5, chinese: 4.0, speed: 2.8, value: 4.2 },
    caps: ["reasoning", "coding", "tools", "json", "long"],
    specs: {
      maxOutput: 100000,
      knowledge: "2024-06",
      release: "2025-04",
      input: { zh: "文本 / 图片", en: "Text / Image" },
      output: { zh: "文本", en: "Text" },
      languages: { zh: "中 / 英 / 多语种", en: "ZH / EN / multi" },
      limit: "按渠道配额",
    },
    notes: {
      zh: "推理 token 也计费，长思考链的成本会高于表面输出；简单问答别用它。",
      en: "Reasoning tokens are billed, so long chains cost more than the visible output — skip it for simple Q&A.",
    },
  },
];

/**
 * OpenAI 目录模型数量多（同一代有标准 / mini / nano / pro 及日期快照），
 * 逐条手写不现实。这里按「档位」推导一份通用资料：同档位共用画像，
 * 硬数据（价格 / 上下文）仍然全部来自接口，不在前端硬编码。
 */
type Tier = "pro" | "standard" | "mini" | "nano";

function openaiTier(n: string): Tier {
  if (/-pro$|pro-\d{4}/.test(n)) return "pro";
  if (n.includes("nano")) return "nano";
  if (n.includes("mini") || n.includes("luna")) return "mini";
  return "standard";
}

const TIER_BASE: Record<
  Tier,
  {
    label: Bi;
    tagline: Bi;
    summary: Bi;
    rating: ModelProfile["rating"];
    caps: CapKey[];
  }
> = {
  pro: {
    label: { zh: "顶级推理档", en: "Top reasoning tier" },
    tagline: { zh: "难任务才开的重型推理档", en: "Heavy reasoning tier for the hardest tasks" },
    summary: {
      zh: "OpenAI 的 pro 档：思考链最长、单次可推理的步骤最多，适合把「一次做对」看得比成本更重的任务。代价是价格高一个量级、首字延迟明显，交互式对话体感偏慢，建议只在一批任务里挑最难的几条丢给它。",
      en: "OpenAI's pro tier: the longest thinking budget and the deepest per-call reasoning. It trades cost and latency for accuracy, so route only the hardest items here.",
    },
    rating: { reasoning: 4.9, coding: 4.8, chinese: 4.6, speed: 2.6, value: 2.1 },
    caps: ["reasoning", "coding", "vision", "tools", "long", "json"],
  },
  standard: {
    label: { zh: "通用旗舰档", en: "General flagship" },
    tagline: { zh: "日常主力：写代码、长文分析、工具编排", en: "Day-to-day workhorse for code, long docs and tools" },
    summary: {
      zh: "OpenAI 的标准旗舰档：质量、延迟、单价三者平衡得最好的一档，绝大多数生产流量都应该走这里。跨文件改代码、长材料抽取、多轮 function calling 都稳，中文表达也比早期版本自然。",
      en: "The balanced flagship: best mix of quality, latency and price, and where most production traffic belongs. Handles cross-file edits, long-document extraction and multi-turn tool calls reliably.",
    },
    rating: { reasoning: 4.6, coding: 4.6, chinese: 4.5, speed: 3.6, value: 3.7 },
    caps: ["reasoning", "coding", "vision", "tools", "long", "json"],
  },
  mini: {
    label: { zh: "轻量档", en: "Light tier" },
    tagline: { zh: "高并发的性价比档", en: "Cost-efficient tier for high concurrency" },
    summary: {
      zh: "OpenAI 的 mini 档：质量略低于旗舰但单价低一个量级，适合分类、抽取、摘要、客服这类结构化高并发任务。复杂推理会明显掉分，需要稳定正确率的长链条任务别省这点钱。",
      en: "The mini tier: slightly below flagship quality at a fraction of the price, ideal for classification, extraction, summaries and support traffic. It does drop off on deep reasoning.",
    },
    rating: { reasoning: 4.0, coding: 4.2, chinese: 4.1, speed: 4.7, value: 4.7 },
    caps: ["reasoning", "coding", "vision", "tools", "json", "cheap", "fast"],
  },
  nano: {
    label: { zh: "极速档", en: "Ultra-light tier" },
    tagline: { zh: "最便宜最快，干粗活", en: "Cheapest and fastest for bulk work" },
    summary: {
      zh: "OpenAI 的 nano 档：延迟最低、单价最低，用于海量简单判断——打标签、意图识别、格式校验、给长文档做初筛。别指望它扛复杂推理，它的价值在于把量做起来而账单几乎不动。",
      en: "The nano tier: lowest latency and price for huge volumes of simple decisions — tagging, intent detection, format checks, first-pass filtering. Not for hard reasoning.",
    },
    rating: { reasoning: 3.4, coding: 3.8, chinese: 3.6, speed: 4.9, value: 4.9 },
    caps: ["vision", "tools", "json", "cheap", "fast"],
  },
};

function derivedProfile(name: string): ModelProfile | null {
  const n = name.toLowerCase();
  if (!/^(gpt-|o\d|chat-latest)/.test(n)) return null;
  const tier = openaiTier(n);
  const base = TIER_BASE[tier];
  const snapshot = /\d{4}-\d{2}-\d{2}/.test(n);
  return {
    key: n,
    family: { zh: `OpenAI · ${base.label.zh}`, en: `OpenAI · ${base.label.en}` },
    tagline: base.tagline,
    summary: snapshot
      ? {
          zh: `${base.summary.zh}\n\n这是一个带日期后缀的固定快照版本，指向渠道权重不变、行为不会随上游升级漂移的同一份权重；做回归测试或对输出稳定性有要求时选它。`,
          en: `${base.summary.en}\n\nA dated snapshot pinned to fixed weights, so behaviour will not drift with upstream upgrades — the right pick for regression tests.`,
        }
      : base.summary,
    bestFor:
      tier === "pro"
        ? [
            { zh: "一次做对优先的难题", en: "Hard problems where correctness wins" },
            { zh: "复杂数学与算法推导", en: "Math and algorithm derivations" },
            { zh: "关键代码的深度审查", en: "Deep review of critical code" },
          ]
        : tier === "nano"
          ? [
              { zh: "批量打标签与分类", en: "Bulk tagging and classification" },
              { zh: "意图识别与路由", en: "Intent detection and routing" },
              { zh: "长材料的初筛与摘要", en: "First-pass filtering and summaries" },
            ]
          : [
              { zh: "业务代码的日常编写与改动", en: "Everyday coding and edits" },
              { zh: "长文档抽取与结构化输出", en: "Long-document extraction to JSON" },
              { zh: "多轮工具调用的 Agent", en: "Multi-turn tool-using agents" },
            ],
    rating: base.rating,
    caps: base.caps,
    specs: {
      maxOutput: 100000,
      knowledge: "未公开",
      release: snapshot ? (/\d{4}-\d{2}/.exec(n)?.[0] ?? "—") : "—",
      input: { zh: "文本 / 图片", en: "Text / Image" },
      output: { zh: "文本", en: "Text" },
      languages: { zh: "中 / 英 / 多语种", en: "ZH / EN / multi" },
      limit: "按渠道配额",
    },
    notes: {
      zh: "同代模型共用上游账号池，价格按档位区分；具体单价与上下文以上方计费卡为准。",
      en: "Same-generation models share the upstream pool and differ by tier; see the billing card for exact prices and context.",
    },
    aliasOf: undefined,
  };
}

/** 按名称匹配（最长前缀优先），没有手写资料时按档位推导；完全陌生返回 null */
export function resolveProfile(name: string): ModelProfile | null {
  const n = (name || "").toLowerCase();
  const hit = [...P].sort((a, b) => b.key.length - a.key.length).find((p) => n.startsWith(p.key));
  return hit ?? derivedProfile(n);
}


/* ───────────────────────── 厂商 / 性能 / 计费规则 ───────────────────────── */

export interface VendorMeta {
  zh: string;
  en: string;
  hq: Bi;
  /** 上游区域，影响到国内的链路延迟 */
  region: Bi;
  docs: string;
}

export const VENDOR_META: Record<string, VendorMeta> = {
  Alibaba: {
    zh: "阿里云 · 通义",
    en: "Alibaba Cloud · Qwen",
    hq: { zh: "杭州", en: "Hangzhou" },
    region: { zh: "cn-hangzhou / cn-beijing", en: "cn-hangzhou / cn-beijing" },
    docs: "https://help.aliyun.com/zh/model-studio/",
  },
  OpenAI: {
    zh: "OpenAI",
    en: "OpenAI",
    hq: { zh: "旧金山", en: "San Francisco" },
    region: { zh: "global 多区域", en: "global multi-region" },
    docs: "https://platform.openai.com/docs",
  },
  DeepSeek: {
    zh: "深度求索",
    en: "DeepSeek",
    hq: { zh: "杭州", en: "Hangzhou" },
    region: { zh: "cn-east 主集群", en: "cn-east primary" },
    docs: "https://api-docs.deepseek.com/",
  },
};

/** 性能口径：参考值取厂商公开的典型区间，本站实测数据接入后会覆盖同名字段 */
export interface PerfProfile {
  ttftMs: number;
  latencyMs: number;
  tps: number;
  successRate: number;
  availability: number;
  source: "vendor" | "measured";
}

const PERF: Record<string, PerfProfile> = {
  "qwen4-max": { ttftMs: 640, latencyMs: 3600, tps: 62, successRate: 99.9, availability: 99.95, source: "vendor" },
  "qwen3.8-max": { ttftMs: 540, latencyMs: 3200, tps: 70, successRate: 99.9, availability: 99.95, source: "vendor" },
  "qwen3.8-flash": { ttftMs: 240, latencyMs: 1050, tps: 180, successRate: 99.95, availability: 99.99, source: "vendor" },
  "deepseek-v4-pro": { ttftMs: 780, latencyMs: 4800, tps: 55, successRate: 99.8, availability: 99.9, source: "vendor" },
  "deepseek-flash": { ttftMs: 300, latencyMs: 1400, tps: 150, successRate: 99.9, availability: 99.95, source: "vendor" },
};

export function resolvePerf(name: string): PerfProfile | null {
  const p = resolveProfile(name);
  if (p?.aliasOf) return PERF[p.aliasOf] ?? null;
  return PERF[(name || "").toLowerCase()] ?? null;
}

/** 分时计费：按 UTC+8 自然时间切换，折扣在请求开始时判定 */
export interface TimeRule {
  type: "peak" | "offpeak";
  window: string;
  factor: number;
  note: Bi;
}

export const TIME_RULES: TimeRule[] = [
  {
    type: "offpeak",
    window: "00:00 – 08:00 · 周末全天",
    factor: 0.8,
    note: {
      zh: "夜间与周末 8 折，批处理、离线标注最划算",
      en: "20% off at night and weekends — best for batch jobs",
    },
  },
  {
    type: "peak",
    window: "工作日 08:00 – 24:00",
    factor: 1,
    note: { zh: "标准价，按请求开始时刻判定", en: "Standard rate, judged at request start" },
  },
];

/** 阶梯折扣：按自然月累计消费取档，触发后从下一笔开始生效 */
export const MONTHLY_TIERS: { from: number; factor: number }[] = [
  { from: 500, factor: 0.98 },
  { from: 2000, factor: 0.95 },
  { from: 5000, factor: 0.9 },
];

/** 计费细则：与「为什么这笔钱这么算」一一对应 */
export const BILLING_RULES: Bi[] = [
  {
    zh: "计费单位是每 1M tokens，实际用量按 1K 向上取整（不足 1K 按 1K 计）",
    en: "Priced per 1M tokens; usage rounded up to the nearest 1K",
  },
  {
    zh: "输入、输出分开计价；思维链与工具调用参数计入输出",
    en: "Input and output are billed separately; CoT and tool-call args count as output",
  },
  {
    zh: "缓存命中按缓存价计，仅对同一前缀 5 分钟内的重复上下文生效",
    en: "Cache hits are billed at the cached rate for repeated prefixes within 5 minutes",
  },
  {
    zh: "我方原因导致的 5xx、超时不计费；上游失败自动重试，重试部分不重复计费",
    en: "5xx and timeouts on our side are free; upstream retries are not double billed",
  },
  {
    zh: "流式请求中途断开，按已生成并回传的 token 计",
    en: "Interrupted streams are billed for tokens already delivered",
  },
  {
    zh: "余额为 0 时直接返回 402，不产生欠费",
    en: "Zero balance returns 402 — no overdraft",
  },
];

export const VENDOR_MARK: Record<string, { glyph: string; tone: string; logo?: string; brand?: string }> = {
  Alibaba: { glyph: "Q", tone: "qwen", logo: "/logos/alibaba.svg", brand: "#FF6A00" },
  DeepSeek: { glyph: "D", tone: "ds", logo: "/logos/deepseek.svg", brand: "#4D6BFE" },
  OpenAI: { glyph: "O", tone: "openai", logo: "/logos/openai.svg", brand: "#10A37F" },
  Anthropic: { glyph: "A", tone: "claude" },
  Google: { glyph: "G", tone: "gemini" },
  Meta: { glyph: "M", tone: "meta" },
};

/**
 * 厂商官方标价（USD / 1M tokens，公开价目表口径）。
 * 本站挂牌价按官方价约 8 折定价，列表与详情用它算折扣，保证「不高于官方、也不打价格战」。
 */
export const OFFICIAL_PRICE: Record<string, { input: number; output: number }> = {
  "gpt-4o": { input: 2.5, output: 10 },
  "gpt-4o-mini": { input: 0.15, output: 0.6 },
  "gpt-4o-2024-08-06": { input: 2.5, output: 10 },
  "gpt-4o-2024-11-20": { input: 2.5, output: 10 },
  "gpt-4o-mini-2024-07-18": { input: 0.15, output: 0.6 },
  "o4-mini": { input: 1.1, output: 4.4 },
  "gpt-4.1": { input: 2.0, output: 8 },
  "gpt-4.1-2025-04-14": { input: 2.0, output: 8 },
  "gpt-4.1-mini": { input: 0.4, output: 1.6 },
  "gpt-4.1-mini-2025-04-14": { input: 0.4, output: 1.6 },
  "gpt-5": { input: 1.25, output: 10 },
  "gpt-5-2025-08-07": { input: 1.25, output: 10 },
  "gpt-5-mini": { input: 0.25, output: 2 },
  "gpt-5-mini-2025-08-07": { input: 0.25, output: 2 },
  "gpt-5-nano": { input: 0.05, output: 0.4 },
  "gpt-5-nano-2025-08-07": { input: 0.05, output: 0.4 },
  "gpt-5-pro": { input: 15, output: 120 },
  "gpt-5-pro-2025-10-06": { input: 15, output: 120 },
  "gpt-5.1": { input: 1.25, output: 10 },
  "gpt-5.1-2025-11-13": { input: 1.25, output: 10 },
  "chat-latest": { input: 1.25, output: 10 },
  o3: { input: 2.0, output: 8 },
  "o3-2025-04-16": { input: 2.0, output: 8 },
  "qwen4-max": { input: 1.76, output: 5.29 },
  "qwen3.8-max": { input: 2.11, output: 6.34 },
  "qwen3.8-flash": { input: 0.1409, output: 0.4754 },
  "deepseek-v4-pro": { input: 1.65, output: 4.95 },
  "deepseek-flash": { input: 0.375, output: 1.5 },
};

export function resolveOfficial(name: string) {
  const p = resolveProfile(name);
  if (p?.aliasOf) return OFFICIAL_PRICE[p.aliasOf] ?? null;
  return OFFICIAL_PRICE[(name || "").toLowerCase()] ?? null;
}

/** 本站价相对官方价的折扣，返回「8 折」这种口径 */
export function discountOf(name: string, inputPrice: number) {
  const off = resolveOfficial(name);
  if (!off || !off.input || !inputPrice) return null;
  const d = (Number(inputPrice) / off.input) * 10;
  if (!Number.isFinite(d) || d <= 0) return null;
  return Math.round(d * 10) / 10;
}
