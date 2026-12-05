"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Activity,
  ArrowRight,
  ArrowUpRight,
  Coins,
  Gauge,
  KeyRound,
  Percent,
  RefreshCw,
  Timer,
  Wallet,
  Zap,
} from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { Chart, chartTokens, type ChartOption } from "@/components/chart";
import { Card, CardHead, Empty, Segmented, useToast } from "@/components/ui";
import { DashboardApi, UsageApi } from "@/services/api";
import type { DashboardData } from "@/types/api";
import { compact, dateTime, fillDays, ms, usd, usdCost } from "@/utils/format";
import { useI18n } from "@/lib/i18n";

type Point = { date: string; requests: number; tokens: number; cost: number };

const PALETTE = ["#2dd4bf", "#6366f1", "#f59e0b", "#ec4899", "#0ea5e9", "#8b5cf6", "#22c55e"];

export default function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [series, setSeries] = useState<Point[]>([]);
  const [days, setDays] = useState<"7" | "30">("7");
  const [granularity, setGranularity] = useState<"day" | "hour">("day");
  const [loading, setLoading] = useState(true);
  const toast = useToast();
  const { t } = useI18n();

  const load = useCallback(
    async (d: number) => {
      setLoading(true);
      try {
        const [overview, summary] = await Promise.all([DashboardApi.overview(), UsageApi.summary(d)]);
        setData(overview);
        setSeries(fillDays(summary.series ?? [], d));
      } catch (err) {
        toast(err instanceof Error ? err.message : t("dash.loadFailed"), "err");
      } finally {
        setLoading(false);
      }
    },
    [toast],
  );

  useEffect(() => {
    load(Number(days));
  }, [load, days]);

  const today = data?.today;
  const modelRows = data?.models ?? [];
  const hasTrend = series.some((p) => Number(p.cost ?? 0) > 0 || Number(p.requests ?? 0) > 0);

  /* ── 图 1：消耗趋势（面积线 + 请求柱，双轴） ── */
  const trendOption = useMemo<ChartOption>(() => {
    const tk = chartTokens();
    const labels = series.map((p) => String(p.date).slice(5));
    return {
      animationDuration: 520,
      grid: { left: 8, right: 18, top: 38, bottom: 6, containLabel: true },
      tooltip: {
        trigger: "axis",
        backgroundColor: tk.dark ? "rgba(20,24,33,.94)" : "rgba(255,255,255,.97)",
        borderColor: tk.border,
        borderWidth: 1,
        padding: [8, 11],
        textStyle: { color: tk.fg, fontSize: 12 },
        axisPointer: { type: "line", lineStyle: { color: tk.border, width: 1 } },
      },
      legend: {
        top: 0,
        right: 0,
        icon: "roundRect",
        itemWidth: 8,
        itemHeight: 8,
        itemGap: 14,
        textStyle: { color: tk.muted, fontSize: 11.5 },
      },
      xAxis: {
        type: "category",
        data: labels,
        boundaryGap: true,
        axisTick: { show: false },
        axisLine: { lineStyle: { color: tk.border } },
        axisLabel: { color: tk.muted2, fontSize: 11, hideOverlap: true },
      },
      yAxis: [
        {
          type: "value",
          splitLine: { lineStyle: { color: tk.border, type: "dashed" } },
          axisLabel: { color: tk.muted2, fontSize: 11, formatter: (v: number) => `$${v}` },
        },
        {
          type: "value",
          splitLine: { show: false },
          axisLabel: { color: tk.muted2, fontSize: 11 },
        },
      ],
      series: [
        {
          name: t("dash.colCost"),
          type: "line",
          smooth: 0.36,
          symbol: "circle",
          symbolSize: 6,
          showSymbol: false,
          data: series.map((p) => Number(p.cost ?? 0)),
          lineStyle: { width: 2.4, color: tk.primary },
          itemStyle: { color: tk.primary },
          areaStyle: {
            color: {
              type: "linear",
              x: 0,
              y: 0,
              x2: 0,
              y2: 1,
              colorStops: [
                { offset: 0, color: `${tk.primary}55` },
                { offset: 1, color: `${tk.primary}00` },
              ],
            },
          },
        },
        {
          name: t("dash.colReq"),
          type: "bar",
          yAxisIndex: 1,
          barWidth: "34%",
          data: series.map((p) => Number(p.requests ?? 0)),
          itemStyle: { color: `${tk.primary2}44`, borderRadius: [4, 4, 0, 0] },
        },
      ],
    };
  }, [series, t]);

  /* ── 图 2：模型分布环形图 ── */
  const pieOption = useMemo<ChartOption>(() => {
    const tk = chartTokens();
    const rows = modelRows.slice(0, 6).map((m) => ({ name: m.model, value: Number(m.cost || 0) }));
    const total = rows.reduce((s, r) => s + r.value, 0);
    return {
      animationDuration: 520,
      color: PALETTE,
      tooltip: {
        trigger: "item",
        backgroundColor: tk.dark ? "rgba(20,24,33,.94)" : "rgba(255,255,255,.97)",
        borderColor: tk.border,
        borderWidth: 1,
        textStyle: { color: tk.fg, fontSize: 12 },
        valueFormatter: (v: unknown) => usdCost(Number(v ?? 0)),
      },
      title: {
        text: usdCost(total),
        subtext: t("dash.totalSpend"),
        left: "center",
        top: "38%",
        textStyle: { color: tk.fg, fontSize: 17, fontWeight: 700 },
        subtextStyle: { color: tk.muted2, fontSize: 11 },
      },
      legend: {
        bottom: 0,
        left: "center",
        icon: "circle",
        itemWidth: 7,
        itemHeight: 7,
        itemGap: 10,
        textStyle: { color: tk.muted, fontSize: 11 },
      },
      series: [
        {
          type: "pie",
          radius: ["58%", "78%"],
          center: ["50%", "44%"],
          avoidLabelOverlap: true,
          padAngle: 2,
          itemStyle: { borderColor: tk.card, borderWidth: 2, borderRadius: 5 },
          label: { show: false },
          labelLine: { show: false },
          data: rows,
        },
      ],
    };
  }, [modelRows, t]);

  /* ── Hero 迷你走势 ── */
  const miniOption = useMemo<ChartOption>(() => {
    return {
      animationDuration: 600,
      grid: { left: 0, right: 0, top: 6, bottom: 0 },
      xAxis: { type: "category", show: false, data: series.map((p) => p.date), boundaryGap: false },
      yAxis: { type: "value", show: false, min: 0, max: (v: { max: number }) => Math.max(0.02, v.max * 1.25) },
      series: [
        {
          type: "line",
          smooth: 0.4,
          showSymbol: false,
          data: series.map((p) => Number(p.cost ?? 0)),
          lineStyle: { width: 2, color: "rgba(255,255,255,.92)" },
          areaStyle: {
            color: {
              type: "linear",
              x: 0,
              y: 0,
              x2: 0,
              y2: 1,
              colorStops: [
                { offset: 0, color: "rgba(255,255,255,.34)" },
                { offset: 1, color: "rgba(255,255,255,0)" },
              ],
            },
          },
        },
      ],
    };
  }, [series]);

  const metrics = [
    { icon: Gauge, label: t("dash.perf"), value: `${data?.rpm ?? 0} RPM`, hint: t("dash.tpmHint", { v: compact(data?.tpm ?? 0) }) },
    { icon: Timer, label: t("dash.avgResp"), value: ms(today?.avgLatencyMs), hint: t("dash.avgRespHint") },
    {
      icon: Percent,
      label: t("dash.todayCache"),
      value: `${((data?.todayCacheRate ?? 0) * 100).toFixed(1)}%`,
      hint: t("dash.todayCacheHint"),
    },
    {
      icon: Activity,
      label: t("dash.historyCache"),
      value: `${((data?.historyCacheRate ?? 0) * 100).toFixed(1)}%`,
      hint: t("dash.historyCacheHint"),
    },
  ];

  return (
    <AppShell>
      {/* 页头 */}
      <div className="between" style={{ alignItems: "flex-end", marginBottom: 18, flexWrap: "wrap", gap: 12 }}>
        <div>
          <div className="row" style={{ gap: 7, marginBottom: 6 }}>
            <span className="live-dot" />
            <span style={{ fontSize: 11.5, letterSpacing: ".1em", textTransform: "uppercase", color: "var(--muted2)" }}>
              {t("dash.title")}
            </span>
          </div>
          <h1 style={{ fontSize: 26, fontWeight: 730, letterSpacing: "-0.035em", lineHeight: 1.15 }}>
            {t("dash.desc")}
          </h1>
        </div>
        <div className="row" style={{ gap: 8 }}>
          <button className="btn btn-sm btn-icon" onClick={() => load(Number(days))} title={t("common.refresh")}>
            <RefreshCw size={14} className={loading ? "spin" : ""} />
          </button>
          <Link href="/docs" className="btn btn-sm">{t("nav.docs")}</Link>
          <Link href="/keys" className="btn btn-sm btn-primary">
            <KeyRound size={14} /> {t("keys.create")}
          </Link>
        </div>
      </div>

      {/* Hero */}
      <section className="hero-card">
        <div className="hero-glow" aria-hidden />
        <div className="hero-left">
          <div className="hero-eyebrow">
            <Wallet size={13.5} /> {t("dash.balance")}
          </div>
          <div className="hero-amount num">{usd(data?.balance ?? 0, 2)}</div>
          <div className="hero-tags">
            <span>
              {t("dash.todayCost")} <b className="num">{usdCost(today?.cost ?? 0)}</b>
            </span>
            <span>
              {t("dash.todayReq")} <b className="num">{compact(today?.requests ?? 0)}</b>
            </span>
            <span>
              {t("dash.todayToken")} <b className="num">{compact((today?.inputTokens ?? 0) + (today?.outputTokens ?? 0))}</b>
            </span>
            <span>
              {t("dash.totalToken")} <b className="num">{compact(data?.totalTokens ?? 0)}</b>
            </span>
          </div>
          <div className="hero-actions">
            <Link href="/billing" className="hero-btn">
              <Coins size={14} /> {t("dash.recharge")}
            </Link>
            <Link href="/usage" className="hero-btn ghost">
              <Zap size={14} /> {t("dash.q2")}
            </Link>
          </div>
        </div>
        <div className="hero-right">
          <div className="hero-right-head">
            <span>{t("dash.trend")}</span>
            <span className="num">{days}D</span>
          </div>
          {hasTrend ? (
            <Chart option={miniOption} height={96} />
          ) : (
            <div className="hero-empty">
              <b>{t("dash.noRecent")}</b>
              <span>{t("dash.noRecentHint")}</span>
            </div>
          )}
        </div>
      </section>

      {/* 性能指标带 */}
      <div className="metric-band">
        {metrics.map(({ icon: Icon, label, value, hint }) => (
          <div key={label} className="metric-cell">
            <span className="metric-icon">
              <Icon size={14} strokeWidth={2} />
            </span>
            <div style={{ minWidth: 0 }}>
              <div className="metric-label">{label}</div>
              <div className="metric-value num">{value}</div>
              <div className="metric-hint">{hint}</div>
            </div>
          </div>
        ))}
      </div>

      {/* 趋势 + 分布 */}
      <div className="grid g-trend">
        <Card>
          <CardHead
            title={t("dash.trend")}
            sub={t("dash.trendDesc", { n: days })}
            extra={
              <div className="row" style={{ gap: 8 }}>
                <select
                  className="select"
                  style={{ width: 118, height: 32, fontSize: 12.5 }}
                  value={days}
                  onChange={(e) => setDays(e.target.value as "7" | "30")}
                >
                  <option value="7">{t("dash.last7")}</option>
                  <option value="30">{t("dash.last30")}</option>
                </select>
                <Segmented
                  value={granularity}
                  onChange={setGranularity}
                  options={[
                    { value: "day", label: t("dash.byDay") },
                    { value: "hour", label: t("dash.byHour") },
                  ]}
                />
              </div>
            }
          />
          {hasTrend ? (
            <div style={{ padding: "4px 16px 12px" }}>
              <Chart option={trendOption} height={292} />
            </div>
          ) : (
            <Empty compact text={t("common.empty")} hint={t("dash.noRecentHint")} />
          )}
        </Card>

        <Card>
          <CardHead
            title={t("dash.modelDist")}
            sub={t("dash.modelDistDesc")}
            extra={<Link href="/models" className="chip chip-teal">{t("dash.allModels")}</Link>}
          />
          {modelRows.length === 0 ? (
            <Empty compact text={t("common.empty")} hint={t("dash.noModelData")} />
          ) : (
            <div style={{ padding: "4px 10px 14px" }}>
              <Chart option={pieOption} height={286} />
            </div>
          )}
        </Card>
      </div>

      {/* 最近 + 快捷 */}
      <div className="grid g-side">
        <Card>
          <CardHead
            title={t("dash.recent")}
            sub={t("dash.recentDesc")}
            extra={<Link href="/usage" className="btn btn-sm">{t("dash.viewAll")} <ArrowRight size={13} /></Link>}
          />
          {(data?.recent ?? []).length === 0 ? (
            <Empty
              text={t("dash.noUsage")}
              hint={t("dash.noUsageHint")}
              action={<Link href="/docs" className="btn btn-sm btn-primary">{t("dash.viewExample")}</Link>}
            />
          ) : (
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>{t("dash.colModel")}</th>
                    <th>{t("dash.colToken")}</th>
                    <th>{t("dash.colLatency")}</th>
                    <th>{t("dash.colCost")}</th>
                    <th>{t("dash.colTime")}</th>
                  </tr>
                </thead>
                <tbody>
                  {(data?.recent ?? []).slice(0, 5).map((r) => (
                    <tr key={r.id}>
                      <td className="mono" style={{ fontSize: 12.5 }}>{r.model}</td>
                      <td className="num">{compact(r.inputTokens + r.outputTokens)}</td>
                      <td className="num">{ms(r.latencyMs)}</td>
                      <td className="num">{usdCost(r.cost)}</td>
                      <td style={{ color: "var(--muted2)", fontSize: 12.5 }}>{dateTime(r.createdAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>

        <Card>
          <CardHead title={t("dash.quick")} />
          <div style={{ padding: 8 }}>
            {[
              { href: "/keys", label: t("dash.q1"), desc: t("dash.q1d") },
              { href: "/usage", label: t("dash.q2"), desc: t("dash.q2d") },
              { href: "/redeem", label: t("dash.q3"), desc: t("dash.q3d") },
              { href: "/billing", label: t("dash.q4"), desc: t("dash.q4d") },
            ].map((item) => (
              <Link key={item.href} href={item.href} className="quick-row">
                <div>
                  <div style={{ fontSize: 13.5, fontWeight: 560, color: "var(--fg)" }}>{item.label}</div>
                  <div style={{ fontSize: 11.5, color: "var(--muted)", marginTop: 2 }}>{item.desc}</div>
                </div>
                <ArrowUpRight size={15} style={{ color: "var(--muted2)" }} />
              </Link>
            ))}
          </div>
        </Card>
      </div>

      <style>{`@keyframes spin { to { transform: rotate(360deg); } } .spin { animation: spin 1s linear infinite; }`}</style>
    </AppShell>
  );
}
