export interface ApiEnvelope<T> {
  code: number;
  message: string;
  data: T;
}

export interface User {
  id: number;
  email: string;
  nickname: string;
  role: string;
  status?: string;
  balance: number;
  concurrency: number;
  referralCode?: string;
  createdAt?: string;
}

export interface AuthResult {
  token: string;
  expireHours: number;
  user: User;
}

export interface Group {
  id: number;
  name: string;
  ratio: number;
  concurrency: number;
  description?: string;
}

export interface ApiKey {
  id: number;
  userId: number;
  name: string;
  keyPrefix: string;
  groupId: number;
  groupName: string;
  ratio: number;
  quotaLimit: number;
  quotaUsed: number;
  concurrency: number;
  expiresAt?: string | null;
  status: string;
  createdAt: string;
  todayCost: number;
  monthCost: number;
}

export interface CreatedKey {
  id: number;
  key: string;
  prefix: string;
  groupId: number;
  groupName: string;
  quotaLimit: number;
  concurrency: number;
  expiresAt?: string | null;
}

export interface Model {
  id: number;
  name: string;
  vendor: string;
  groupId: number;
  groupName: string;
  ratio: number;
  inputPrice: number;
  outputPrice: number;
  cachePrice: number;
  contextLimit: number;
  endpoints: string;
  description: string;
  requests?: number;
  avgLatencyMs?: number;
  tokensPerSec?: number;
}

export interface Stats {
  requests: number;
  inputTokens: number;
  outputTokens: number;
  cachedTokens: number;
  cost: number;
  standardCost: number;
  avgLatencyMs: number;
}

export interface ModelUsage {
  model: string;
  requests: number;
  tokens: number;
  cost: number;
}

export interface RequestLog {
  id: number;
  requestId: string;
  model: string;
  endpoint: string;
  inputTokens: number;
  outputTokens: number;
  cachedTokens: number;
  cost: number;
  standardCost: number;
  latencyMs: number;
  ttfbMs: number;
  status: string;
  errorCode?: string | null;
  ip?: string;
  estimated?: boolean;
  createdAt: string;
}

export interface LedgerEntry {
  id: number;
  type: string;
  amount: number;
  balanceAfter: number;
  note: string;
  createdAt: string;
}

export interface RechargePackage {
  id: number;
  name: string;
  priceCny: number;
  creditUsd: number;
  tag?: string | null;
}

export interface Order {
  id: number;
  orderNo: string;
  packageName: string;
  amountCny: number;
  creditUsd: number;
  payMethod: string;
  status: string;
  tradeNo?: string | null;
  paidAt?: string | null;
  createdAt: string;
}

export interface DashboardData {
  balance: number;
  concurrency: number;
  keyCount: number;
  today: Stats;
  month: Stats;
  models: ModelUsage[];
  recent: RequestLog[];
  user: User;
  keyActiveCount?: number;
  totalTokens?: number;
  todayCacheRate?: number;
  historyCacheRate?: number;
  rpm?: number;
  tpm?: number;
  series?: { date: string; requests: number; tokens: number; cost: number }[];
}

/* ───────── 支付 ───────── */
export interface PayMethodInfo {
  channel: string;
  name: string;
  note?: string;
  enabled: boolean;
}

export interface PayMeta {
  methods: PayMethodInfo[];
  defaultChannel: string;
  rate: number;
  minAmountCny: number;
  maxAmountCny: number;
  orderTtlMinutes: number;
}

export interface PayOrderInfo {
  orderNo: string;
  packageId?: number | null;
  packageName: string;
  amountCny: number;
  creditUsd: number;
  amountUsdt: number;
  payMethod: string;
  channel: string;
  status: "pending" | "reviewing" | "paid" | "closed" | "refunded" | "refund_reviewing" | string;
  tradeNo?: string | null;
  payUrl?: string | null;
  qrContent?: string | null;
  expiredAt?: string | null;
  expiresIn: number;
  refundStatus?: string | null;
  refundAmount?: number | null;
  refundReason?: string | null;
  paidAt?: string | null;
  createdAt: string;
  balance?: number;
  duplicated?: boolean;
}

/* ── 控制台对话 ── */
export interface ChatConversation {
  id: number;
  title: string;
  model: string;
  messageCount: number;
  totalCost: number;
  updatedAt: string;
}

export interface ChatMessage {
  id: number;
  role: "user" | "assistant" | "system" | string;
  content: string;
  model?: string | null;
  cost?: number;
  status?: string;
  createdAt: string;
  inputTokens?: number;
  outputTokens?: number;
}
