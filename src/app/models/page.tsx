"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  Grid2x2,
  List,
  RefreshCw,
  Search,
  SlidersHorizontal,
  Sparkles,
  Sun,
} from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { Card, CopyButton, Empty, Modal, Segmented, useToast } from "@/components/ui";
import { CatalogApi } from "@/services/api";
import type { Model } from "@/types/api";
import { useI18n } from "@/lib/i18n";

const VENDOR_TONE: Record<string, string> = {
  Anthropic: "chip-orange",
  OpenAI: "chip-green",
  Google: "chip-blue",
  DeepSeek: "chip-purple",
  Alibaba: "chip-orange",
  Meta: "chip-blue",
};

export default function ModelsPage() {
  const { t } = useI18n();
  const [models, setModels] = useState<Model[]>([]);
  const [vendors, setVendors] = useState<string[]>([]);
  const [q, setQ] = useState("");
  const [vendor, setVendor] = useState("all");
  const [priceMode, setPriceMode] = useState<"standard" | "recharge">("standard");
  const [unit, setUnit] = useState<"1M" | "1K">("1M");
  const [layout, setLayout] = useState<"grid" | "list">("grid");
  const [sort, setSort] = useState("default");
  const [loading, setLoading] = useState(true);
  const [detail, setDetail] = useState<Model | null>(null);
  const toast = useToast();

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await CatalogApi.models();
      setModels(res.items ?? []);
      setVendors(res.vendors ?? []);
    } catch (err) {
      toast(err instanceof Error ? err.message : t("加载失败"), "err");
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    load();
  }, [load]);

  const list = useMemo(() => {
    let rows = models.filter((m) => {
      if (vendor !== "all" && m.vendor !== vendor) return false;
      if (!q) return true;
      const hay = `${m.name} ${m.vendor} ${m.groupName} ${m.endpoints} ${m.description ?? ""}`.toLowerCase();
      return hay.includes(q.toLowerCase());
    });
    if (sort === "ratio") rows = [...rows].sort((a, b) => a.ratio - b.ratio);
    if (sort === "name") rows = [...rows].sort((a, b) => a.name.localeCompare(b.name));
    if (sort === "usage") rows = [...rows].sort((a, b) => (b.requests ?? 0) - (a.requests ?? 0));
    return rows;
  }, [models, q, vendor, sort]);

  const price = (v: number) => {
    const base = unit === "1M" ? v : v / 1000;
    const factor = priceMode === "standard" ? 1 : 1.05;
    return (base * factor).toFixed(unit === "1M" ? 2 : 4);
  };

  const discount = (ratio: number) => {
    if (!ratio || ratio >= 1) return null;
    return t("省 {p}%", { p: ((1 - ratio) * 100).toFixed(0) });
  };

  return (
    <AppShell>
      {/* Hero */}
      <div style={{ textAlign: "center", padding: "26px 0 20px" }}>
        <h1 style={{ margin: 0, fontSize: 30, fontWeight: 750, letterSpacing: "-0.03em" }}>{t("模型广场")}</h1>
        <p style={{ margin: "10px 0 4px", fontSize: 14, color: "var(--muted)" }}>
          {t("本站当前已启用")} <b style={{ color: "var(--primary-text)" }}>{models.length}</b> {t("个模型")}
        </p>
        <p style={{ margin: 0, fontSize: 12.5, color: "var(--muted2)" }}>
          {t("一个地址、一把密钥，统一接入 Claude / GPT / Gemini 等主流模型")}
        </p>
      </div>

      <div style={{ position: "relative", maxWidth: 720, margin: "0 auto 16px" }}>
        <Search size={17} style={{ position: "absolute", left: 18, top: 17, color: "var(--muted2)" }} />
        <input
          className="input"
          style={{ height: 52, paddingLeft: 46, paddingRight: 70, borderRadius: 14, fontSize: 14 }}
          placeholder={t("搜索模型名称、供应商、端点或标签…")}
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
        <span className="chip" style={{ position: "absolute", right: 14, top: 15 }}>⌘K</span>
      </div>

      {/* 工具条 */}
      <Card style={{ padding: "10px 14px", marginBottom: 18 }}>
        <div className="between" style={{ flexWrap: "wrap", gap: 10 }}>
          <div className="row" style={{ gap: 8, flexWrap: "wrap" }}>
            <button className="btn btn-sm">
              <SlidersHorizontal size={13} /> {t("筛选")}
            </button>
            <select className="select" style={{ width: 140, height: 32, fontSize: 12.5 }} value={vendor} onChange={(e) => setVendor(e.target.value)}>
              <option value="all">{t("全部供应商")}</option>
              {vendors.map((v) => (
                <option key={v} value={v}>{v}</option>
              ))}
            </select>
            <span className="chip">{t("{n} 个模型", { n: list.length })}</span>
            <span className="chip chip-teal">{t("计费说明")}</span>
          </div>
          <div className="row" style={{ gap: 8, flexWrap: "wrap" }}>
            <Segmented
              value={priceMode}
              size="sm"
              onChange={setPriceMode}
              options={[
                { value: "standard", label: t("标准") },
                { value: "recharge", label: t("充值") },
              ]}
            />
            <Segmented
              value={unit}
              size="sm"
              onChange={setUnit}
              options={[
                { value: "1M", label: "/1M" },
                { value: "1K", label: "/1K" },
              ]}
            />
            <select className="select" style={{ width: 118, height: 32, fontSize: 12.5 }} value={sort} onChange={(e) => setSort(e.target.value)}>
              <option value="default">{t("默认排序")}</option>
              <option value="ratio">{t("倍率最低")}</option>
              <option value="usage">{t("调用最多")}</option>
              <option value="name">{t("名称 A-Z")}</option>
            </select>
            <div className="row" style={{ gap: 2, padding: 2, border: "1px solid var(--border)", borderRadius: 9 }}>
              <button className="btn btn-sm btn-icon" style={{ border: "none", background: layout === "grid" ? "var(--primary-soft)" : "transparent" }} onClick={() => setLayout("grid")}>
                <Grid2x2 size={13} />
              </button>
              <button className="btn btn-sm btn-icon" style={{ border: "none", background: layout === "list" ? "var(--primary-soft)" : "transparent" }} onClick={() => setLayout("list")}>
                <List size={13} />
              </button>
            </div>
            <button className="btn btn-sm btn-icon" onClick={load} title={t("刷新")}>
              <RefreshCw size={13} />
            </button>
          </div>
        </div>
      </Card>

      {loading ? (
        <div style={{ padding: 60, textAlign: "center", color: "var(--muted)" }}>{t("加载中…")}</div>
      ) : list.length === 0 ? (
        <Card><Empty text={t("没有匹配的模型")} hint={t("换个关键词或切换供应商筛选试试")} /></Card>
      ) : (
        <div className={`grid ${layout === "grid" ? "g2" : ""}`} style={{ gap: layout === "grid" ? 18 : 12 }}>
          {list.map((m) => {
            const badge = discount(m.ratio);
            const endpoints = (m.endpoints ?? "").split(",").map((s) => s.trim()).filter(Boolean);
            const uptime = 99.9 - (Number(m.avgLatencyMs ?? 0) > 3000 ? 0.5 : 0.02);
            return (
              <Card key={m.id} style={{ padding: 18 }}>
                <div className="between" style={{ alignItems: "flex-start", gap: 12 }}>
                  <div className="row" style={{ gap: 10, alignItems: "flex-start" }}>
                    <span
                      style={{
                        width: 38, height: 38, borderRadius: 11, display: "grid", placeItems: "center",
                        background: "linear-gradient(135deg, #fef3c7, #fde68a)", color: "#b45309", flexShrink: 0,
                      }}
                    >
                      <Sun size={19} />
                    </span>
                    <div>
                      <div className="row" style={{ gap: 6, flexWrap: "wrap" }}>
                        <span className="mono" style={{ fontSize: 14.5, fontWeight: 700, color: "var(--fg)" }}>{m.name}</span>
                        {badge ? <span className="chip chip-pink">{badge}</span> : null}
                      </div>
                      <div className="row" style={{ gap: 6, marginTop: 5 }}>
                        <span className={`chip ${VENDOR_TONE[m.vendor] ?? "chip-blue"}`}>{t(m.vendor)}</span>
                        <span className="chip">{t(m.groupName)}</span>
                      </div>
                    </div>
                  </div>
                  <span className="chip chip-teal" style={{ flexShrink: 0 }}>{m.contextLimit ? t("{n}K 上下文", { n: Math.round(m.contextLimit / 1000) }) : t("标准上下文")}</span>
                </div>

                <p style={{ margin: "12px 0 12px", fontSize: 12.5, color: "var(--muted)", lineHeight: 1.6, minHeight: 38 }}>
                  {t(m.description ?? "") || t("{v} 提供的主力模型，支持流式输出与工具调用。", { v: m.vendor })}
                </p>

                <div className="row" style={{ gap: 6, marginBottom: 12 }}>
                  <span className="chip chip-green">{t("按量计费")}</span>
                  <span className="chip">{t("动态计费")}</span>
                </div>

                <div className="grid g3" style={{ gap: 8, padding: "10px 12px", borderRadius: 10, background: "var(--card2)", marginBottom: 12 }}>
                  {[
                    { k: t("输入"), v: m.inputPrice },
                    { k: t("输出"), v: m.outputPrice },
                    { k: t("缓存"), v: m.cachePrice },
                  ].map((p) => (
                    <div key={p.k}>
                      <div style={{ fontSize: 11, color: "var(--muted2)" }}>{p.k}</div>
                      <div className="num" style={{ fontSize: 13.5, fontWeight: 650, color: "var(--fg)" }}>
                        ${price(Number(p.v ?? 0))}
                      </div>
                      <div style={{ fontSize: 10, color: "var(--muted2)" }}>/{unit}</div>
                    </div>
                  ))}
                </div>

                <div className="row" style={{ gap: 6, flexWrap: "wrap", marginBottom: 12 }}>
                  <span className="chip chip-green">{t(m.groupName)} ×{Number(m.ratio).toFixed(2)}</span>
                  {endpoints.slice(0, 2).map((e, i) => (
                    <span key={e} className={`chip ${i === 0 ? "chip-purple" : "chip-blue"}`}>{e}</span>
                  ))}
                  {endpoints.length > 2 ? <span className="chip">+{endpoints.length - 2}</span> : null}
                </div>

                <div style={{ paddingTop: 12, borderTop: "1px solid var(--border-soft)" }}>
                  <div className="between" style={{ gap: 8 }}>
                    <div className="row" style={{ gap: 8, fontSize: 11.5, color: "var(--muted)", flexWrap: "wrap" }}>
                      <span className="row" style={{ gap: 4 }}><span className="live-dot" /> {t("状态")} {uptime.toFixed(2)}%</span>
                      <span>{t("延迟")} <b className="num" style={{ color: "var(--fg2)" }}>{((m.avgLatencyMs ?? 0) / 1000).toFixed(2)}s</b></span>
                      <span>{t("吞吐")} <b className="num" style={{ color: "var(--fg2)" }}>{m.tokensPerSec ?? 0}t/s</b></span>
                    </div>
                    <button className="btn btn-sm" onClick={() => setDetail(m)} style={{ flexShrink: 0 }}>
                      {t("详情")} <ArrowRight size={12} />
                    </button>
                  </div>
                  <div style={{ height: 3, borderRadius: 3, marginTop: 8, background: "var(--card2)", overflow: "hidden" }}>
                    <div style={{ width: `${uptime}%`, height: "100%", background: "linear-gradient(90deg,#34d399,#0d9488)" }} />
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <Modal open={!!detail} title={detail?.name ?? t("模型详情")} onClose={() => setDetail(null)} width={620}>
        {detail ? (
          <div className="stack" style={{ gap: 14 }}>
            <div className="row" style={{ gap: 8, flexWrap: "wrap" }}>
              <span className="chip chip-teal">{detail.vendor}</span>
              <span className="chip chip-green">{detail.groupName} ×{Number(detail.ratio).toFixed(2)}</span>
              {(detail.endpoints ?? "").split(",").filter(Boolean).map((e) => (
                <span key={e} className="chip">{e.trim()}</span>
              ))}
            </div>
            <p style={{ margin: 0, fontSize: 13, color: "var(--muted)", lineHeight: 1.7 }}>{detail.description}</p>
            <div className="grid g3" style={{ gap: 10 }}>
              {[
                { k: t("输入价格"), v: detail.inputPrice },
                { k: t("输出价格"), v: detail.outputPrice },
                { k: t("缓存价格"), v: detail.cachePrice },
              ].map((p) => (
                <div key={p.k} style={{ padding: 12, borderRadius: 10, background: "var(--card2)" }}>
                  <div style={{ fontSize: 11.5, color: "var(--muted2)" }}>{p.k}</div>
                  <div className="num" style={{ fontSize: 15, fontWeight: 700 }}>${price(Number(p.v ?? 0))}<span style={{ fontSize: 11, fontWeight: 400, color: "var(--muted2)" }}> / 1M tokens</span></div>
                </div>
              ))}
            </div>
            <div>
              <div className="label">{t("调用示例")}</div>
              <div className="row" style={{ gap: 8, padding: 12, borderRadius: 10, background: "var(--card2)", border: "1px solid var(--border)" }}>
                <code className="mono" style={{ fontSize: 11.5, flex: 1, whiteSpace: "pre-wrap", color: "var(--fg2)" }}>
{`curl https://api.example.com/v1/chat/completions \\
  -H "Authorization: Bearer sk-..." \\
  -d '{"model":"${detail.name}","stream":true,
       "messages":[{"role":"user","content":"hi"}]}'`}
                </code>
                <CopyButton text={`curl https://api.example.com/v1/chat/completions -H "Authorization: Bearer sk-..." -d '{"model":"${detail.name}","messages":[{"role":"user","content":"hi"}]}'`} className="btn btn-sm btn-icon" />
              </div>
            </div>
          </div>
        ) : null}
      </Modal>
    </AppShell>
  );
}
