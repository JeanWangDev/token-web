import { api } from "@/services/api-client";
import type {
  ApiKey,
  ChatConversation,
  ChatMessage,
  PayMeta,
  PayOrderInfo,
  AuthResult,
  CreatedKey,
  DashboardData,
  Group,
  LedgerEntry,
  Model,
  ModelUsage,
  Order,
  RechargePackage,
  RequestLog,
  Stats,
  User,
} from "@/types/api";

/* ───────── 认证 ───────── */
export const AuthApi = {
  login: (email: string, password: string) =>
    api.request<AuthResult>("/api/auth/login", {
      method: "POST",
      data: { email, password },
      skipAuth: true,
    }),
  register: (payload: { email: string; password: string; nickname?: string; inviteCode?: string }) =>
    api.request<AuthResult>("/api/auth/register", {
      method: "POST",
      data: payload,
      skipAuth: true,
    }),
  me: () => api.request<{ user: User }>("/api/auth/me"),
};

/* ───────── 仪表盘 ───────── */
export const DashboardApi = {
  overview: () => api.request<DashboardData>("/api/dashboard"),
};

/* ───────── 密钥 ───────── */
export const KeyApi = {
  list: () => api.request<{ items: ApiKey[] }>("/api/keys"),
  create: (payload: {
    name: string;
    groupId: number;
    quotaLimit: number;
    concurrency: number;
    expireDays: number;
    customKey?: string;
  }) => api.request<CreatedKey>("/api/keys", { method: "POST", data: payload }),
  updateStatus: (id: number, status: string) =>
    api.request<unknown>(`/api/keys/${id}/status`, { method: "PUT", data: { status } }),
  updateGroup: (id: number, groupId: number) =>
    api.request<unknown>(`/api/keys/${id}/group`, { method: "PUT", data: { groupId } }),
  remove: (id: number) => api.request<unknown>(`/api/keys/${id}`, { method: "DELETE" }),
};

/* ───────── 模型 ───────── */
export const CatalogApi = {
  groups: () => api.request<{ items: Group[] }>("/api/catalog/groups"),
  models: (params: { group?: number; vendor?: string; q?: string } = {}) => {
    const query = new URLSearchParams();
    if (params.group) query.set("group", String(params.group));
    if (params.vendor) query.set("vendor", params.vendor);
    if (params.q) query.set("q", params.q);
    const suffix = query.toString() ? `?${query.toString()}` : "";
    return api.request<{ items: Model[]; vendors: string[] }>(`/api/catalog/models${suffix}`);
  },
  endpoints: () =>
    api.request<{ default: string; items: { path: string; name: string; note: string }[] }>(
      "/api/catalog/endpoints",
    ),
};

/* ───────── 上游渠道（管理员）───────── */
export type UpstreamChannel = {
  id: number;
  name: string;
  type: string;
  baseUrl: string;
  path?: string;
  proxyUrl?: string | null;
  region?: string;
  models?: string;
  weight: number;
  priority: number;
  status: string;
  healthScore: number;
  keyMasked: string;
  hasKey: boolean;
  keyUpdatedAt?: string;
  lastError?: string;
  lastProbeMs?: number;
};

export type ChannelUpsert = {
  name?: string;
  type?: string;
  baseUrl?: string;
  path?: string;
  /** 出口代理，如 http://127.0.0.1:7897；海外服务器留空 */
  proxyUrl?: string;
  region?: string;
  models?: string;
  weight?: number;
  priority?: number;
  status?: string;
  apiKey?: string;
};

export const ChannelApi = {
  list: () => api.request<{ items: UpstreamChannel[] }>("/api/admin/channels"),
  create: (data: ChannelUpsert) =>
    api.request<{ refreshed: boolean }>("/api/admin/channels", { method: "POST", data }),
  update: (id: number, data: ChannelUpsert) =>
    api.request<{ refreshed: boolean }>(`/api/admin/channels/${id}`, { method: "PUT", data }),
  remove: (id: number) => api.request<null>(`/api/admin/channels/${id}`, { method: "DELETE" }),
  probe: (id: number) =>
    api.request<{ ok: boolean; status?: number; ms: number; error?: string; sample?: string; model?: string }>(
      `/api/admin/channels/${id}/probe`,
      { method: "POST" },
    ),
};

/* ───────── 用量 ───────── */
export const UsageApi = {
  summary: (days = 7) =>
    api.request<{
      days: number;
      series: { date: string; requests: number; tokens: number; cost: number }[];
      stats: Stats;
      models: ModelUsage[];
      recent: RequestLog[];
    }>(`/api/usage/summary?days=${days}`),
  logs: (params: { model?: string; status?: string; limit?: number; offset?: number } = {}) => {
    const query = new URLSearchParams();
    if (params.model) query.set("model", params.model);
    if (params.status) query.set("status", params.status);
    query.set("limit", String(params.limit ?? 20));
    query.set("offset", String(params.offset ?? 0));
    return api.request<{ items: RequestLog[]; total: number }>(`/api/usage/logs?${query}`);
  },
  exportUrl: () => "/api/usage/export",
};

