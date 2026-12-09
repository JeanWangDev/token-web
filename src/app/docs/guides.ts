/**
 * 接入文档 · 客户端指南数据
 *
 * 仅覆盖 OpenAI 兼容路线（POST /v1/chat/completions）。
 * Claude Code / Codex / Gemini CLI 依赖的协议网关尚未实现，统一放在 unsupported 一节。
 */

export type ClientStatus = "recommend" | "limited" | "ok";

export type ClientGuide = {
  id: string;
  name: string;
  /** 一句话定位 */
  desc: string;
  status: ClientStatus;
  /** 状态角标文案 */
  badge: string;
  /** 适用平台 */
  platform: string;
  steps: string[];
  /** 【界面字段】→【填写内容】 */
  fields: Array<[label: string, value: string]>;
  /** 可选代码片段 */
  code?: { label: string; body: string };
  note?: string;
  /** 风险提示，红色样式 */
  warn?: string;
};

export function buildGuides(base: string): ClientGuide[] {
  return [
    {
      id: "cline",
      name: "Cline",
      desc: "VS Code 插件，免费，原生支持自定义 Base URL，是 Cursor 免费版的替代方案",
      status: "recommend",
      badge: "首选",
      platform: "VS Code / VS Code Insiders",
      steps: [
        "在 VS Code 扩展市场搜索 Cline，安装后在侧边栏打开，用 GitHub 账号登录（免费）。",
        "点侧边栏齿轮进入 Settings，把 API Provider 切换为 OpenAI Compatible。",
        "依次填入 Base URL、API Key、Model ID，保存后即可对话和改代码。",
        "需要模型能力更强时，把 Model ID 换成 gpt-5.4 或 o3。",
      ],
      fields: [
        ["API Provider", "OpenAI Compatible"],
        ["Base URL", `${base}/v1`],
        ["API Key", "sk-你的密钥"],
        ["Model ID", "gpt-4.1-mini"],
        ["Context Window", "128000（不确定可留空）"],
      ],
      note: "Cline 每轮对话会把文件内容作为上下文发上来，token 消耗比聊天客户端大，建议先用 gpt-4.1-mini 跑通，再按需换大模型。",
    },
    {
      id: "cursor",
      name: "Cursor",
      desc: "代码编辑器，支持自备 key，但免费账号的 Agent / Composer 会被锁",
      status: "limited",
      badge: "有限支持",
      platform: "Cursor Desktop",
      steps: [
        "打开 Settings → Models，在 OpenAI API Key 处填入我们的密钥。",
        "打开 Override Base URL 开关，填入网关地址（注意带 /v1）。",
        "模型列表会拉取到我们的全部模型，选不带你 Cursor 后缀的名字，例如 gpt-4.1 / gpt-4.1-mini。",
      ],
      fields: [
        ["OpenAI API Key", "sk-你的密钥"],
        ["Override Base URL", `${base}/v1`],
        ["Model", "gpt-4.1-mini（不要选带 Medium / High / Fast 后缀的）"],
      ],
      warn:
        "免费账号 + 自备 key 时，Cursor 会弹「Cursor Subscription Required」，Agent、Composer、⌘K 编辑全部不可用，只能拿来 Chat。带 Medium / High / Fast 后缀的模型是 Cursor 自营模型，根本不走我们的网关，请求记录里也不会有这笔调用。想用 Agent，要么订阅 Cursor Pro（约 $20/月），要么换 Cline。",
    },
    {
      id: "cherry",
      name: "Cherry Studio",
      desc: "桌面客户端，支持多服务商并存、知识库和 MCP",
      status: "recommend",
      badge: "推荐",
      platform: "macOS / Windows",
      steps: [
        "设置 → 模型服务 → 添加，服务商类型选 OpenAI。",
        "API 地址填网关地址（末尾不要多加斜杠）。",
        "API 密钥填入密钥，点「检查」确认连通。",
        "在「模型」列表手动添加模型 ID，或点「获取模型列表」自动拉取。",
      ],
      fields: [
        ["服务商类型", "OpenAI"],
        ["API 地址", `${base}/v1`],
        ["API 密钥", "sk-你的密钥"],
        ["模型 ID", "gpt-4.1-mini / gpt-5.4 / deepseek-chat"],
      ],
      note: "Cherry Studio 会自动在地址后拼接 /chat/completions，所以地址只填到 /v1 为止，不要再加后缀。",
    },
    {
      id: "chatbox",
      name: "Chatbox",
      desc: "轻量聊天客户端，配置最简单，适合验证 key 是否可用",
      status: "recommend",
      badge: "推荐",
      platform: "macOS / Windows / iOS / Android / 网页",
      steps: [
        "设置 → 模型提供方，选择 OpenAI API 兼容（OpenAI API Compatible）。",
        "填入 API 域名与 API 密钥。",
        "模型名手填 gpt-4.1-mini，保存后新建对话测试。",
      ],
      fields: [
        ["模型提供方", "OpenAI API 兼容"],
        ["API 域名", `${base}/v1`],
        ["API 密钥", "sk-你的密钥"],
        ["模型", "gpt-4.1-mini"],
      ],
      note: "如果用 Chatbox 验证 key 是否可用，这是最快的路径：填完直接发一句「你好」，能出字就说明网关和密钥都通了。",
    },
    {
      id: "nextchat",
      name: "NextChat",
      desc: "可自建部署的网页聊天界面，也支持 Docker 私有化",
      status: "ok",
      badge: "支持",
      platform: "网页 / 自建 / Docker",
      steps: [
        "左下角设置 → 勾选「自定义接口」。",
        "接口地址填网关地址，API Key 填入密钥。",
        "在「模型」输入框里填入我们的模型名，多个模型用英文逗号分隔。",
        "点「检查」按钮验证，通过后关闭设置面板。",
      ],
      fields: [
        ["接口地址", `${base}/v1`],
        ["API Key", "sk-你的密钥"],
        ["模型", "gpt-4.1-mini,gpt-5.4,deepseek-chat"],
      ],
      note: "NextChat 会把模型输入框里的名字原样传给网关，名字必须和我们上架的一致，写错会直接 404 / 400。",
    },
    {
      id: "openwebui",
      name: "Open WebUI",
      desc: "可自建的 Ollama 风格前端，支持多用户、知识库、工具调用",
      status: "ok",
      badge: "支持",
      platform: "自建 / Docker",
      steps: [
        "用管理员账号登录，进入管理员面板 → 设置 → 连接（Connections）。",
        "打开 OpenAI API 开关，Base URL 填网关地址，Key 填密钥。",
        "保存后进入「模型」页，点刷新拉取模型列表。",
        "在对话页把模型切到 gpt-4.1-mini 即可使用。",
      ],
      fields: [
        ["OpenAI API", "开启"],
        ["API Base URL", `${base}/v1`],
        ["API Key", "sk-你的密钥"],
      ],
      note: "Docker 部署时容器必须能访问公网网关地址，用 localhost / 127.0.0.1 会连不上。",
    },
    {
      id: "dify",
      name: "Dify",
      desc: "LLM 应用编排平台，可把网关当模型供应商接入工作流",
      status: "ok",
      badge: "支持",
      platform: "云服务 / 自建",
      steps: [
        "设置 → 模型供应商，添加 OpenAI-API-compatible。",
        "API endpoint URL 填网关地址（到 /v1 为止），API Key 填密钥。",
        "模型名称填 gpt-4.1-mini，模型类型选 Chat / LLM。",
        "点保存时会做一次连通校验，通过后即可在应用里选择该模型。",
      ],
      fields: [
        ["模型供应商", "OpenAI-API-compatible"],
        ["API endpoint URL", `${base}/v1`],
        ["API Key", "sk-你的密钥"],
        ["模型名称", "gpt-4.1-mini（类型选 Chat）"],
      ],
      note: "工作流里如果用「工具调用」节点，建议选 gpt-4.1 系列，推理模型对 function calling 的支持有限。",
    },
    {
      id: "lobechat",
      name: "LobeChat",
      desc: "现代化聊天界面，支持插件、助手市场、多模型切换",
      status: "ok",
      badge: "支持",
      platform: "网页 / 自建 / Docker",
      steps: [
        "设置 → 语言模型 → OpenAI。",
        "填入 API Key，并在「接口代理地址」填入网关地址。",
        "在模型列表里勾选我们要用的模型，或添加自定义模型名。",
      ],
      fields: [
        ["API Key", "sk-你的密钥"],
        ["接口代理地址", `${base}/v1`],
        ["模型", "gpt-4.1-mini"],
      ],
      note: "LobeChat 的接口代理地址会自动补 /chat/completions，填到 /v1 即可。",
    },
  ];
}

/** 暂不支持清单 */
export const UNSUPPORTED: Array<{ name: string; reason: string; detail: string }> = [
  {
    name: "Claude Code",
    reason: "模型不可用",
    detail:
      "协议层我们已经提供了 /v1/messages（Anthropic 原生），但 Claude 系列模型目前全部下架、也没有上游渠道，接上去发起请求必然失败。等 Claude 渠道恢复后再开放这一页。",
  },
  {
    name: "Codex CLI",
    reason: "协议未实现",
    detail:
      "Codex 的 config.toml 里 wire_api 要设成 responses，走的是 POST /v1/responses，我们尚未实现该接口，只有 /v1/chat/completions。",
  },
  {
    name: "Gemini CLI",
    reason: "协议未实现",
    detail:
      "Gemini CLI 走 Google 原生 /v1beta/models 接口，网关未提供该路径，无法接入。",
  },
];
