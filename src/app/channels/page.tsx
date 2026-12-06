"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  Activity,
  KeyRound,
  Pencil,
  Plus,
  RefreshCw,
  ShieldCheck,
  Trash2,
  Zap,
} from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { Card, CardHead, Empty, Field, Modal, PageHeader, useToast } from "@/components/ui";
import { ChannelApi, type ChannelUpsert, type UpstreamChannel } from "@/services/api";
import { useAuthStore } from "@/stores/use-auth-store";
import { useI18n } from "@/lib/i18n";

const TYPE_LABEL: Record<string, string> = {
  openai: "OpenAI 兼容",
  anthropic: "Anthropic",
  bedrock: "Bedrock",
};

type Draft = Required<Pick<ChannelUpsert, "name" | "type" | "baseUrl" | "path" | "models">> & {
  proxyUrl: string;
  priority: number;
  weight: number;
  status: string;
  apiKey: string;
};

const EMPTY: Draft = {
  name: "",
  type: "openai",
  baseUrl: "",
  path: "/chat/completions",
  proxyUrl: "",
  models: "",
  priority: 10,
  weight: 100,
  status: "active",
  apiKey: "",
};

export default function ChannelsPage() {
  const { t } = useI18n();
  const user = useAuthStore((s) => s.user);
  const [items, setItems] = useState<UpstreamChannel[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<number | null>(null);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<UpstreamChannel | null>(null);
  const [draft, setDraft] = useState<Draft>(EMPTY);
  const [saving, setSaving] = useState(false);
  const toast = useToast();

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await ChannelApi.list();
      setItems(res.items ?? []);
    } catch (err) {
      toast(err instanceof Error ? err.message : t("加载失败"), "err");
    } finally {
      setLoading(false);
    }
  }, [toast, t]);

  useEffect(() => {
    load();
  }, [load]);

  const stats = useMemo(() => {
    const withKey = items.filter((c) => c.hasKey && c.status === "active").length;
    const avg = items.length
      ? items.reduce((s, c) => s + Number(c.healthScore ?? 0), 0) / items.length
      : 0;
    const broken = items.filter((c) => !!c.lastError).length;
    return { total: items.length, withKey, avg, broken };
  }, [items]);

  function openCreate() {
    setEditing(null);
    setDraft(EMPTY);
    setOpen(true);
  }

  function openEdit(c: UpstreamChannel) {
    setEditing(c);
    setDraft({
      name: c.name,
      type: c.type || "openai",
      baseUrl: c.baseUrl || "",
      path: c.path || (c.type === "anthropic" ? "/messages" : "/chat/completions"),
      proxyUrl: c.proxyUrl || "",
      models: c.models || "",
      priority: c.priority ?? 10,
      weight: c.weight ?? 100,
      status: c.status || "active",
      apiKey: "",
    });
    setOpen(true);
  }

  async function save() {
    if (!draft.name.trim()) return toast("请填写渠道名称", "err");
    if (!draft.baseUrl.trim()) return toast("请填写 base URL", "err");
    setSaving(true);
    try {
      if (editing) {
        await ChannelApi.update(editing.id, { ...draft, apiKey: draft.apiKey || undefined });
        toast("已更新，立即生效", "ok");
      } else {
        await ChannelApi.create({ ...draft });
        toast("渠道已创建，立即参与路由", "ok");
      }
      setOpen(false);
      await load();
    } catch (err) {
      toast(err instanceof Error ? err.message : "保存失败", "err");
    } finally {
      setSaving(false);
    }
  }

  async function toggle(c: UpstreamChannel) {
    setBusy(c.id);
    try {
      await ChannelApi.update(c.id, { status: c.status === "active" ? "disabled" : "active" });
      await load();
    } catch (err) {
      toast(err instanceof Error ? err.message : "操作失败", "err");
    } finally {
      setBusy(null);
    }
  }

  async function probe(c: UpstreamChannel) {
    setBusy(c.id);
    try {
      const r = await ChannelApi.probe(c.id);
      toast(
        r.ok ? `探活成功 · ${r.status} · ${r.ms}ms` : `探活失败 · ${r.error || r.status}`,
        r.ok ? "ok" : "err",
      );
      await load();
    } catch (err) {
      toast(err instanceof Error ? err.message : "探活失败", "err");
    } finally {
      setBusy(null);
    }
  }

  async function remove(c: UpstreamChannel) {
    if (!window.confirm(`删除渠道「${c.name}」？该渠道上的模型会失去这条上游。`)) return;
    setBusy(c.id);
    try {
      await ChannelApi.remove(c.id);
      toast("已删除", "ok");
      await load();
    } catch (err) {
      toast(err instanceof Error ? err.message : "删除失败", "err");
    } finally {
      setBusy(null);
    }
  }

  const isAdmin = user?.role === "admin";

  return (
    <AppShell>
      <PageHeader
        title={t("nav.channels")}
        desc="上游渠道与密钥都落在数据库里：密钥以 AES-256-GCM 密文存储，主密钥只存在服务端环境变量；改完立刻生效，不用重启。"
        actions={
          <>
            <button className="btn btn-sm" onClick={load} disabled={loading}>
              <RefreshCw size={13} className={loading ? "spin" : undefined} /> 刷新
            </button>
            <button className="btn btn-sm btn-primary" onClick={openCreate} disabled={!isAdmin}>
              <Plus size={14} /> 新建渠道
            </button>
          </>
        }
      />

      {!isAdmin ? (
        <Card>
          <Empty text="只有管理员可以管理上游渠道" hint="当前账号没有 admin 角色" />
        </Card>
      ) : (
        <>
          <div className="grid" style={{ gridTemplateColumns: "repeat(auto-fit,minmax(190px,1fr))", gap: 14, marginBottom: 16 }}>
            {[
              { k: "渠道总数", v: String(stats.total), icon: <Activity size={15} />, note: "含停用" },
              { k: "可用密钥", v: String(stats.withKey), icon: <KeyRound size={15} />, note: "启用且已配密钥" },
              { k: "平均健康分", v: stats.avg.toFixed(1), icon: <ShieldCheck size={15} />, note: "失败自动扣分" },
              { k: "最近报错", v: String(stats.broken), icon: <AlertTriangle size={15} />, note: "需要关注" },
            ].map((s) => (
              <Card key={s.k} style={{ padding: 16 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8, color: "var(--muted2)", fontSize: 12 }}>
                  {s.icon}
                  {s.k}
                </div>
                <div style={{ fontSize: 26, fontWeight: 700, letterSpacing: "-.02em", margin: "6px 0 2px" }}>{s.v}</div>
                <div style={{ fontSize: 11.5, color: "var(--muted2)" }}>{s.note}</div>
              </Card>
            ))}
          </div>

          <Card>
            <CardHead
              title="渠道列表"
              sub="按 priority 升序尝试，同优先级按 weight 高到低；失败自动切下一条并回写健康分"
              icon={<Zap size={15} />}
            />
            {items.length === 0 && !loading ? (
              <Empty text="还没有配置上游渠道" hint="新建一条渠道即可开始真实转发" />
            ) : (
              <div className="table-wrap">
                <table className="table" style={{ tableLayout: "fixed", width: "100%" }}>
                  <thead>
                    <tr>
                      <th style={{ width: 190 }}>渠道</th>
                      <th>端点</th>
                      <th style={{ width: 170 }}>承载模型</th>
                      <th style={{ width: 96 }}>优先级</th>
                      <th style={{ width: 116 }}>健康</th>
                      <th style={{ textAlign: "right" }}>操作</th>
                    </tr>
                  </thead>
                  <tbody>
                    {items.map((c) => (
                      <tr key={c.id} data-dim={c.status !== "active"}>
                        <td>
                          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                            <span
                              style={{
                                width: 7,
                                height: 7,
                                borderRadius: 99,
                                background:
                                  c.status !== "active"
                                    ? "var(--muted2)"
                                    : c.hasKey
                                      ? "var(--green)"
                                      : "#e0a93a",
                                flexShrink: 0,
                              }}
                            />
                            <div>
                              <div style={{ fontWeight: 600 }}>{c.name}</div>
                              <div style={{ fontSize: 11, color: "var(--muted2)" }}>
                                {TYPE_LABEL[c.type] || c.type}
                                {c.region ? ` · ${c.region}` : ""}
                                {c.status !== "active" ? " · 已停用" : ""}
                              </div>
                              <div
                                className="mono"
                                style={{ fontSize: 10.5, color: c.hasKey ? "var(--muted2)" : "var(--red)" }}
                              >
                                {c.hasKey ? c.keyMasked : "未配置密钥"}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td>
                          <div
                            className="mono"
                            style={{
                              fontSize: 11.5,
                              overflow: "hidden",
                              textOverflow: "ellipsis",
                              whiteSpace: "nowrap",
                            }}
                            title={c.baseUrl}
                          >
                            {c.baseUrl}
                          </div>
                          <div className="mono" style={{ fontSize: 10.5, color: "var(--muted2)" }}>
                            {c.path || "/chat/completions"}
                          </div>
                        </td>
                        <td style={{ maxWidth: 220 }}>
                          <div style={{ display: "flex", flexWrap: "wrap", gap: 4 }}>
                            {(c.models || "")
                              .split(",")
                              .filter(Boolean)
                              .slice(0, 4)
                              .map((m) => (
                                <span key={m} className="chip" style={{ fontSize: 10.5 }}>
                                  {m}
                                </span>
                              ))}
                            {(c.models || "").split(",").filter(Boolean).length > 4 ? (
                              <span style={{ fontSize: 10.5, color: "var(--muted2)" }}>
                                +{(c.models || "").split(",").filter(Boolean).length - 4}
                              </span>
                            ) : null}
                          </div>
                        </td>
                        <td className="mono" style={{ fontSize: 12 }}>
                          P{c.priority} / W{c.weight}
                        </td>
                        <td>
                          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                            <div
                              style={{
                                width: 54,
                                height: 3,
                                borderRadius: 2,
                                background: "var(--border)",
                                overflow: "hidden",
                              }}
                            >
                              <span
                                style={{
                                  display: "block",
                                  height: "100%",
                                  width: `${Math.max(0, Math.min(100, Number(c.healthScore ?? 0)))}%`,
                                  background:
                                    Number(c.healthScore) >= 95
                                      ? "var(--green)"
                                      : Number(c.healthScore) >= 80
                                        ? "#e0a93a"
                                        : "var(--red)",
                                }}
                              />
                            </div>
                            <span className="mono" style={{ fontSize: 11.5 }}>
                              {Number(c.healthScore ?? 0).toFixed(1)}
                            </span>
                          </div>
                          {c.lastError ? (
                            <div
                              style={{
                                fontSize: 10.5,
                                color: "var(--red)",
                                maxWidth: 180,
                                overflow: "hidden",
                                textOverflow: "ellipsis",
                                whiteSpace: "nowrap",
                              }}
                              title={c.lastError}
                            >
                              {c.lastError}
                            </div>
                          ) : c.lastProbeMs ? (
                            <div style={{ fontSize: 10.5, color: "var(--muted2)" }}>探活 {c.lastProbeMs}ms</div>
                          ) : null}
                        </td>
                        <td>
                          <div style={{ display: "flex", gap: 4, justifyContent: "flex-end" }}>
                            <button
                              className="btn btn-xs"
                              onClick={() => probe(c)}
                              disabled={busy === c.id || !c.hasKey}
                              title="真发一条 1-token 请求"
                            >
                              <Activity size={12} /> 探活
                            </button>
                            <button className="btn btn-xs" onClick={() => openEdit(c)} title="改配置 / 换密钥">
                              <Pencil size={12} />
                            </button>
                            <button className="btn btn-xs" onClick={() => toggle(c)} disabled={busy === c.id}>
                              {c.status === "active" ? "停用" : "启用"}
                            </button>
                            <button className="btn btn-xs btn-danger" onClick={() => remove(c)} disabled={busy === c.id}>
                              <Trash2 size={12} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>

          <Card style={{ marginTop: 16, padding: 18 }}>
            <div style={{ fontSize: 13, fontWeight: 620, marginBottom: 8 }}>密钥是怎么存的</div>
            <ul style={{ margin: 0, paddingLeft: 18, fontSize: 12, lineHeight: 1.9, color: "var(--muted)" }}>
              <li>
                明文只在「写入」和「调用上游」两个瞬间出现：写入时用主密钥加密后存进
                <span className="mono"> channels.api_key_enc</span>，调用时在内存里解密。
              </li>
              <li>
                主密钥来自服务端环境变量 <span className="mono">TOKEN_SECRET_KEY</span>，<b>不入库</b>——数据库备份单独泄露时拿到的只是密文。
              </li>
              <li>接口只返回掩码（sk-abc****wxyz），前端永远拿不到完整密钥；换密钥不需要重启进程。</li>
            </ul>
          </Card>
        </>
      )}

      <Modal
        open={open}
        title={editing ? "编辑渠道" : "新建渠道"}
        onClose={() => setOpen(false)}
        footer={
          <>
            <button className="btn" onClick={() => setOpen(false)}>
              取消
            </button>
            <button className="btn btn-primary" onClick={save} disabled={saving}>
              {saving ? "保存中…" : "保存"}
            </button>
          </>
        }
      >
        <Field label="渠道名称">
          <input className="input" value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} placeholder="例如 DeepSeek 官方 / 百炼-北京" />
        </Field>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
          <Field label="协议类型">
            <select className="select" value={draft.type} onChange={(e) => setDraft({ ...draft, type: e.target.value })}>
              <option value="openai">OpenAI 兼容</option>
              <option value="anthropic">Anthropic</option>
            </select>
          </Field>
          <Field label="请求路径">
            <input className="input mono" value={draft.path} onChange={(e) => setDraft({ ...draft, path: e.target.value })} />
          </Field>
        </div>
        <Field label="Base URL" hint="不含路径，例如 https://api.deepseek.com/v1">
          <input className="input mono" value={draft.baseUrl} onChange={(e) => setDraft({ ...draft, baseUrl: e.target.value })} />
        </Field>
        <Field label="出口代理（可选）" hint="本地联调 OpenAI 时填 http://127.0.0.1:7897；服务器直连则留空">
          <input className="input mono" value={draft.proxyUrl} onChange={(e) => setDraft({ ...draft, proxyUrl: e.target.value })} placeholder="http://127.0.0.1:7897" />
        </Field>
        <Field label="承载模型" hint="逗号分隔；需要改上游模型名时写 local=upstream">
          <input className="input mono" value={draft.models} onChange={(e) => setDraft({ ...draft, models: e.target.value })} placeholder="deepseek-flash,deepseek-v4-pro" />
        </Field>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
          <Field label="优先级" hint="数字小优先">
            <input className="input" type="number" value={draft.priority} onChange={(e) => setDraft({ ...draft, priority: Number(e.target.value) })} />
          </Field>
          <Field label="权重" hint="同优先级时的排序">
            <input className="input" type="number" value={draft.weight} onChange={(e) => setDraft({ ...draft, weight: Number(e.target.value) })} />
          </Field>
        </div>
        <Field
          label={editing ? "替换密钥（留空不改）" : "上游 API Key"}
          hint="加密后入库，保存后不可再查看，只能整体替换"
        >
          <input
            className="input mono"
            type="password"
            value={draft.apiKey}
            onChange={(e) => setDraft({ ...draft, apiKey: e.target.value })}
            placeholder={editing ? "留空表示不修改" : "sk-..."}
          />
        </Field>
      </Modal>
    </AppShell>
  );
}
