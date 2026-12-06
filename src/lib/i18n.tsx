"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { ZH_EN } from "./i18n-zh-en";

export type Lang = "zh" | "en";

type Dict = Record<string, string>;

const zh: Dict = {
  /* ── 通用 ── */
  "common.loading": "加载中…",
  "common.save": "保存",
  "common.cancel": "取消",
  "common.confirm": "确定",
  "common.delete": "删除",
  "common.edit": "编辑",
  "common.create": "新建",
  "common.copy": "复制",
  "common.copied": "已复制",
  "common.search": "搜索",
  "common.filter": "筛选",
  "common.all": "全部",
  "common.more": "更多",
  "common.back": "返回",
  "common.next": "下一步",
  "common.refresh": "刷新",
  "common.export": "导出",
  "common.empty": "暂无数据",
  "common.retry": "重试",
  "common.close": "关闭",
  "common.yes": "是",
  "common.no": "否",
  "common.enabled": "已启用",
  "common.disabled": "已停用",
  "common.total": "合计",
  "common.status": "状态",
  "common.time": "时间",
  "common.amount": "金额",
  "common.model": "模型",
  "common.balance": "余额",
  "common.cost": "消费",
  "common.tokens": "Tokens",
  "common.requests": "请求数",
  "common.learnMore": "了解更多",
  "common.comingSoon": "即将上线",
  "common.comingSoonDesc": "该模型正在接入中，敬请期待",

  /* ── 品牌 ── */
  "brand.slogan": "AI 模型网关",

  /* ── 导航 ── */
  "nav.dashboard": "总览",
  "nav.group.overview": "概览",
  "nav.group.models": "推理接入",
  "nav.group.billing": "资金与账单",
  "nav.group.account": "账户",
  "nav.group.help": "支持",
  "nav.more": "更多",
  "nav.keys": "接入密钥",
  "nav.image": "AI 绘画",
  "nav.usage": "调用日志",
  "nav.invoices": "我的发票",
  "nav.refund": "申请退款",
  "nav.orders": "我的订单",
  "nav.redeem": "兑换",
  "nav.referral": "邀请有礼",
  "nav.profile": "个人资料",
  "nav.chat": "AI 对话",
  "nav.models": "模型矩阵",
  "nav.billing": "余额充值",
  "nav.docs": "接入文档",
  "nav.enterprise": "企业合作",
  "nav.channels": "上游渠道",
  "nav.adminOrders": "订单管理",
  "nav.group.admin": "管理",
  "nav.support": "客服",
  "nav.status": "站点检测",
  "nav.tutorial": "教程",
  "nav.collapse": "收起侧栏",
  "nav.expand": "展开侧栏",
  "nav.logout": "退出登录",
  "nav.settings": "设置",

  /* ── 顶栏 ── */
  "top.language": "语言",
  "top.theme": "主题",
  "top.theme.light": "浅色",
  "top.theme.dark": "深色",
  "top.theme.system": "跟随系统",
  "top.skin": "皮肤",
  "top.skin.jade": "翡翠",
  "top.skin.indigo": "曜蓝",
  "top.skin.amber": "琥珀",
  "top.skin.rose": "绯樱",
  "top.recharge": "充值",
  "top.user": "用户",

  /* ── 登录 ── */
  "auth.login.title": "登录控制台",
  "auth.login.subtitle": "使用邮箱与密码继续",
  "auth.login.submit": "登录",
  "auth.login.submitting": "登录中…",
  "auth.login.google": "使用 Google 继续",
  "auth.login.github": "使用 GitHub 继续",
  "auth.login.or": "或使用邮箱",
  "auth.login.noAccount": "还没有账号？",
  "auth.login.signUp": "免费注册",
  "auth.login.forgot": "忘记密码？",
  "auth.login.remember": "记住我",
  "auth.login.failed": "登录失败",
  "auth.login.success": "登录成功",

  /* ── 注册 ── */
  "auth.register.title": "创建账号",
  "auth.register.subtitle": "注册即送 $1 体验额度",
  "auth.register.submit": "创建账号",
  "auth.register.submitting": "创建中…",
  "auth.register.hasAccount": "已有账号？",
  "auth.register.signIn": "直接登录",
  "auth.register.email": "邮箱地址",
  "auth.register.password": "密码",
  "auth.register.passwordHint": "至少 8 位，建议包含字母与数字",
  "auth.register.nickname": "昵称",
  "auth.register.nicknameOptional": "昵称（选填）",
  "auth.register.agree": "我已阅读并同意",
  "auth.register.terms": "服务条款",
  "auth.register.and": "与",
  "auth.register.privacy": "隐私政策",
  "auth.register.inviteCode": "邀请码（选填）",

  /* ── 登录页左栏 ── */
  "hero.title1": "一把密钥",
  "hero.title2": "打通所有",
  "hero.titleAccent": "大模型",
  "hero.desc":
    "统一 OpenAI 与 Anthropic 双协议入口，替换 base_url 即可迁移现有代码，按 token 实时结算，账单可逐条核对。",
  "hero.f1.title": "统一接入",
  "hero.f1.desc": "一个地址覆盖 DeepSeek、通义千问、Claude、GPT 等主流模型",
  "hero.f2.title": "稳定转发",
  "hero.f2.desc": "多渠道路由、失败重试与并发闸门，99.9% 可用性",
  "hero.f3.title": "透明计费",
  "hero.f3.desc": "按 token 实时计量，每一笔消费都能追溯到请求",
  "hero.stat.models": "已接入模型",
  "hero.stat.uptime": "服务可用性",
  "hero.stat.latency": "平均首字节",

  /* ── 仪表盘 ── */
  "dash.title": "仪表盘",
  "dash.desc": "账户概览、额度消耗与调用趋势",
  "dash.balance": "账户余额",
  "dash.recharge": "充值余额",
  "dash.totalSpend": "总消费",
  "dash.colReq": "请求数",
  "dash.todayCost": "今日消费",
  "dash.todayRequests": "今日请求",
  "dash.totalTokens": "累计 Tokens",
  "dash.trend": "消耗趋势",
  "dash.quota": "额度使用",
  "dash.quickStart": "快速开始",
  "dash.copyEndpoint": "复制接口地址",

  "dash.keys": "API 密钥",
  "dash.keysHint": "共 {n} 把 · {c} 并发",
  "dash.todayReq": "今日请求",
  "dash.total": "总计",
  "dash.standard": "标准 {v}",
  "dash.todayToken": "今日 Token",
  "dash.ioHint": "输入 {i} · 输出 {o} · 缓存 {c}",
  "dash.totalToken": "累计 Token",
  "dash.allHistory": "全部历史用量",
  "dash.perf": "性能指标",
  "dash.tpmHint": "{v} TPM（近 1 分钟）",
  "dash.avgResp": "平均响应",
  "dash.avgRespHint": "今日平均响应耗时",
  "dash.todayCache": "今日缓存命中率",
  "dash.todayCacheHint": "缓存命中 token 占比",
  "dash.historyCache": "历史缓存命中率",
  "dash.historyCacheHint": "全部历史平均",
  "dash.range": "时间范围",
  "dash.last7": "近 7 天",
  "dash.last30": "近 30 天",
  "dash.byDay": "按天",
  "dash.byHour": "按小时",
  "dash.granularity": "粒度：{v}",
  "dash.trendDesc": "近 {n} 天请求与消费走势",
  "dash.detail": "明细",
  "dash.modelDist": "模型分布",
  "dash.modelDistDesc": "按实际消费排序",
  "dash.allModels": "全部模型",
  "dash.noModelData": "开始调用后，这里显示各模型消耗占比",
  "dash.noRecent": "近 7 天暂无调用",
  "dash.noRecentHint": "调用一次模型，这里会显示走势",
  "dash.recent": "最近使用",
  "dash.recentDesc": "最新 5 条调用记录",
  "dash.viewAll": "查看全部",
  "dash.noUsage": "暂无使用记录",
  "dash.noUsageHint": "开始使用 API 后，这里会显示最近的请求",
  "dash.viewExample": "查看接入示例",
  "dash.quick": "快捷操作",
  "dash.q1": "创建 API 密钥",
  "dash.q1d": "生成新的 sk- 密钥并设置分组",
  "dash.q2": "查看使用记录",
  "dash.q2d": "按模型、时间筛选调用明细",
  "dash.q3": "兑换码",
  "dash.q3d": "使用兑换码充值余额或并发",
  "dash.q4": "充值余额",
  "dash.q4d": "选择套餐，即刻到账",
  "dash.colModel": "模型",
  "dash.colToken": "Token",
  "dash.colLatency": "耗时",
  "dash.colCost": "消费",
  "dash.colTime": "时间",
  "dash.peak": "峰值 {v}",
  "dash.days": "{n} 天",
  "dash.daysShort": "天",
  "dash.lastDays": "近 {n} 天",
  "dash.totalRows": "共 {n} 条",
  "dash.loadFailed": "加载失败",

  /* ── 模型广场 ── */
  "models.title": "模型广场",
  "models.desc": "所有可调用模型与实时价格，单位：美元 / 百万 tokens",
  "models.searchPlaceholder": "搜索模型名称或厂商",
  "models.priceMode.standard": "标准价",
  "models.priceMode.recharge": "充值价",
  "models.sort.default": "默认排序",
  "models.sort.priceAsc": "价格最低",
  "models.sort.name": "名称",
  "models.input": "输入",
  "models.output": "输出",
  "models.cache": "缓存命中",
  "models.context": "上下文",
  "models.detail": "模型详情",
  "models.call": "调用示例",

  /* ── 密钥 ── */
  "keys.title": "API 密钥",
  "keys.desc": "创建与管理调用密钥，每个密钥独立计量、独立限流",
  "keys.create": "创建密钥",
  "keys.name": "密钥名称",
  "keys.key": "密钥",
  "keys.group": "分组",
  "keys.quota": "额度上限",
  "keys.used": "已用",
  "keys.concurrency": "并发",
  "keys.createdAt": "创建时间",
  "keys.lastUsed": "最后使用",
  "keys.neverUsed": "从未使用",
  "keys.deleteConfirm": "删除后使用该密钥的请求将立即失败，确认删除？",
  "keys.createdOnce": "密钥仅显示一次，请立即保存",

  /* ── 充值 ── */
  "billing.title": "充值",
  "billing.desc": "选择充值套餐，支付成功后额度实时到账",
  "billing.custom": "自定义金额",
  "billing.pay": "立即支付",
  "billing.method": "支付方式",
  "billing.alipay": "支付宝",
  "billing.usdt": "USDT",
  "billing.wechat": "微信支付",
  "billing.orders": "充值记录",

  /* ── 使用记录 ── */
  "usage.title": "使用记录",
  "usage.desc": "每一次模型调用的明细与计费",
  "usage.requestId": "请求 ID",
  "usage.latency": "耗时",
  "usage.ttfb": "首字节",
  "usage.ip": "来源 IP",
  "usage.empty": "还没有调用记录，先去创建密钥试试",
};

