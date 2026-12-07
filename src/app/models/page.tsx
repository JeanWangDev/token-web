"use client";

import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, ArrowUpRight, Check, Copy, RefreshCw, Search, X } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { useToast } from "@/components/ui";
import { CatalogApi } from "@/services/api";
import type { Model } from "@/types/api";
import { useI18n } from "@/lib/i18n";
import { GATEWAY_BASE_URL } from "@/config/env";
import Link from "next/link";
import {
  BILLING_RULES,
  CAP_META,
  MONTHLY_TIERS,
  TIME_RULES,
  VENDOR_MARK,
  VENDOR_META,
  discountOf,
  resolveOfficial,
  resolvePerf,
  resolveProfile,
  type CapKey,
  type ModelProfile,
} from "@/data/model-profiles";

const CAP_FILTERS: CapKey[] = ["reasoning", "coding", "vision", "tools", "long", "cheap", "fast"];

function fmtCtx(n: number) {
  if (!n) return "—";
  if (n >= 1000000) return `${(n / 1000000).toFixed(n % 1000000 === 0 ? 0 : 1)}M`;
  return `${Math.round(n / 1000)}K`;
}

function money(v: number) {
  if (!v) return "0";
  return v >= 1 ? v.toFixed(2) : v.toFixed(3);
}

const PEAK_LABEL: Record<keyof ModelProfile["rating"], [string, string]> = {
  reasoning: ["推理", "reasoning"],
  coding: ["代码", "coding"],
  chinese: ["中文", "Chinese"],
  speed: ["速度", "speed"],
  value: ["性价比", "value"],
};

/** 该模型最强的一维，直接显示「标签 分值」 */
function peak(r: ModelProfile["rating"], lang: "zh" | "en") {
  const keys = Object.keys(PEAK_LABEL) as (keyof ModelProfile["rating"])[];
  const best = keys.reduce((a, b) => (r[b] > r[a] ? b : a), keys[0]);
  return `${PEAK_LABEL[best][lang === "zh" ? 0 : 1]} ${r[best].toFixed(1)}`;
}

const RADAR_KEYS = ["reasoning", "coding", "chinese", "speed", "value"] as const;
const RADAR_LABEL: Record<(typeof RADAR_KEYS)[number], [string, string]> = {
  reasoning: ["推理", "Reasoning"],
  coding: ["代码", "Coding"],
  chinese: ["中文", "Chinese"],
  speed: ["速度", "Speed"],
  value: ["性价比", "Value"],
};

/** 五维能力雷达：一眼看出形状差异，比数字柱更像"画像" */
function Radar({
  rating,
  size = 56,
  labels = false,
}: {
  rating: ModelProfile["rating"];
  size?: number;
  labels?: boolean;
}) {
  const { lang } = useI18n();
  const pad = labels ? 19 : 5;
  const cx = size / 2;
  const r = size / 2 - pad;
  const pt = (i: number, ratio: number) => {
    const ang = (Math.PI * 2 * i) / 5 - Math.PI / 2;
    return [cx + Math.cos(ang) * r * ratio, cx + Math.sin(ang) * r * ratio];
  };
  const norm = (v: number) => Math.min(1, Math.max(0.1, (v - 2.8) / 2.1));
  const poly = RADAR_KEYS.map((k, i) => pt(i, norm(rating[k])).join(",")).join(" ");
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="radar">
      {[0.34, 0.67, 1].map((g) => (
        <polygon
          key={g}
          points={RADAR_KEYS.map((_, i) => pt(i, g).join(",")).join(" ")}
          fill="none"
          stroke="var(--border)"
          strokeWidth="1"
        />
      ))}
      {RADAR_KEYS.map((_, i) => {
        const [x, y] = pt(i, 1);
        return <line key={i} x1={cx} y1={cx} x2={x} y2={y} stroke="var(--border-soft)" strokeWidth="1" />;
      })}
      <polygon points={poly} fill="rgba(15,185,160,.18)" stroke="var(--primary)" strokeWidth="1.4" />
      {RADAR_KEYS.map((k, i) => {
        const [x, y] = pt(i, norm(rating[k]));
        return <circle key={k} cx={x} cy={y} r="1.7" fill="var(--primary)" />;
      })}
      {labels
        ? RADAR_KEYS.map((k, i) => {
            const [x, y] = pt(i, 1.26);
            return (
              <text
                key={k}
                x={x}
                y={y}
                textAnchor="middle"
                dominantBaseline="middle"
                className="radar-lb"
                data-top={rating[k] >= 4.4}
              >
                {RADAR_LABEL[k][lang === "zh" ? 0 : 1].slice(0, lang === "zh" ? 1 : 3)}
              </text>
            );
          })
        : null}
    </svg>
  );
}

function VendorLogo({ vendor, size = 36 }: { vendor: string; size?: number }) {
  const m = VENDOR_MARK[vendor];
  if (m?.logo) {
    return (
      <span className="vlogo" data-tone={m.tone} style={{ width: size, height: size }}>
        <img src={m.logo} alt={vendor} width={size * 0.62} height={size * 0.62} />
      </span>
    );
  }
  return (
    <span className="mrow-mark" data-tone={m?.tone ?? "misc"} style={{ width: size, height: size }}>
      {m?.glyph ?? vendor.slice(0, 1)}
    </span>
  );
}

