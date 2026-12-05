"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Ban,
  CheckCircle2,
  Download,
  KeyRound,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  Trash2,
  Zap,
} from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { Card, CopyButton, Empty, Field, Modal, PageHeader, Pager, useToast } from "@/components/ui";
import { CatalogApi, KeyApi } from "@/services/api";
import type { ApiKey, CreatedKey, Group } from "@/types/api";
import { GATEWAY_BASE_URL } from "@/config/env";
import { dateTime, usdCost } from "@/utils/format";
import { useI18n } from "@/lib/i18n";

export default function KeysPage() {
  const { t } = useI18n();
  const [items, setItems] = useState<ApiKey[]>([]);
  const [groups, setGroups] = useState<Group[]>([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState("");
  const [groupFilter, setGroupFilter] = useState<"all" | number>("all");
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "disabled">("all");
  const [page, setPage] = useState(1);
  const [size, setSize] = useState(50);

  const [createOpen, setCreateOpen] = useState(false);
  const [created, setCreated] = useState<CreatedKey | null>(null);
  const [form, setForm] = useState({ name: "", groupId: 0, quotaLimit: 0, concurrency: 0, expireDays: 0 });
  const [saving, setSaving] = useState(false);
  const toast = useToast();

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [keys, gs] = await Promise.all([KeyApi.list(), CatalogApi.groups()]);
      setItems(keys.items ?? []);
      setGroups(gs.items ?? []);
      setForm((f) => ({ ...f, groupId: f.groupId || gs.items?.[0]?.id || 0 }));
    } catch (err) {
      toast(err instanceof Error ? err.message : t("加载失败"), "err");
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    load();
  }, [load]);

  const filtered = useMemo(() => {
    return items.filter((k) => {
      if (q && !`${k.name} ${k.keyPrefix}`.toLowerCase().includes(q.toLowerCase())) return false;
      if (groupFilter !== "all" && k.groupId !== groupFilter) return false;
      if (statusFilter !== "all" && k.status !== statusFilter) return false;
      return true;
    });
  }, [items, q, groupFilter, statusFilter]);

  const paged = filtered.slice((page - 1) * size, page * size);

  const submit = async () => {
    if (!form.name.trim()) return toast("请填写密钥名称", "err");
    setSaving(true);
    try {
      const result = await KeyApi.create({
        name: form.name.trim(),
        groupId: form.groupId,
        quotaLimit: Number(form.quotaLimit) || 0,
        concurrency: Number(form.concurrency) || 0,
        expireDays: Number(form.expireDays) || 0,
      });
      setCreated(result);
      setCreateOpen(false);
      setForm({ name: "", groupId: groups[0]?.id || 0, quotaLimit: 0, concurrency: 0, expireDays: 0 });
      await load();
      toast("密钥创建成功，请立即保存", "ok");
    } catch (err) {
      toast(err instanceof Error ? err.message : t("创建失败"), "err");
    } finally {
      setSaving(false);
    }
  };

  const toggle = async (k: ApiKey) => {
    try {
      await KeyApi.updateStatus(k.id, k.status === "active" ? "disabled" : "active");
      await load();
      toast(k.status === "active" ? t("已禁用") : t("已启用"), "ok");
    } catch (err) {
      toast(err instanceof Error ? err.message : t("操作失败"), "err");
    }
  };

  const remove = async (k: ApiKey) => {
    if (!confirm(t("确定删除密钥「{name}」？删除后不可恢复。", { name: k.name }))) return;
    try {
      await KeyApi.remove(k.id);
      await load();
      toast("已删除", "ok");
    } catch (err) {
      toast(err instanceof Error ? err.message : t("删除失败"), "err");
    }
  };

  return (
    <AppShell>
      <PageHeader
        title={t("API 密钥")}
        desc={t("管理调用凭证、分组渠道与额度限制。")}
        actions={
          <>
            <button className="btn btn-icon" onClick={load} title={t("刷新")}>
              <RefreshCw size={15} />
            </button>
            <button className="btn">{t("列设置")}</button>
            <button className="btn btn-primary" onClick={() => setCreateOpen(true)}>
              <Plus size={15} /> {t("创建密钥")}
            </button>
          </>
        }
      />

      {/* 筛选行 */}
      <div className="row" style={{ gap: 10, marginBottom: 14, flexWrap: "wrap" }}>
        <div style={{ position: "relative", flex: 1, minWidth: 240 }}>
          <Search size={15} style={{ position: "absolute", left: 12, top: 13, color: "var(--muted2)" }} />
          <input
            className="input"
            style={{ paddingLeft: 34 }}
            placeholder={t("搜索名称或 Key…")}
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setPage(1);
            }}
          />
        </div>
        <select
          className="select"
          style={{ width: 168 }}
          value={String(groupFilter)}
          onChange={(e) => {
            setGroupFilter(e.target.value === "all" ? "all" : Number(e.target.value));
            setPage(1);
          }}
        >
          <option value="all">{t("全部分组")}</option>
          {groups.map((g) => (
            <option key={g.id} value={g.id}>{t(g.name)}</option>
          ))}
        </select>
        <select
          className="select"
          style={{ width: 140 }}
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value as "all" | "active" | "disabled");
            setPage(1);
          }}
        >
          <option value="all">{t("全部状态")}</option>
          <option value="active">{t("已启用")}</option>
          <option value="disabled">{t("已禁用")}</option>
        </select>
      </div>

      {/* 端点信息条 */}
      <div className="row" style={{ gap: 10, marginBottom: 16, flexWrap: "wrap" }}>
        {[
          { label: t("API 端点"), tag: t("默认"), url: GATEWAY_BASE_URL },
          { label: "Codex Baseurl", tag: t("兼容"), url: GATEWAY_BASE_URL },
        ].map((ep) => (
          <div key={ep.label} className="row" style={{ gap: 8, padding: "7px 10px", borderRadius: 10, background: "var(--card)", border: "1px solid var(--border)" }}>
            <span style={{ fontSize: 12.5, color: "var(--muted)" }}>{ep.label}</span>
            <span className="chip chip-teal">{ep.tag}</span>
            <span className="mono" style={{ fontSize: 12.5, color: "var(--fg2)", maxWidth: 260, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
              {ep.url}
            </span>
            <CopyButton text={ep.url} className="btn btn-sm btn-icon" size={13} />
          </div>
        ))}
      </div>

      <Card>
        {loading ? (
          <div style={{ padding: 40, textAlign: "center", color: "var(--muted)", fontSize: 13 }}>{t("加载中…")}</div>
        ) : paged.length === 0 ? (
          <Empty
            text={t("还没有 API 密钥")}
            hint={t("创建后即可用一把密钥访问全部模型")}
            action={<button className="btn btn-primary" onClick={() => setCreateOpen(true)}>{t("创建第一把密钥")}</button>}
          />
        ) : (
          <>
            <div className="table-wrap">
              <table className="table wide">
                <thead>
                  <tr>
                    <th>{t("名称")}</th>
                    <th>{t("API 密钥")}</th>
                    <th>{t("分组")}</th>
                    <th style={{ textAlign: "right" }}>{t("操作")}</th>
                  </tr>
                </thead>
                <tbody>
                  {paged.map((k) => (
                    <tr key={k.id}>
                      <td>
                        <div className="row" style={{ gap: 6 }}>
                          <span style={{ color: "var(--fg)", fontWeight: 550, fontSize: 13.5 }}>{k.name}</span>
                          <span className={`chip ${k.status === "active" ? "chip-green" : "chip-red"}`} style={{ height: 18, fontSize: 10.5, padding: "0 6px" }}>
                            {k.status === "active" ? t("启用") : t("禁用")}
                          </span>
                        </div>
                        <div style={{ fontSize: 11.5, color: "var(--muted2)" }}>
                          {k.expiresAt ? t("到期 {t}", { t: dateTime(k.expiresAt) }) : t("长期")} · {t("并发")} {k.concurrency || t("继承")}
                        </div>
                      </td>
                      <td>
                        <span className="row" style={{ gap: 6 }}>
                          <code
                            className="mono"
                            style={{ fontSize: 12.5, background: "var(--card2)", border: "1px solid var(--border)", padding: "3px 8px", borderRadius: 7, color: "var(--fg2)" }}
                          >
                            {k.keyPrefix}...{String(k.id).padStart(4, "0")}
                          </code>
                          <CopyButton text={k.keyPrefix} className="btn btn-sm btn-icon" size={13} />
                        </span>
                      </td>
                      <td>
                        <span className="chip chip-green">
                          {t(k.groupName)} ×{Number(k.ratio).toFixed(2)}
                        </span>
                      </td>
                      <td>
                        <div className="row" style={{ justifyContent: "flex-end", gap: 1 }}>
                          <button className="btn btn-sm btn-icon" style={{ border: "none", background: "transparent" }} title={t("使用密钥")} onClick={() => toast("可直接在文档示例中替换为这把密钥", "info")}>
                            <Zap size={14} />
                          </button>
                          <button className="btn btn-sm btn-icon" style={{ border: "none", background: "transparent" }} title={t("导入到客户端")} onClick={() => toast("已生成客户端配置片段", "ok")}>
                            <Download size={14} />
                          </button>
                          <button className="btn btn-sm btn-icon" style={{ border: "none", background: "transparent" }} title={k.status === "active" ? t("禁用") : t("启用")} onClick={() => toggle(k)}>
                            {k.status === "active" ? <Ban size={14} /> : <CheckCircle2 size={14} />}
                          </button>
                          <button className="btn btn-sm btn-icon" style={{ border: "none", background: "transparent" }} title={t("编辑")} onClick={() => toast("编辑分组请在「分组」列调整", "info")}>
                            <Pencil size={14} />
                          </button>
                          <button className="btn btn-sm btn-icon" style={{ border: "none", background: "transparent", color: "var(--red)" }} title={t("删除")} onClick={() => remove(k)}>
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pager total={filtered.length} page={page} size={size} onPage={setPage} onSize={(s) => { setSize(s); setPage(1); }} />
          </>
        )}
      </Card>

      {/* 创建密钥 */}
      <Modal
        open={createOpen}
        title={t("创建 API 密钥")}
        onClose={() => setCreateOpen(false)}
        footer={
          <>
            <button className="btn" onClick={() => setCreateOpen(false)}>{t("取消")}</button>
            <button className="btn btn-primary" onClick={submit} disabled={saving}>
              {saving ? t("创建中…") : t("创建")}
            </button>
          </>
        }
      >
        <Field label={t("名称")} hint={t("便于区分用途，例如「生产环境」「本地调试」")}>
          <input className="input" placeholder={t("例如：生产环境")} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
        </Field>
        <Field label={t("分组")} hint={t("分组决定渠道倍率与可用模型")}>
          <select className="select" value={form.groupId} onChange={(e) => setForm({ ...form, groupId: Number(e.target.value) })}>
            {groups.map((g) => (
              <option key={g.id} value={g.id}>
                {t(g.name)} · {t("倍率")} ×{Number(g.ratio).toFixed(2)}
              </option>
            ))}
          </select>
        </Field>
        <div className="grid g2" style={{ gap: 14 }}>
          <Field label={t("额度上限（$）")} hint={t("0 表示不限制")}>
            <input className="input" type="number" min={0} step="0.01" value={form.quotaLimit} onChange={(e) => setForm({ ...form, quotaLimit: Number(e.target.value) })} />
          </Field>
          <Field label={t("并发数")} hint={t("0 表示继承账号并发")}>
            <input className="input" type="number" min={0} value={form.concurrency} onChange={(e) => setForm({ ...form, concurrency: Number(e.target.value) })} />
          </Field>
        </div>
        <Field label={t("有效期（天）")} hint={t("0 表示永不过期")}>
          <input className="input" type="number" min={0} value={form.expireDays} onChange={(e) => setForm({ ...form, expireDays: Number(e.target.value) })} />
        </Field>
      </Modal>

      {/* 创建结果 */}
      <Modal
        open={!!created}
        title={t("密钥创建成功")}
        onClose={() => setCreated(null)}
        footer={<button className="btn btn-primary" onClick={() => setCreated(null)}>{t("我已保存")}</button>}
      >
        <div className="row" style={{ gap: 8, marginBottom: 12, color: "var(--orange)", fontSize: 12.5 }}>
          <ShieldCheck size={15} /> {t("完整密钥仅显示一次，请立即复制保存。")}
        </div>
        <div
          className="row"
          style={{ gap: 8, padding: 12, borderRadius: 10, background: "var(--card2)", border: "1px solid var(--border)" }}
        >
          <code className="mono" style={{ fontSize: 12.5, wordBreak: "break-all", flex: 1 }}>{created?.key}</code>
          <CopyButton text={created?.key ?? ""} className="btn btn-sm btn-icon" />
        </div>
        <div style={{ fontSize: 12, color: "var(--muted)", marginTop: 12 }}>
          {t("分组")}：{created?.groupName} · {t("额度")}：{created?.quotaLimit ? `$${created.quotaLimit}` : t("不限")} · {t("并发")}：{created?.concurrency || t("继承")}
        </div>
      </Modal>
    </AppShell>
  );
}