const en: Dict = {
  "common.loading": "Loading…",
  "common.save": "Save",
  "common.cancel": "Cancel",
  "common.confirm": "Confirm",
  "common.delete": "Delete",
  "common.edit": "Edit",
  "common.create": "Create",
  "common.copy": "Copy",
  "common.copied": "Copied",
  "common.search": "Search",
  "common.filter": "Filter",
  "common.all": "All",
  "common.more": "More",
  "common.back": "Back",
  "common.next": "Next",
  "common.refresh": "Refresh",
  "common.export": "Export",
  "common.empty": "No data",
  "common.retry": "Retry",
  "common.close": "Close",
  "common.yes": "Yes",
  "common.no": "No",
  "common.enabled": "Enabled",
  "common.disabled": "Disabled",
  "common.total": "Total",
  "common.status": "Status",
  "common.time": "Time",
  "common.amount": "Amount",
  "common.model": "Model",
  "common.balance": "Balance",
  "common.cost": "Cost",
  "common.tokens": "Tokens",
  "common.requests": "Requests",
  "common.learnMore": "Learn more",
  "common.comingSoon": "Coming soon",
  "common.comingSoonDesc": "This model is being connected",

  "brand.slogan": "AI Model Gateway",

  "nav.dashboard": "Overview",
  "nav.group.overview": "Overview",
  "nav.group.models": "Inference",
  "nav.group.billing": "Funds & Billing",
  "nav.group.account": "Account",
  "nav.group.help": "Support",
  "nav.more": "More",
  "nav.keys": "Access Keys",
  "nav.image": "Image Studio",
  "nav.usage": "Request Logs",
  "nav.invoices": "Invoices",
  "nav.refund": "Refunds",
  "nav.orders": "Orders",
  "nav.redeem": "Redeem",
  "nav.referral": "Referrals",
  "nav.profile": "Profile",
  "nav.chat": "AI Chat",
  "nav.models": "Model Matrix",
  "nav.billing": "Billing",
  "nav.docs": "API Docs",
  "nav.enterprise": "Enterprise",
  "nav.channels": "Channels",
  "nav.adminOrders": "Orders",
  "nav.group.admin": "Admin",
  "nav.support": "Support",
  "nav.status": "Status",
  "nav.tutorial": "Tutorials",
  "nav.collapse": "Collapse sidebar",
  "nav.expand": "Expand sidebar",
  "nav.logout": "Sign out",
  "nav.settings": "Settings",

  "top.language": "Language",
  "top.theme": "Theme",
  "top.theme.light": "Light",
  "top.theme.dark": "Dark",
  "top.theme.system": "System",
  "top.skin": "Skin",
  "top.skin.jade": "Jade",
  "top.skin.indigo": "Indigo",
  "top.skin.amber": "Amber",
  "top.skin.rose": "Rose",
  "top.recharge": "Top up",
  "top.user": "User",

  "auth.login.title": "Sign in",
  "auth.login.subtitle": "Continue with your email and password",
  "auth.login.submit": "Sign in",
  "auth.login.submitting": "Signing in…",
  "auth.login.google": "Continue with Google",
  "auth.login.github": "Continue with GitHub",
  "auth.login.or": "or use email",
  "auth.login.noAccount": "No account yet?",
  "auth.login.signUp": "Sign up free",
  "auth.login.forgot": "Forgot password?",
  "auth.login.remember": "Remember me",
  "auth.login.failed": "Sign in failed",
  "auth.login.success": "Signed in",

  "auth.register.title": "Create account",
  "auth.register.subtitle": "Get $1 free credit on sign up",
  "auth.register.submit": "Create account",
  "auth.register.submitting": "Creating…",
  "auth.register.hasAccount": "Already have an account?",
  "auth.register.signIn": "Sign in",
  "auth.register.email": "Email address",
  "auth.register.password": "Password",
  "auth.register.passwordHint": "At least 8 characters, letters and numbers",
  "auth.register.nickname": "Nickname",
  "auth.register.nicknameOptional": "Nickname (optional)",
  "auth.register.agree": "I agree to the",
  "auth.register.terms": "Terms of Service",
  "auth.register.and": "and",
  "auth.register.privacy": "Privacy Policy",
  "auth.register.inviteCode": "Invite code (optional)",

  "hero.title1": "One key.",
  "hero.title2": "Every",
  "hero.titleAccent": "model.",
  "hero.desc":
    "A single OpenAI- and Anthropic-compatible gateway. Swap the base_url and existing code just works — metered per token, auditable line by line.",
  "hero.f1.title": "Unified access",
  "hero.f1.desc": "DeepSeek, Qwen, Claude, GPT and more behind one endpoint",
  "hero.f2.title": "Reliable routing",
  "hero.f2.desc": "Multi-channel routing, retries and concurrency gates at 99.9% uptime",
  "hero.f3.title": "Transparent billing",
  "hero.f3.desc": "Real-time token metering, every cent traceable to a request",
  "hero.stat.models": "Models",
  "hero.stat.uptime": "Uptime",
  "hero.stat.latency": "Avg TTFB",

  "dash.title": "Dashboard",
  "dash.desc": "Account overview, spend and traffic trends",
  "dash.balance": "Balance",
  "dash.recharge": "Add credit",
  "dash.totalSpend": "Total spend",
  "dash.colReq": "Requests",
  "dash.todayCost": "Spend today",
  "dash.todayRequests": "Requests today",
  "dash.totalTokens": "Total tokens",
  "dash.trend": "Spend trend",
  "dash.quota": "Quota usage",
  "dash.quickStart": "Quick start",
  "dash.copyEndpoint": "Copy endpoint",

  "dash.keys": "API keys",
  "dash.keysHint": "{n} total · {c} concurrent",
  "dash.todayReq": "Requests today",
  "dash.total": "Total",
  "dash.standard": "Standard {v}",
  "dash.todayToken": "Tokens today",
  "dash.ioHint": "In {i} · Out {o} · Cached {c}",
  "dash.totalToken": "Lifetime tokens",
  "dash.allHistory": "All-time usage",
  "dash.perf": "Throughput",
  "dash.tpmHint": "{v} TPM (last minute)",
  "dash.avgResp": "Avg latency",
  "dash.avgRespHint": "Today's average response time",
  "dash.todayCache": "Cache hit today",
  "dash.todayCacheHint": "Cached token share",
  "dash.historyCache": "Lifetime cache hit",
  "dash.historyCacheHint": "All-time average",
  "dash.range": "Range",
  "dash.last7": "Last 7 days",
  "dash.last30": "Last 30 days",
  "dash.byDay": "Daily",
  "dash.byHour": "Hourly",
  "dash.granularity": "Granularity: {v}",
  "dash.trendDesc": "Requests and spend over {n} days",
  "dash.detail": "Details",
  "dash.modelDist": "Model mix",
  "dash.modelDistDesc": "Sorted by actual spend",
  "dash.allModels": "All models",
  "dash.noModelData": "Call the API and per-model spend shows up here",
  "dash.noRecent": "No calls in the last 7 days",
  "dash.noRecentHint": "Make one request to see the trend here",
  "dash.recent": "Recent calls",
  "dash.recentDesc": "Latest 5 requests",
  "dash.viewAll": "View all",
  "dash.noUsage": "No usage yet",
  "dash.noUsageHint": "Your most recent requests will appear here",
  "dash.viewExample": "See a request example",
  "dash.quick": "Quick actions",
  "dash.q1": "Create an API key",
  "dash.q1d": "Generate a new sk- key and pick a group",
  "dash.q2": "Browse usage",
  "dash.q2d": "Filter calls by model and time",
  "dash.q3": "Redeem a code",
  "dash.q3d": "Top up balance or concurrency with a code",
  "dash.q4": "Add credit",
  "dash.q4d": "Pick a package, credited instantly",
  "dash.colModel": "Model",
  "dash.colToken": "Tokens",
  "dash.colLatency": "Latency",
  "dash.colCost": "Cost",
  "dash.colTime": "Time",
  "dash.peak": "Peak {v}",
  "dash.days": "{n}d",
  "dash.daysShort": "d",
  "dash.lastDays": "Last {n} days",
  "dash.totalRows": "{n} rows",
  "dash.loadFailed": "Failed to load",

  "models.title": "Model Catalog",
  "models.desc": "All callable models and live pricing, in USD per 1M tokens",
  "models.searchPlaceholder": "Search by model or vendor",
  "models.priceMode.standard": "Standard",
  "models.priceMode.recharge": "Top-up",
  "models.sort.default": "Default",
  "models.sort.priceAsc": "Lowest price",
  "models.sort.name": "Name",
  "models.input": "Input",
  "models.output": "Output",
  "models.cache": "Cached",
  "models.context": "Context",
  "models.detail": "Model details",
  "models.call": "Example request",

  "keys.title": "API Keys",
  "keys.desc": "Create and manage keys; each meters and rate-limits independently",
  "keys.create": "Create key",
  "keys.name": "Key name",
  "keys.key": "Key",
  "keys.group": "Group",
  "keys.quota": "Quota limit",
  "keys.used": "Used",
  "keys.concurrency": "Concurrency",
  "keys.createdAt": "Created",
  "keys.lastUsed": "Last used",
  "keys.neverUsed": "Never used",
  "keys.deleteConfirm": "Requests using this key will fail immediately. Delete?",
  "keys.createdOnce": "The key is shown only once — save it now",

  "billing.title": "Billing",
  "billing.desc": "Pick a package; credit lands the moment payment clears",
  "billing.custom": "Custom amount",
  "billing.pay": "Pay now",
  "billing.method": "Payment method",
  "billing.alipay": "Alipay",
  "billing.usdt": "USDT",
  "billing.wechat": "WeChat Pay",
  "billing.orders": "Top-up history",

  "usage.title": "Usage",
  "usage.desc": "Every model call with detail and billing",
  "usage.requestId": "Request ID",
  "usage.latency": "Latency",
  "usage.ttfb": "TTFB",
  "usage.ip": "IP",
  "usage.empty": "No calls yet — create a key and try it",
};