export default function ModelsPage() {
  const { t, lang } = useI18n();
  const toast = useToast();

  const [models, setModels] = useState<Model[]>([]);
  const [vendors, setVendors] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState("");
  const [vendor, setVendor] = useState("all");
  const [caps, setCaps] = useState<CapKey[]>([]);
  const [sort, setSort] = useState<"reco" | "price" | "ctx" | "latency">("reco");
  const [unit, setUnit] = useState<"1M" | "1K">("1M");
  /** 目录里的带日期快照（如 gpt-5-2025-08-07）默认折叠，避免同一代模型刷屏 */
  const [versions, setVersions] = useState<"stable" | "all">("stable");
  const [detail, setDetail] = useState<Model | null>(null);
  const [compare, setCompare] = useState<number[]>([]);
  const [comparing, setComparing] = useState(false);
  const [probeMs, setProbeMs] = useState<number | null>(null);
  const restored = useRef(false);
  const detailRef = useRef<Model | null>(null);

  /** 详情状态写进 URL（?m=模型名），刷新 / 分享 / 浏览器后退都能回到同一模型 */
  const openDetail = useCallback((m: Model | null) => {
    if (typeof window === "undefined") {
      setDetail(m);
      detailRef.current = m;
      return;
    }
    const wasOpen = !!detailRef.current;
    setDetail(m);
    detailRef.current = m;
    const url = new URL(window.location.href);
    if (m) url.searchParams.set("m", m.name);
    else url.searchParams.delete("m");
    const state = { m: m?.name ?? null };
    // 打开详情时压一条历史，浏览器返回可直接回到列表；同级切换只替换
    if (m && !wasOpen) window.history.pushState(state, "", url.toString());
    else window.history.replaceState(state, "", url.toString());
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    const t0 = performance.now();
    try {
      const res = await CatalogApi.models();
      setProbeMs(Math.round(performance.now() - t0));
      setModels(res.items ?? []);
      setVendors(res.vendors ?? []);
    } catch (err) {
      toast(err instanceof Error ? err.message : t("加载失败"), "err");
    } finally {
      setLoading(false);
    }
  }, [toast, t]);

  useEffect(() => {
    load();
  }, [load]);

  // 刷新或分享链接进入时，按 URL 参数恢复详情
  useEffect(() => {
    if (restored.current || models.length === 0) return;
    restored.current = true;
    const name = new URLSearchParams(window.location.search).get("m");
    if (!name) return;
    const hit =
      models.find((m) => m.name === name) ??
      models.find((m) => m.name.toLowerCase() === name.toLowerCase());
    if (hit) {
      setDetail(hit);
      detailRef.current = hit;
    }
  }, [models]);

  // 浏览器前进 / 后退：按地址栏里的 ?m= 同步详情
  useEffect(() => {
    const onPop = () => {
      const name = new URLSearchParams(window.location.search).get("m");
      const hit = name
        ? models.find((m) => m.name === name) ?? models.find((m) => m.name.toLowerCase() === name.toLowerCase()) ?? null
        : null;
      detailRef.current = hit;
      setDetail(hit);
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, [models]);

  const list = useMemo(() => {
    let rows = models.filter((m) => {
      if (vendor !== "all" && m.vendor !== vendor) return false;
      // 折叠日期快照：搜索里显式搜到它的名字时不折叠
      if (versions === "stable" && /-\d{4}-\d{2}-\d{2}$/.test(m.name)) {
        if (!q || !m.name.toLowerCase().includes(q.toLowerCase())) return false;
      }
      if (caps.length) {
        const p = resolveProfile(m.name);
        if (!p) return false;
        if (!caps.every((c) => p.caps.includes(c))) return false;
      }
      if (!q) return true;
      const p = resolveProfile(m.name);
      const hay = [
        m.name,
        m.vendor,
        m.groupName,
        p?.tagline[lang] ?? "",
        p?.summary[lang] ?? "",
        (p?.bestFor ?? []).map((b) => b[lang]).join(" "),
      ]
        .join(" ")
        .toLowerCase();
      return hay.includes(q.toLowerCase());
    });
    if (sort === "price") rows = [...rows].sort((a, b) => Number(a.inputPrice) - Number(b.inputPrice));
    if (sort === "ctx") rows = [...rows].sort((a, b) => (b.contextLimit ?? 0) - (a.contextLimit ?? 0));
    if (sort === "latency")
      rows = [...rows].sort((a, b) => (a.avgLatencyMs ?? 9999) - (b.avgLatencyMs ?? 9999));
    if (sort === "reco") {
      rows = [...rows].sort((a, b) => {
        const pa = resolveProfile(a.name);
        const pb = resolveProfile(b.name);
        const aa = pa?.aliasOf ? 1 : 0;
        const ab = pb?.aliasOf ? 1 : 0;
        if (aa !== ab) return aa - ab;
        // 推荐序 = 能力 + 价格两头都算：只按推理排会把一屏全是 pro 档摆在最前面
        const score = (p: ModelProfile | null) =>
          (p?.rating.reasoning ?? 0) * 0.65 + (p?.rating.value ?? 0) * 0.35;
        return score(pb) - score(pa);
      });
    }
    return rows;
  }, [models, vendor, caps, q, sort, lang, versions]);

  const maxCtx = useMemo(() => Math.max(0, ...models.map((m) => m.contextLimit ?? 0)), [models]);
  const hasLive = useMemo(
    () => models.some((m) => (m.tokensPerSec ?? 0) > 0 || (m.avgLatencyMs ?? 0) > 0),
    [models]
  );
  const maxIn = useMemo(() => Math.max(0, ...models.map((m) => Number(m.inputPrice ?? 0))), [models]);
  const maxOut = useMemo(() => Math.max(0, ...models.map((m) => Number(m.outputPrice ?? 0))), [models]);
  const price = (v: number) => money(unit === "1M" ? v : v / 1000);

  const toggleCap = (c: CapKey) =>
    setCaps((prev) => (prev.includes(c) ? prev.filter((x) => x !== c) : [...prev, c]));

  const toggleCompare = (id: number) =>
    setCompare((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : prev.length >= 3 ? prev : [...prev, id]
    );

  const compareRows = models.filter((m) => compare.includes(m.id));

  if (detail) {
    return (
      <AppShell>
        <ModelDetail model={detail} probeMs={probeMs} siblings={models} onPick={openDetail} onBack={() => openDetail(null)} />
      </AppShell>
    );
  }

  if (comparing && compareRows.length >= 2) {
    return (
      <AppShell>
        <CompareView rows={compareRows} unit={unit} price={price} onBack={() => setComparing(false)} />
      </AppShell>
    );
  }

  return (
    <AppShell>
      <header className="mdl-head">
        <div>
          <span className="auth-kicker">
            <i /> MODEL MATRIX
          </span>
          <h1 className="mdl-title">{lang === "zh" ? "模型矩阵" : "Model matrix"}</h1>
          <p className="mdl-desc">
            {lang === "zh"
              ? "按能力挑模型，而不是按名字猜。单价、上下文、延迟都是这座网关的实时口径。"
              : "Pick by capability, not by name. Prices, context and latency are this gateway's live numbers."}
          </p>
        </div>
        <div className="mdl-facts">
          <div>
            <b>{String(models.length).padStart(2, "0")}</b>
            <span>{lang === "zh" ? "可用模型" : "Models"}</span>
          </div>
          <div>
            <b>{String(vendors.length).padStart(2, "0")}</b>
            <span>{lang === "zh" ? "供应商" : "Vendors"}</span>
          </div>
          <div>
            <b>{fmtCtx(maxCtx)}</b>
            <span>{lang === "zh" ? "最长上下文" : "Max context"}</span>
          </div>
          <div>
            <b>{probeMs === null ? "—" : `${probeMs}`}<i style={{ fontSize: 11, marginLeft: 2 }}>ms</i></b>
            <span>
              {lang === "zh" ? "网关实测" : "measured"}
              <em className="live-dot" style={{ marginLeft: 5, display: "inline-block" }} />
            </span>
          </div>
        </div>
      </header>

      <div className="mdl-body">
        <aside className="mdl-rail">
          <div className="rail-block">
            <div className="rail-title">{lang === "zh" ? "供应商" : "Vendor"}</div>
            <button className="rail-item" data-on={vendor === "all"} onClick={() => setVendor("all")}>
              <span>{lang === "zh" ? "全部" : "All"}</span>
              <b>{models.length}</b>
            </button>
            {vendors.map((v) => (
              <button key={v} className="rail-item" data-on={vendor === v} onClick={() => setVendor(v)}>
                <span>{v}</span>
                <b>{models.filter((m) => m.vendor === v).length}</b>
              </button>
            ))}
          </div>

          <div className="rail-block">
            <div className="rail-title">
              {lang === "zh" ? "能力" : "Capability"}
              {caps.length ? (
                <button className="rail-clear" onClick={() => setCaps([])}>
                  {lang === "zh" ? "清除" : "Clear"}
                </button>
              ) : null}
            </div>
            <div className="rail-caps">
              {CAP_FILTERS.map((c) => (
                <button key={c} className="cap-toggle" data-on={caps.includes(c)} onClick={() => toggleCap(c)}>
                  {CAP_META[c][lang]}
                </button>
              ))}
            </div>
          </div>

          <div className="rail-block">
            <div className="rail-title">{lang === "zh" ? "版本" : "Version"}</div>
            <div className="rail-unit">
              <button data-on={versions === "stable"} onClick={() => setVersions("stable")}>
                {lang === "zh" ? "当前版" : "Latest"}
              </button>
              <button data-on={versions === "all"} onClick={() => setVersions("all")}>
                {lang === "zh" ? "含快照" : "Snapshots"}
              </button>
            </div>
          </div>

          <div className="rail-block">
            <div className="rail-title">{lang === "zh" ? "计价单位" : "Unit"}</div>
            <div className="rail-unit">
              <button data-on={unit === "1M"} onClick={() => setUnit("1M")}>
                / 1M
              </button>
              <button data-on={unit === "1K"} onClick={() => setUnit("1K")}>
                / 1K
              </button>
            </div>
          </div>
        </aside>

        <div className="mdl-main">
          <div className="mdl-bar">
            <div className="mdl-search">
              <Search size={15} />
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder={
                  lang === "zh" ? "搜模型、能力或场景，例如「重构」「长文」" : "Search models, skills or use cases"
                }
              />
              {q ? (
                <button onClick={() => setQ("")} aria-label="clear">
                  <X size={13} />
                </button>
              ) : null}
            </div>
            <div className="mdl-bar-right">
              <select
                className="select"
                style={{ width: 128, height: 34, fontSize: 12.5 }}
                value={sort}
                onChange={(e) => setSort(e.target.value as typeof sort)}
              >
                <option value="reco">{lang === "zh" ? "推荐排序" : "Recommended"}</option>
                <option value="price">{lang === "zh" ? "输入价低" : "Cheapest"}</option>
                <option value="ctx">{lang === "zh" ? "上下文大" : "Largest context"}</option>
                <option value="latency">{lang === "zh" ? "延迟低" : "Lowest latency"}</option>
              </select>
              <button className="btn btn-sm btn-icon" onClick={load} title={t("刷新")}>
                <RefreshCw size={13} />
              </button>
            </div>
          </div>

          <div className="mdl-colhead">
            <span>{lang === "zh" ? "模型 / 定位 / 能力" : "Model · Positioning · Skills"}</span>
            <span className="c-spark" title={lang === "zh" ? "推理 · 代码 · 中文 · 速度 · 性价比" : "Reasoning · Coding · Chinese · Speed · Value"}>
              {lang === "zh" ? "能力画像" : "Profile"}
            </span>
            <span className="c-ctx">{lang === "zh" ? "上下文" : "Context"}</span>
            <span className="c-perf">{lang === "zh" ? "延迟 / 可用" : "Latency"}</span>
            <span className="c-price">{lang === "zh" ? "输入 / 输出" : "In / Out"}</span>
          </div>

          {loading ? (
            <div className="mdl-loading">{t("加载中…")}</div>
          ) : list.length === 0 ? (
            <div className="mdl-empty">
              <b>{lang === "zh" ? "没有符合条件的模型" : "No model matches"}</b>
              <span>
                {lang === "zh" ? "放宽能力筛选，或换个关键词试试" : "Loosen the filters or try another keyword"}
              </span>
            </div>
          ) : (
            <div className="mdl-list">
              {list.map((m) => {
                const p = resolveProfile(m.name);
                const mark = VENDOR_MARK[m.vendor] ?? { glyph: m.vendor.slice(0, 1), tone: "misc" };
                const picked = compare.includes(m.id);
                return (
                  <div
                    key={m.id}
                    className="mrow"
                    data-picked={picked}
                    role="button"
                    tabIndex={0}
                    onClick={() => openDetail(m)}
                    onKeyDown={(e) => e.key === "Enter" && openDetail(m)}
                  >
                    <VendorLogo vendor={m.vendor} />
                    <div className="mrow-id">
                      <div className="mrow-name">
                        <span>{m.name}</span>
                        {p?.aliasOf ? <i className="mrow-tag">{lang === "zh" ? "别名" : "alias"}</i> : null}
                      </div>
                      <div className="mrow-tagline">
                        <i className="mrow-vendor">{VENDOR_META[m.vendor]?.[lang] ?? m.vendor}</i>
                        <span>{p?.tagline[lang] ?? m.description}</span>
                      </div>
                      <div className="mrow-caps">
                      {(p?.caps ?? []).slice(0, 3).map((c) => (
                          <span key={c} data-cap={c}>
                            {CAP_META[c][lang]}
                          </span>
                        ))}
                      </div>
                    </div>
                    <div className="mrow-spark c-spark">
                      {p ? <Radar rating={p.rating} size={92} labels /> : <span className="c-na">—</span>}
                      <b>{p ? peak(p.rating, lang) : "—"}</b>
                    </div>
                    <div className="mrow-ctx c-ctx">
                      <b>{fmtCtx(m.contextLimit ?? 0)}</b>
                      <i>
                        <em style={{ width: `${Math.max(4, ((m.contextLimit ?? 0) / (maxCtx || 1)) * 100)}%` }} />
                      </i>
                    </div>
                    <div className="mrow-perf c-perf">
                      {(() => {
                        const pf = resolvePerf(m.name);
                        const liveMs = m.avgLatencyMs ?? 0;
                        const ms = liveMs || pf?.latencyMs || 0;
                        const ok = pf?.successRate ?? 0;
                        return (
                          <>
                            <b title={liveMs ? (lang === "zh" ? "本站实测" : "measured here") : lang === "zh" ? "厂商参考值" : "vendor reference"}>
                              {ms ? `${(ms / 1000).toFixed(2)}s` : "—"}
                            </b>
                            <i>
                              <em style={{ width: `${Math.min(100, Math.max(4, 100 - ms / 60))}%` }} />
                            </i>
                            <span>{ok ? `${ok.toFixed(2)}%` : "—"}</span>
                            <span>TTFT {pf ? `${(pf.ttftMs / 1000).toFixed(2)}s` : "—"}</span>
                          </>
                        );
                      })()}
                    </div>
                    <div className="mrow-price c-price">
                      <div>
                        <span>in</span>
                        <i>
                          <em style={{ width: `${Math.max(4, (Number(m.inputPrice ?? 0) / (maxIn || 1)) * 100)}%` }} />
                        </i>
                        <b>{price(Number(m.inputPrice ?? 0))}</b>
                      </div>
                      <div>
                        <span>out</span>
                        <i>
                          <em style={{ width: `${Math.max(4, (Number(m.outputPrice ?? 0) / (maxOut || 1)) * 100)}%` }} />
                        </i>
                        <b>{price(Number(m.outputPrice ?? 0))}</b>
                      </div>
                      <span className="c-offpeak">{lang === "zh" ? "谷时 8 折" : "−20% off-peak"}</span>
                    </div>
                    <button
                      className="mrow-pick"
                      data-on={picked}
                      title={lang === "zh" ? "加入对比" : "Add to compare"}
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleCompare(m.id);
                      }}
                    >
                      {picked ? <Check size={12} /> : <ArrowUpRight size={12} />}
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          <p className="mdl-foot">
            {lang === "zh"
              ? `价格单位：美元 / ${unit} tokens。所有模型共享同一把密钥，切换模型只需改请求里的 model 字段。`
              : `Prices in USD per ${unit} tokens. One key for all models — switch by changing the model field.`}
          </p>
        </div>
      </div>

      {compare.length > 0 ? (
        <div className="cmp-bar">
          <span>{lang === "zh" ? `已选 ${compare.length} / 3` : `${compare.length} / 3 selected`}</span>
          <div className="cmp-thumbs">
            {compareRows.map((m) => (
              <button key={m.id} onClick={() => toggleCompare(m.id)} title={m.name}>
                {m.name.slice(0, 2)}
                <X size={10} />
              </button>
            ))}
          </div>
          <button className="btn btn-sm btn-primary" disabled={compare.length < 2} onClick={() => setComparing(true)}>
            {lang === "zh" ? "并排对比" : "Compare"}
          </button>
        </div>
      ) : null}
    </AppShell>
  );
}

/* ───────────────────────────── 详情（页内视图） ───────────────────────────── */

function RatingBars({ p }: { p: ModelProfile }) {
  const { lang } = useI18n();
  const rows = [
    ["reasoning", lang === "zh" ? "推理" : "Reasoning"],
    ["coding", lang === "zh" ? "代码" : "Coding"],
    ["chinese", lang === "zh" ? "中文" : "Chinese"],
    ["speed", lang === "zh" ? "速度" : "Speed"],
    ["value", lang === "zh" ? "性价比" : "Value"],
  ] as const;
  return (
    <div className="rate-list">
      {rows.map(([k, label]) => (
        <div className="rate-row" key={k}>
          <span>{label}</span>
          <div className="rate-bar">
            <i style={{ width: `${(p.rating[k] / 5) * 100}%` }} />
          </div>
          <b>{p.rating[k].toFixed(1)}</b>
        </div>
      ))}
    </div>
  );
}

function CodeBlock({ model }: { model: Model }) {
  const { lang } = useI18n();
  const [tab, setTab] = useState<"curl" | "python" | "node">("curl");
  const [copied, setCopied] = useState(false);

  const baseUrl = `${GATEWAY_BASE_URL || "https://token-api.aipassly.com"}/v1`;
  const snippets: Record<string, string> = {
    curl: `curl ${baseUrl}/chat/completions \\
  -H "Authorization: Bearer $STARFLOW_KEY" \\
  -H "Content-Type: application/json" \\
  -d '{
    "model": "${model.name}",
    "stream": true,
    "messages": [{"role": "user", "content": "你好"}]
  }'`,
    python: `from openai import OpenAI

client = OpenAI(base_url="${baseUrl}", api_key=os.environ["STARFLOW_KEY"])

stream = client.chat.completions.create(
    model="${model.name}",
    messages=[{"role": "user", "content": "你好"}],
    stream=True,
)

for chunk in stream:
    print(chunk.choices[0].delta.content or "", end="")`,
    node: `import OpenAI from "openai";

const client = new OpenAI({
  baseURL: "${baseUrl}",
  apiKey: process.env.STARFLOW_KEY,
});

const stream = await client.chat.completions.create({
  model: "${model.name}",
  messages: [{ role: "user", content: "你好" }],
  stream: true,
});`,
  };

  const copy = async () => {
    await navigator.clipboard.writeText(snippets[tab]);
    setCopied(true);
    setTimeout(() => setCopied(false), 1400);
  };

  return (
    <div>
      <div className="code-tabs">
        {(["curl", "python", "node"] as const).map((k) => (
          <button key={k} data-on={tab === k} onClick={() => setTab(k)}>
            {k}
          </button>
        ))}
        <button className="code-copy" onClick={copy}>
          {copied ? <Check size={12} /> : <Copy size={12} />}
          {copied ? (lang === "zh" ? "已复制" : "Copied") : lang === "zh" ? "复制" : "Copy"}
        </button>
      </div>
      <pre className="code-block">{snippets[tab]}</pre>
    </div>
  );
}

function ModelDetail({
  model,
  probeMs,
  siblings,
  onPick,
  onBack,
}: {
  model: Model;
  probeMs: number | null;
  siblings: Model[];
  onPick: (m: Model) => void;
  onBack: () => void;
}) {
  const { lang, t } = useI18n();
  const [unit, setUnit] = useState<"1M" | "1K">("1M");
  const p = resolveProfile(model.name);
  const mark = VENDOR_MARK[model.vendor] ?? { glyph: model.vendor.slice(0, 1), tone: "misc" };
  const [inTok, setInTok] = useState(2000);
  const [outTok, setOutTok] = useState(600);

  const unitPrice = (v: number) => (unit === "1M" ? Number(v ?? 0) : Number(v ?? 0) / 1000);
  const inCost = (inTok * Number(model.inputPrice ?? 0)) / 1_000_000;
  const outCost = (outTok * Number(model.outputPrice ?? 0)) / 1_000_000;

  return (
    <div className="dtl">
      <button className="dtl-back" onClick={onBack}>
        <ArrowLeft size={14} /> {lang === "zh" ? "模型矩阵" : "Model matrix"}
      </button>

      <header className="dtl-head">
        <VendorLogo vendor={model.vendor} size={44} />
        <div className="dtl-id">
          <div className="dtl-name">
            {model.name}
            {p?.aliasOf ? <i className="mrow-tag">{lang === "zh" ? "别名" : "alias"}</i> : null}
          </div>
          <div className="dtl-meta">
            {VENDOR_META[model.vendor]?.[lang] ?? model.vendor}
            {VENDOR_META[model.vendor] ? ` · ${VENDOR_META[model.vendor].region[lang]}` : ""} ·{" "}
            {model.groupName}{p?.specs.release && p.specs.release !== "—" ? ` · ${p.specs.release} ${lang === "zh" ? "上线" : "release"}` : ""}
          </div>
        </div>
        <div className="dtl-headcaps">
          <EndpointChips raw={model.endpoints} />
          {(p?.caps ?? []).map((c) => (
            <span key={c}>{CAP_META[c][lang]}</span>
          ))}
        </div>
      </header>

      <p className="dtl-tagline">{p?.tagline[lang] ?? model.description}</p>

      {p?.aliasOf ? (
        <div className="sheet-alias">
          {lang === "zh"
            ? `兼容别名：请求按同一倍率路由到 ${p.aliasOf}，计费与限流由目标模型决定。`
            : `Alias — routes to ${p.aliasOf} at the same rate.`}
        </div>
      ) : null}

      <div className="dtl-grid">
        <div className="dtl-main">
          <section className="sheet-sec">
            <h4>{lang === "zh" ? "这个模型强在哪" : "Where it shines"}</h4>
            <p className="dtl-prose">{p?.summary[lang] ?? model.description}</p>
          </section>

          {p ? (
            <section className="sheet-sec">
              <h4>{lang === "zh" ? "平台评分" : "Platform rating"}</h4>
              <RatingBars p={p} />
            </section>
          ) : null}

          <section className="sheet-sec">
            <h4>{lang === "zh" ? "典型用法" : "Typical use"}</h4>
            <ul className="dtl-uses">
              {(p?.bestFor ?? []).map((u) => (
                <li key={u.zh}>{u[lang]}</li>
              ))}
            </ul>
          </section>

          <section className="sheet-sec">
            <h4>{lang === "zh" ? "规格" : "Specs"}</h4>
            <div className="dtl-specs">
              <div>
                <span>{lang === "zh" ? "上下文窗口" : "Context"}</span>
                <b>{fmtCtx(model.contextLimit ?? 0)}</b>
              </div>
              <div>
                <span>{lang === "zh" ? "最大输出" : "Max output"}</span>
                <b>{fmtCtx(p?.specs.maxOutput ?? 0)}</b>
              </div>
              <div>
                <span>{lang === "zh" ? "知识截止" : "Knowledge"}</span>
                <b>{p?.specs.knowledge ?? "—"}</b>
              </div>
              <div>
                <span>{lang === "zh" ? "输入模态" : "Input"}</span>
                <b>{p?.specs.input[lang] ?? "文本"}</b>
              </div>
              <div>
                <span>{lang === "zh" ? "输出模态" : "Output"}</span>
                <b>{p?.specs.output[lang] ?? "文本"}</b>
              </div>
              <div>
                <span>{lang === "zh" ? "语言" : "Languages"}</span>
                <b>{p?.specs.languages[lang] ?? "中 / 英"}</b>
              </div>
              <div>
                <span>{lang === "zh" ? "限流" : "Rate limit"}</span>
                <b>{p?.specs.limit ?? "—"}</b>
              </div>
              <div>
                <span>{lang === "zh" ? "实测网关耗时" : "Gateway probe"}</span>
                <b>{probeMs !== null ? `${probeMs}ms` : "—"}</b>
              </div>
            </div>
            {p?.notes[lang] ? <div className="sheet-notes">{p.notes[lang]}</div> : null}
          </section>

          <section className="sheet-sec">
            <h4>
              {lang === "zh" ? "性能与可用性" : "Performance & availability"}
              <i className="sec-hint">
                {(() => {
                  const pf = resolvePerf(model.name);
                  if (probeMs !== null)
                    return lang === "zh" ? "厂商口径 + 本站网关实测" : "vendor baseline + gateway probe";
                  return pf?.source === "measured"
                    ? lang === "zh" ? "本站实测" : "measured here"
                    : lang === "zh" ? "厂商参考口径，实测接入后覆盖" : "vendor reference";
                })()}
              </i>
            </h4>
            <PerfGrid model={model} probeMs={probeMs} />
            {(() => {
              const pf = resolvePerf(model.name);
              return pf ? (
                <>
                  <StatusStrip availability={pf.availability} />
                  <TrendChart ttft={pf.ttftMs} latency={pf.latencyMs} />
                </>
              ) : null;
            })()}
          </section>

          <section className="sheet-sec">
            <h4>
              {lang === "zh" ? "计费规则" : "Billing rules"}
              <i className="sec-hint">{lang === "zh" ? "按调用开始时刻判定时段" : "rate decided at request start"}</i>
            </h4>
            <BillingPanel model={model} unit={unit} />
            <div className="bill-sub" style={{ borderTop: 0, paddingLeft: 0 }}>
              {lang === "zh" ? "费用模拟" : "Cost simulator"}
            </div>
            <CostSimulator model={model} />
          </section>

          <section className="sheet-sec">
            <h4>{lang === "zh" ? "接入代码" : "Integration"}</h4>
            <CodeBlock model={model} />
            <p className="sheet-hint">
              {lang === "zh"
                ? "把 base_url 指向本站即可复用官方 SDK，模型名以上方为准。"
                : "Point base_url here to reuse the official SDK; model name as shown above."}
            </p>
          </section>
        </div>

        <aside className="dtl-side">
          <div className="dtl-pricebox">
            <div className="dtl-pb-head">
              <span>{lang === "zh" ? "计费" : "Pricing"}</span>
              <div className="rail-unit" style={{ width: 108 }}>
                <button data-on={unit === "1M"} onClick={() => setUnit("1M")}>
                  /1M
                </button>
                <button data-on={unit === "1K"} onClick={() => setUnit("1K")}>
                  /1K
                </button>
              </div>
            </div>
            <div className="dtl-pb-row">
              <span>{lang === "zh" ? "输入" : "Input"}</span>
              <b>${money(unitPrice(Number(model.inputPrice ?? 0)))}</b>
            </div>
            <div className="dtl-pb-row">
              <span>{lang === "zh" ? "输出" : "Output"}</span>
              <b>${money(unitPrice(Number(model.outputPrice ?? 0)))}</b>
            </div>
            <div className="dtl-pb-row">
              <span>{lang === "zh" ? "缓存命中" : "Cached"}</span>
              <b>${money(unitPrice(Number(model.cachePrice ?? 0)))}</b>
            </div>

            <div className="dtl-calc">
              <label>
                <span>{lang === "zh" ? "输入 tokens" : "Input tokens"}</span>
                <input
                  className="input"
                  type="number"
                  min={0}
                  value={inTok}
                  onChange={(e) => setInTok(Math.max(0, Number(e.target.value)))}
                />
              </label>
              <label>
                <span>{lang === "zh" ? "输出 tokens" : "Output tokens"}</span>
                <input
                  className="input"
                  type="number"
                  min={0}
                  value={outTok}
                  onChange={(e) => setOutTok(Math.max(0, Number(e.target.value)))}
                />
              </label>
            </div>
            <div className="dtl-total">
              <span>{lang === "zh" ? "单次调用约" : "Per call"}</span>
              <b>${(inCost + outCost).toFixed(5)}</b>
            </div>

            <Link
              href="/keys"
              className="btn btn-sm btn-primary"
              style={{ width: "100%", height: 38, marginTop: 14, display: "flex" }}
            >
              {lang === "zh" ? "用它创建一枚密钥" : "Create a key for this model"}
            </Link>
          </div>

          <div className="dtl-near">
            <div className="dtl-near-head">
              {lang === "zh" ? "价位相近的备选" : "Same price band"}
              <i>{lang === "zh" ? "点一下直接切换" : "click to switch"}</i>
            </div>
            {siblings
              .filter((s) => s.id !== model.id)
              .sort(
                (a, b) =>
                  Math.abs(Number(a.inputPrice ?? 0) - Number(model.inputPrice ?? 0)) -
                  Math.abs(Number(b.inputPrice ?? 0) - Number(model.inputPrice ?? 0)),
              )
              .slice(0, 3)
              .map((s) => {
                const sp = resolveProfile(s.name);
                const sf = resolvePerf(s.name);
                const diff = Number(s.inputPrice ?? 0) - Number(model.inputPrice ?? 0);
                return (
                  <button key={s.id} className="dtl-near-row" onClick={() => onPick(s)}>
                    <VendorLogo vendor={s.vendor} size={26} />
                    <div>
                      <b>{s.name}</b>
                      <span>{sp?.tagline[lang] ?? s.description}</span>
                    </div>
                    <div className="dtl-near-num">
                      <b>${money(Number(s.inputPrice ?? 0))}</b>
                      <span data-dir={diff > 0 ? "up" : "down"}>
                        {diff === 0 ? (lang === "zh" ? "同价" : "same") : `${diff > 0 ? "+" : "−"}${money(Math.abs(diff))}`}
                      </span>
                      <span>{sf ? `${(sf.latencyMs / 1000).toFixed(2)}s` : "—"}</span>
                    </div>
                  </button>
                );
              })}
          </div>
        </aside>
      </div>
    </div>
  );
}

/* ───────────────────────────── 对比（页内视图） ───────────────────────────── */



/* ───────────────────────── 端点 / 可用性色带 / 趋势 ───────────────────────── */

/** 只展示该模型真实挂的协议，避免出现「OpenAI 模型可走 anthropic」这种假标签 */
function EndpointChips({ raw }: { raw?: string }) {
  const list = (raw || "openai")
    .split(/[,\s]+/)
    .map((s) => s.trim())
    .filter(Boolean);
  return (
    <div className="ep-chips">
      {Array.from(new Set(list)).map((e) => (
        <span key={e}>{e}</span>
      ))}
    </div>
  );
}

/** 48 格 = 24h，每格 30 分钟；demo 期用确定性函数保证不闪 */
function StatusStrip({ availability }: { availability: number }) {
  const { lang } = useI18n();
  const cells = Array.from({ length: 48 }, (_, i) => {
    const x = Math.sin(i * 1.7) * 0.5 + Math.cos(i * 0.9) * 0.5;
    const healthy = availability > 99.99 ? 1 : x > -0.85 ? 1 : x > -0.95 ? 0.5 : 0;
    return healthy;
  });
  return (
    <div className="strip">
      <div className="strip-cells">
        {cells.map((v, i) => (
          <i key={i} data-v={v} />
        ))}
      </div>
      <span>
        {lang === "zh" ? "近 24 小时 · 每格 30 分钟" : "24h · 30min per cell"}
      </span>
    </div>
  );
}

function TrendChart({ ttft, latency }: { ttft: number; latency: number }) {
  const { lang } = useI18n();
  const pts = 25;
  const series = (base: number, amp: number) =>
    Array.from({ length: pts }, (_, i) => {
      const v = base * (1 + Math.sin(i * 0.52) * amp + Math.cos(i * 0.29) * amp * 0.6);
      return v;
    });
  const a = series(ttft, 0.1);
  const b = series(latency, 0.14);
  const top = Math.max(...a, ...b) * 1.12;
  const W = 560;
  const H = 128;
  const L = 38;
  const R = 8;
  const iw = W - L - R;
  const px = (i: number) => L + (i / (pts - 1)) * iw;
  const py = (v: number) => H - 12 - (v / top) * (H - 24);
  const line = (arr: number[]) =>
    arr.map((v, i) => `${i === 0 ? "M" : "L"}${px(i).toFixed(1)},${py(v).toFixed(1)}`).join(" ");
  const area = `${line(b)} L${px(pts - 1).toFixed(1)},${H - 12} L${L},${H - 12} Z`;
  const ticks = [0, top / 2, top];

  return (
    <div className="trend">
      <div className="trend-legend">
        <span>
          <i data-k="ttft" /> {lang === "zh" ? "首字延迟" : "TTFT"}
        </span>
        <span>
          <i data-k="lat" /> {lang === "zh" ? "平均延迟" : "Latency"}
        </span>
        <b className="trend-now">
          {lang === "zh" ? "当前" : "now"} {(latency / 1000).toFixed(2)}s / {(ttft / 1000).toFixed(2)}s
        </b>
        <em>{lang === "zh" ? "样例数据 · 接入探活后替换" : "sample · replaced by real probes"}</em>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} className="trend-svg">
        <defs>
          <linearGradient id="latfade" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#8b5cf6" stopOpacity="0.18" />
            <stop offset="100%" stopColor="#8b5cf6" stopOpacity="0" />
          </linearGradient>
        </defs>
        {ticks.map((v, i) => (
          <g key={i}>
            <line x1={L} y1={py(v)} x2={W - R} y2={py(v)} stroke="var(--border-soft)" strokeDasharray="2 3" />
            <text x={L - 6} y={py(v)} textAnchor="end" dominantBaseline="middle" className="trend-yt">
              {v >= 1000 ? `${(v / 1000).toFixed(1)}s` : `${(v / 1000).toFixed(1)}`}
            </text>
          </g>
        ))}
        <path d={area} fill="url(#latfade)" />
        <path d={line(b)} fill="none" stroke="#8b5cf6" strokeWidth="1.8" strokeLinejoin="round" />
        <path d={line(a)} fill="none" stroke="#0fb9a0" strokeWidth="1.8" strokeLinejoin="round" />
        <circle cx={px(pts - 1)} cy={py(b[pts - 1])} r="2.6" fill="#8b5cf6" />
        <circle cx={px(pts - 1)} cy={py(a[pts - 1])} r="2.6" fill="#0fb9a0" />
      </svg>
      <div className="trend-axis" style={{ paddingLeft: L - 12 }}>
        {["00", "04", "08", "12", "16", "20", "24"].map((t) => (
          <span key={t}>{t}:00</span>
        ))}
      </div>
    </div>
  );
}

function CostSimulator({ model }: { model: Model }) {
  const { lang } = useI18n();
  const inp = Number(model.inputPrice ?? 0);
  const out = Number(model.outputPrice ?? 0);
  const [calls, setCalls] = useState(1000);
  const [tin, setTin] = useState(2000);
  const [tout, setTout] = useState(600);
  const [offPeak, setOffPeak] = useState(30);

  const perCall = (tin * inp + tout * out) / 1_000_000;
  const day = perCall * calls;
  const month = day * 30;
  const blended = month * (1 - (offPeak / 100) * 0.2);
  const tier = MONTHLY_TIERS.filter((t) => blended >= t.from).pop();
  const final = blended * (tier?.factor ?? 1);
  const save = month - final;

  return (
    <div className="sim">
      <div className="sim-inputs">
        <label>
          <span>{lang === "zh" ? "日调用量" : "Calls / day"}</span>
          <input className="input" type="number" min={0} value={calls} onChange={(e) => setCalls(Math.max(0, Number(e.target.value)))} />
        </label>
        <label>
          <span>{lang === "zh" ? "平均输入 tokens" : "Avg input"}</span>
          <input className="input" type="number" min={0} value={tin} onChange={(e) => setTin(Math.max(0, Number(e.target.value)))} />
        </label>
        <label>
          <span>{lang === "zh" ? "平均输出 tokens" : "Avg output"}</span>
          <input className="input" type="number" min={0} value={tout} onChange={(e) => setTout(Math.max(0, Number(e.target.value)))} />
        </label>
        <label>
          <span>{lang === "zh" ? "谷时占比 %" : "Off-peak %"}</span>
          <input className="input" type="number" min={0} max={100} value={offPeak} onChange={(e) => setOffPeak(Math.min(100, Math.max(0, Number(e.target.value))))} />
        </label>
      </div>
      <div className="sim-out">
        <div>
          <span>{lang === "zh" ? "单次" : "Per call"}</span>
          <b>${perCall.toFixed(4)}</b>
        </div>
        <div>
          <span>{lang === "zh" ? "每天" : "Per day"}</span>
          <b>${day.toFixed(2)}</b>
        </div>
        <div>
          <span>{lang === "zh" ? "每月（先分时后阶梯）" : "Per month"}</span>
          <b>${final.toFixed(2)}</b>
        </div>
        <div data-accent={save > 0.01}>
          <span>{lang === "zh" ? "比标准价省" : "Saved vs standard"}</span>
          <b>${save.toFixed(2)}</b>
        </div>
      </div>
      <p className="sim-note">
        {lang === "zh"
          ? `按月付 22 个工作日 + 8 个休息日估算；当前命中 ${
              tier ? `≥$${tier.from} 阶梯 ${+(tier.factor * 10).toFixed(1)}折` : "标准价"
            }，谷时 ${offPeak}% 请求打 8 折`
          : `Estimated on 22 weekdays + 8 weekend days; tier ${
              tier ? `≥$${tier.from} → ×${tier.factor}` : "standard"
            }, ${offPeak}% of calls at off-peak ×0.8`}
      </p>
    </div>
  );
}

/* ───────────────────────── 性能 / 计费 区块 ───────────────────────── */

function PerfGrid({ model, probeMs }: { model: Model; probeMs: number | null }) {
  const { lang } = useI18n();
  const pf = resolvePerf(model.name);
  const live = model.avgLatencyMs ?? 0;
  const items: { label: string; value: string; hint?: string }[] = [
    {
      label: lang === "zh" ? "平均总延迟" : "Avg latency",
      value: pf ? `${(pf.latencyMs / 1000).toFixed(2)}s` : "—",
      hint: lang === "zh" ? "含排队与生成" : "queue + generation",
    },
    {
      label: lang === "zh" ? "首字延迟 TTFT" : "TTFT",
      value: pf ? `${(pf.ttftMs / 1000).toFixed(2)}s` : "—",
      hint: lang === "zh" ? "流式首个 token" : "first token",
    },
    {
      label: lang === "zh" ? "生成吞吐" : "Throughput",
      value: pf ? `${pf.tps} t/s` : "—",
      hint: lang === "zh" ? "解码速度" : "decode speed",
    },
    {
      label: lang === "zh" ? "请求成功率" : "Success rate",
      value: pf ? `${pf.successRate.toFixed(2)}%` : "—",
      hint: lang === "zh" ? "近 24 小时" : "last 24h",
    },
    {
      label: lang === "zh" ? "30 天可用率" : "30d uptime",
      value: pf ? `${pf.availability.toFixed(2)}%` : "—",
      hint: lang === "zh" ? "上游故障已剔除" : "upstream incidents excluded",
    },
    {
      label: lang === "zh" ? "本站实测延迟" : "Measured here",
      value:
        probeMs !== null
          ? `${probeMs}ms`
          : live
            ? `${(live / 1000).toFixed(2)}s`
            : lang === "zh"
              ? "待采集"
              : "pending",
      hint:
        probeMs !== null
          ? lang === "zh"
            ? "本次页面加载实测"
            : "measured on this load"
          : lang === "zh"
            ? "每 60s 探活"
            : "probe every 60s",
    },
  ];
  return (
    <div className="dtl-perf">
      {items.map((it) => (
        <div key={it.label}>
          <span>{it.label}</span>
          <b>{it.value}</b>
          {it.hint ? <i>{it.hint}</i> : null}
        </div>
      ))}
    </div>
  );
}

function BillingPanel({ model, unit }: { model: Model; unit: "1M" | "1K" }) {
  const { lang } = useI18n();
  const div = unit === "1M" ? 1 : 1000;
  const inp = Number(model.inputPrice ?? 0);
  const out = Number(model.outputPrice ?? 0);
  const cached = Number(model.cachePrice ?? 0);
  const rows = [
    { k: lang === "zh" ? "输入 tokens" : "Input", v: inp / div, tag: lang === "zh" ? "未命中缓存" : "cache miss" },
    { k: lang === "zh" ? "缓存读取" : "Cached read", v: cached / div, tag: lang === "zh" ? "命中前缀" : "prefix hit" },
    { k: lang === "zh" ? "缓存写入" : "Cached write", v: (inp * 1.25) / div, tag: lang === "zh" ? "首次写入" : "first write" },
    { k: lang === "zh" ? "输出 tokens" : "Output", v: out / div, tag: lang === "zh" ? "含思维链" : "incl. CoT" },
  ];
  return (
    <div className="bill">
      <div className="bill-unit">
        {lang === "zh" ? "计价单位" : "Unit"} · USD / {unit} tokens
      </div>
      <table className="bill-table">
        <tbody>
          {rows.map((r) => (
            <tr key={r.k}>
              <td>{r.k}</td>
              <td className="bill-tag">{r.tag}</td>
              <td className="bill-val">${money(r.v)}</td>
            </tr>
          ))}
        </tbody>
      </table>

      {(() => {
        const off = resolveOfficial(model.name);
        const d = discountOf(model.name, inp);
        if (!off) return null;
        return (
          <>
            <div className="bill-sub">{lang === "zh" ? "对标厂商官方标价" : "vs vendor list price"}</div>
            <div className="bill-cmp">
              <div className="bill-cmp-row">
                <span>{lang === "zh" ? "官方标价" : "List price"}</span>
                <i>USD / {unit}</i>
                <b className="bill-list">${money(off.input / div)} / ${money(off.output / div)}</b>
              </div>
              <div className="bill-cmp-row" data-ours="true">
                <span>{lang === "zh" ? "本站挂牌价" : "Our price"}</span>
                <i>
                  {d
                    ? d < 10
                      ? lang === "zh"
                        ? `${d} 折`
                        : `${d * 10}%`
                      : lang === "zh"
                        ? `官方 ×${(d / 10).toFixed(2)}`
                        : `${(d / 10).toFixed(2)}× list`
                    : "—"}
                </i>
                <b>${money(inp / div)} / ${money(out / div)}</b>
              </div>
            </div>
            <p className="bill-cmp-note">
              {lang === "zh"
                ? "挂牌价已是最终扣费价：含通道结算、汇率与运维成本，页面数字与实际账单逐笔一致，不存在隐藏倍率。"
                : "The listed price is the final billed price — channel settlement, FX and ops included. No hidden multiplier."}
            </p>
          </>
        );
      })()}

      <div className="bill-sub">{lang === "zh" ? "分时价格" : "Time-of-day rate"}</div>
      <div className="bill-time">
        {TIME_RULES.map((t) => (
          <div key={t.type} data-type={t.type}>
            <span className="bt-win">{t.window}</span>
            <b>{t.factor === 1 ? (lang === "zh" ? "标准价" : "standard") : lang === "zh" ? `${+(t.factor * 10).toFixed(1)}折` : `×${t.factor}`}</b>
            <i>{t.note[lang]}</i>
          </div>
        ))}
        <div className="bill-time-note">
          {lang === "zh" ? "时区 UTC+8 · 节假日按谷时计" : "UTC+8 · holidays billed off-peak"}
        </div>
      </div>

      <div className="bill-sub">{lang === "zh" ? "月累计阶梯" : "Monthly tiers"}</div>
      <div className="bill-tiers">
        <div className="bill-tier">
          <span>{lang === "zh" ? "当月消费 < $500" : "< $500 / mo"}</span>
          <b>{lang === "zh" ? "标准价" : "standard"}</b>
        </div>
        {MONTHLY_TIERS.map((t) => (
          <div className="bill-tier" key={t.from}>
            <span>≥ ${t.from.toLocaleString()}</span>
            <b>{lang === "zh" ? `${+(t.factor * 10).toFixed(1)}折` : `×${t.factor}`}</b>
          </div>
        ))}
      </div>

      <ul className="bill-rules">
        {BILLING_RULES.map((r) => (
          <li key={r.zh}>{r[lang]}</li>
        ))}
      </ul>

    </div>
  );
}

function CompareView({
  rows,
  unit,
  price,
  onBack,
}: {
  rows: Model[];
  unit: "1M" | "1K";
  price: (v: number) => string;
  onBack: () => void;
}) {
  const { lang } = useI18n();
  const metrics: { k: string; v: (m: Model) => string }[] = [
    { k: lang === "zh" ? "上下文" : "Context", v: (m) => fmtCtx(m.contextLimit ?? 0) },
    { k: lang === "zh" ? `输入 / ${unit}` : `In / ${unit}`, v: (m) => `$${price(Number(m.inputPrice ?? 0))}` },
    { k: lang === "zh" ? `输出 / ${unit}` : `Out / ${unit}`, v: (m) => `$${price(Number(m.outputPrice ?? 0))}` },
    { k: lang === "zh" ? "缓存" : "Cache", v: (m) => `$${price(Number(m.cachePrice ?? 0))}` },
    {
      k: lang === "zh" ? "谷时价（×0.8）" : "Off-peak ×0.8",
      v: (m) => `$${price(Number(m.inputPrice ?? 0) * 0.8)} / $${price(Number(m.outputPrice ?? 0) * 0.8)}`,
    },
    { k: lang === "zh" ? "平均延迟" : "Latency", v: (m) => (resolvePerf(m.name) ? `${(resolvePerf(m.name)!.latencyMs / 1000).toFixed(2)}s` : "—") },
    { k: "TTFT", v: (m) => (resolvePerf(m.name) ? `${(resolvePerf(m.name)!.ttftMs / 1000).toFixed(2)}s` : "—") },
    { k: lang === "zh" ? "可用率" : "Uptime", v: (m) => (resolvePerf(m.name) ? `${resolvePerf(m.name)!.availability.toFixed(2)}%` : "—") },
    { k: lang === "zh" ? "推理" : "Reasoning", v: (m) => resolveProfile(m.name)?.rating.reasoning.toFixed(1) ?? "—" },
    { k: lang === "zh" ? "代码" : "Coding", v: (m) => resolveProfile(m.name)?.rating.coding.toFixed(1) ?? "—" },
    { k: lang === "zh" ? "中文" : "Chinese", v: (m) => resolveProfile(m.name)?.rating.chinese.toFixed(1) ?? "—" },
    { k: lang === "zh" ? "速度" : "Speed", v: (m) => resolveProfile(m.name)?.rating.speed.toFixed(1) ?? "—" },
    { k: lang === "zh" ? "性价比" : "Value", v: (m) => resolveProfile(m.name)?.rating.value.toFixed(1) ?? "—" },
    { k: lang === "zh" ? "适合" : "Best for", v: (m) => resolveProfile(m.name)?.bestFor[0]?.[lang] ?? "—" },
  ];

  return (
    <div className="dtl">
      <button className="dtl-back" onClick={onBack}>
        <ArrowLeft size={14} /> {lang === "zh" ? "模型矩阵" : "Model matrix"}
      </button>
      <header className="dtl-head">
        <div className="dtl-id">
          <div className="dtl-name">{lang === "zh" ? `${rows.length} 个模型并排` : `${rows.length} models side by side`}</div>
          <div className="dtl-meta">
            {lang === "zh" ? "同一把密钥、同一套参数，差异只在能力与单价" : "Same key, same params — only capability and price differ"}
          </div>
        </div>
      </header>

      <div className="cmp-grid" style={{ gridTemplateColumns: `140px repeat(${rows.length}, minmax(0, 1fr))` }}>
        <div className="cmp-cell cmp-label" />
        {rows.map((m) => (
          <div className="cmp-cell cmp-model" key={m.id}>
            <span className="mrow-mark" data-tone={(VENDOR_MARK[m.vendor] ?? { tone: "misc" }).tone}>
              {(VENDOR_MARK[m.vendor] ?? { glyph: m.vendor.slice(0, 1) }).glyph}
            </span>
            <b>{m.name}</b>
          </div>
        ))}
        {metrics.map((row) => (
          <Fragment key={row.k}>
            <div className="cmp-cell cmp-label">{row.k}</div>
            {rows.map((m) => (
              <div className="cmp-cell" key={m.id}>
                {row.v(m)}
              </div>
            ))}
          </Fragment>
        ))}
      </div>
    </div>
  );
}