/* ───────── 账单 ───────── */
export const BillingApi = {
  packages: () => api.request<{ items: RechargePackage[] }>("/api/billing/packages"),
  createOrder: (packageId: number, payMethod: string) =>
    api.request<{
      orderNo: string;
      amountCny: number;
      creditUsd: number;
      payMethod: string;
      status: string;
    }>("/api/billing/orders", { method: "POST", data: { packageId, payMethod } }),
  pay: (orderNo: string) =>
    api.request<{ orderNo: string; status: string; creditUsd: number }>(
      `/api/billing/orders/${orderNo}/pay`,
      { method: "POST" },
    ),
  orders: () => api.request<{ items: Order[] }>("/api/billing/orders"),
  redeem: (code: string) =>
    api.request<{ creditUsd: number; concurrency: number }>("/api/billing/redeem", {
      method: "POST",
      data: { code },
    }),
  referral: () =>
    api.request<{ code: string; invited: number; reward: number; perInvite: number }>(
      "/api/billing/referral",
    ),
};

/* ───────── 支付 ───────── */
export const PayApi = {
  meta: () => api.request<PayMeta>("/api/pay/meta"),
  create: (payload: { packageId?: number; amountCny?: number; payMethod: string }) =>
    api.request<PayOrderInfo>("/api/pay/orders", { method: "POST", data: payload }),
  orders: (limit = 100) => api.request<{ items: PayOrderInfo[] }>(`/api/pay/orders?limit=${limit}`),
  detail: (orderNo: string) => api.request<PayOrderInfo>(`/api/pay/orders/${orderNo}`),
  check: (orderNo: string) =>
    api.request<PayOrderInfo>(`/api/pay/orders/${orderNo}/check`, { method: "POST" }),
  cancel: (orderNo: string) =>
    api.request<{ orderNo: string; status: string; duplicated: boolean }>(
      `/api/pay/orders/${orderNo}/cancel`,
      { method: "POST" },
    ),
  refund: (orderNo: string, reason: string) =>
    api.request<{
      orderNo: string;
      refundStatus: string;
      amountCny: number;
      balance: number;
      message: string;
    }>(`/api/pay/orders/${orderNo}/refund`, { method: "POST", data: { reason } }),
};

/* ───────── 管理端订单 ───────── */
export const AdminOrderApi = {
  list: (params: { status?: string; q?: string; page?: number; size?: number } = {}) => {
    const qs = new URLSearchParams();
    if (params.status && params.status !== "all") qs.set("status", params.status);
    if (params.q) qs.set("q", params.q);
    qs.set("page", String(params.page ?? 1));
    qs.set("size", String(params.size ?? 20));
    return api.request<{
      items: PayOrderInfo[];
      total: number;
      page: number;
      size: number;
    }>(`/api/pay/admin/orders?${qs.toString()}`);
  },
  close: (orderNo: string) =>
    api.request<{ orderNo: string; closed: boolean; status: string }>(
      `/api/pay/admin/orders/${orderNo}/close`,
      { method: "POST" },
    ),
  confirm: (orderNo: string) =>
    api.request<{ orderNo: string; status: string; duplicated: boolean }>(
      `/api/pay/admin/orders/${orderNo}/confirm`,
      { method: "POST" },
    ),
};

/* ───────── 个人资料 ───────── */
export const ProfileApi = {
  updateNickname: (nickname: string) =>
    api.request<unknown>("/api/profile/nickname", { method: "PUT", data: { nickname } }),
  updatePassword: (oldPassword: string, newPassword: string) =>
    api.request<unknown>("/api/profile/password", {
      method: "PUT",
      data: { oldPassword, newPassword },
    }),
  ledger: (limit = 20) =>
    api.request<{ items: LedgerEntry[]; balance: number }>(`/api/profile/ledger?limit=${limit}`),
};

/* ───────── 控制台对话 ───────── */
export const ChatApi = {
  conversations: () =>
    api.request<{ items: ChatConversation[] }>("/api/chat/conversations"),
  create: (model: string, title?: string) =>
    api.request<{ id: number }>("/api/chat/conversations", {
      method: "POST",
      data: { model, title },
    }),
  rename: (id: number, title: string) =>
    api.request<{ ok: boolean }>(`/api/chat/conversations/${id}`, {
      method: "PATCH",
      data: { title },
    }),
  remove: (id: number) =>
    api.request<{ ok: boolean }>(`/api/chat/conversations/${id}`, { method: "DELETE" }),
  messages: (id: number) =>
    api.request<{ items: ChatMessage[] }>(`/api/chat/conversations/${id}/messages`),
};