const DICTS: Record<Lang, Dict> = { zh, en };

type I18nCtx = {
  lang: Lang;
  setLang: (l: Lang) => void;
  toggle: () => void;
  t: (key: string, vars?: Record<string, string | number>) => string;
  ready: boolean;
};

const Ctx = createContext<I18nCtx | null>(null);

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>("zh");
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem("app.lang") as Lang | null;
    const initial: Lang =
      saved === "en" || saved === "zh"
        ? saved
        : navigator.language.toLowerCase().startsWith("zh")
          ? "zh"
          : "en";
    setLangState(initial);
    document.documentElement.lang = initial === "zh" ? "zh-CN" : "en";
    setReady(true);
  }, []);

  const setLang = useCallback((l: Lang) => {
    setLangState(l);
    localStorage.setItem("app.lang", l);
    document.documentElement.lang = l === "zh" ? "zh-CN" : "en";
  }, []);

  const t = useCallback(
    (key: string, vars?: Record<string, string | number>) => {
      // 三级兜底：当前语言字典 → 中文字典 → 中文原文翻译表 → 原文
      let s = DICTS[lang][key] ?? DICTS.zh[key] ?? (lang === "en" ? ZH_EN[key] : undefined) ?? key;
      if (vars) {
        for (const [k, v] of Object.entries(vars)) {
          s = s.replaceAll(`{${k}}`, String(v));
        }
      }
      return s;
    },
    [lang]
  );

  const value = useMemo<I18nCtx>(
    () => ({ lang, setLang, toggle: () => setLang(lang === "zh" ? "en" : "zh"), t, ready }),
    [lang, setLang, t, ready]
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useI18n() {
  const ctx = useContext(Ctx);
  if (!ctx) {
    // 未挂载 Provider 时兜底，避免页面崩溃
    return {
      lang: "zh" as Lang,
      setLang: () => {},
      toggle: () => {},
      t: (k: string) => DICTS.zh[k] ?? k,
      ready: false,
    } satisfies I18nCtx;
  }
  return ctx;
}

export const LANGS: { code: Lang; label: string; native: string }[] = [
  { code: "zh", label: "中文", native: "简体中文" },
  { code: "en", label: "English", native: "English" },
];
