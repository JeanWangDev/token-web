"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Activity, Coins, Download, RefreshCw, Timer, Zap } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { Card, CardHead, Empty, PageHeader, Pager, Segmented, Stat, useToast } from "@/components/ui";
import { Chart, chartTokens, type ChartOption } from "@/components/chart";

type Point = { date: string; requests: number; tokens: number; cost: number };
import { UsageApi } from "@/services/api";
import type { ModelUsage, RequestLog, Stats } from "@/types/api";
import { compact, dateTime, fillDays, ms, usd, usdCost } from "@/utils/format";
import { useI18n } from "@/lib/i18n";

export default function UsagePage() {
  const { t } = useI18n();
  const [days, setDays] = useState<"1" | "7" | "30">("1");
  const [granularity, setGranularity] = useState<"hour" | "day">("hour");
  const [stats, setStats] = useState<Stats | null>(null);
  const [series, setSeries] = useState<Point[]>([]);
  const [models, setModels] = useState<ModelUsage[]>([]);
  const [logs, setLogs] = useState<RequestLog[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [size, setSize] = useState(20);
  const [barMode, setBarMode] = useState<"tokens" | "cost">("tokens");
  const [loading, setLoading] = useState(true);
  const toast = useToast();

  const loadSummary = useCallback(async () => {
    setLoading(true);
    try {
      const res = await UsageApi.summary(Number(days));
      setStats(res.stats);
      setSeries(fillDays(res.series ?? [], Math.max(2, Number(days))));
      setModels(res.models ?? []);
    } catch (err) {
      toast(err instanceof Error ? err.message : t("加载失败"), "err");
    } finally {
      setLoading(false);
    }
  }, [days, toast]);

  const loadLogs = useCallback(async () => {
    try {
      const res = await UsageApi.logs({ limit: size, offset: (page - 1) * size });
      setLogs(res.items ?? []);
      setTotal(res.total ?? 0);
    } catch {
      /* ignore */
    }
  }, [page, size]);

  useEffect(() => {
    loadSummary();
  }, [loadSummary]);

  useEffect(() => {
    loadLogs();
  }, [loadLogs]);

  const maxModel = useMemo(() => {
    const vals = models.map((m) => (barMode === "tokens" ? m.tokens : m.cost));
    return Math.max(1, ...vals);
  }, [models, barMode]);

  /* ── 趋势：请求量（柱）+ Token（线） ── */
  const trendOption = useMemo<ChartOption>(() => {
    const tk = chartTokens();
    return {
      animationDuration: 500,
      grid: { left: 6, right: 6, top: 34, bottom: 2, containLabel: true },
      tooltip: {
        trigger: "axis",
        backgroundColor: tk.dark ? "rgba(20,24,33,.94)" : "rgba(255,255,255,.97)",
        borderColor: tk.border,
        borderWidth: 1,
        textStyle: { color: tk.fg, fontSize: 12 },
      },
      legend: {
        top: 0,
        right: 0,
        icon: "roundRect",
        itemWidth: 8,
        itemHeight: 8,
        textStyle: { color: tk.muted, fontSize: 11.5 },
      },
      xAxis: {
        type: "category",
        data: series.map((p) => String(p.date).slice(5)),
        axisTick: { show: false },
        axisLine: { lineStyle: { color: tk.border } },
        axisLabel: { color: tk.muted2, fontSize: 11 },
      },
      yAxis: [
        {
          type: "value",
          splitLine: { lineStyle: { color: tk.border, type: "dashed" } },
          axisLabel: { color: tk.muted2, fontSize: 11 },
        },
        {
          type: "value",
          splitLine: { show: false },
          axisLabel: { color: tk.muted2, fontSize: 11, formatter: (v: number) => compact(v) },
        },
      ],
      series: [
        {
          name: t("请求数"),
          type: "bar",
          barWidth: "42%",
          data: series.map((p) => Number(p.requests ?? 0)),
          itemStyle: { borderRadius: [5, 5, 0, 0], color: `${tk.primary}bb` },
        },
        {
          name: "Token",
          type: "line",
          yAxisIndex: 1,
          smooth: 0.35,
          showSymbol: false,
          data: series.map((p) => Number(p.tokens ?? 0)),
          lineStyle: { width: 2.2, color: tk.primary2 },
          itemStyle: { color: tk.primary2 },
        },
      ],
    };
  }, [series, t]);

  /* ── 模型用量横向条形 ── */
  const barOption = useMemo<ChartOption>(() => {
    const tk = chartTokens();
    const rows = models.slice(0, 8).slice().reverse();
    return {
      animationDuration: 500,
      grid: { left: 4, right: 58, top: 6, bottom: 2, containLabel: true },
      tooltip: {
        trigger: "axis",
        axisPointer: { type: "shadow" },
        backgroundColor: tk.dark ? "rgba(20,24,33,.94)" : "rgba(255,255,255,.97)",
        borderColor: tk.border,
        borderWidth: 1,
        textStyle: { color: tk.fg, fontSize: 12 },
        valueFormatter: (v: unknown) =>
          barMode === "tokens" ? compact(Number(v ?? 0)) : usdCost(Number(v ?? 0)),
      },
      xAxis: { type: "value", splitLine: { lineStyle: { color: tk.border, type: "dashed" } }, axisLabel: { show: false } },
      yAxis: {
        type: "category",
        data: rows.map((m) => m.model),
        axisTick: { show: false },
        axisLine: { show: false },
        axisLabel: { color: tk.muted, fontSize: 11 },
      },
      series: [
        {
          type: "bar",
          barWidth: 11,
          data: rows.map((m) => (barMode === "tokens" ? m.tokens : m.cost)),
          itemStyle: {
            borderRadius: [0, 6, 6, 0],
            color: {
              type: "linear",
              x: 0,
              y: 0,
              x2: 1,
              y2: 0,
              colorStops: [
                { offset: 0, color: tk.primary },
                { offset: 1, color: tk.primary2 },
              ],
            },
          },
          label: {
            show: true,
            position: "right",
            fontSize: 10.5,
            color: tk.muted,
            formatter: (p: { value?: unknown }) =>
              barMode === "tokens" ? compact(Number(p.value ?? 0)) : usdCost(Number(p.value ?? 0)),
          },
        },
      ],
    };
  }, [models, barMode, t]);

  /* ── 分组/模型消费占比环形 ── */
  const pieOption = useMemo<ChartOption>(() => {
    const tk = chartTokens();
    const rows = models.slice(0, 5).map((m) => ({ name: m.model, value: Number(m.cost || 0) }));
    return {
      animationDuration: 500,
      color: ["#14b8a6", "#8b5cf6", "#3b82f6", "#f59e0b", "#ec4899"],
      tooltip: {
        trigger: "item",
        backgroundColor: tk.dark ? "rgba(20,24,33,.94)" : "rgba(255,255,255,.97)",
        borderColor: tk.border,
        borderWidth: 1,
        textStyle: { color: tk.fg, fontSize: 12 },
        valueFormatter: (v: unknown) => usdCost(Number(v ?? 0)),
      },
      legend: {
        bottom: 0,
        left: "center",
        icon: "circle",
        itemWidth: 7,
        itemHeight: 7,
        itemGap: 10,
        textStyle: { color: tk.muted, fontSize: 10.5 },
      },
      series: [
        {
          type: "pie",
          radius: ["50%", "72%"],
          center: ["50%", "44%"],
          padAngle: 2,
          itemStyle: { borderColor: tk.card, borderWidth: 2, borderRadius: 5 },
          label: { show: false },
          labelLine: { show: false },
          data: rows,
        },
      ],
    };
  }, [models, t]);

  const totalTokens = (stats?.inputTokens ?? 0) + (stats?.outputTokens ?? 0);

  return (
    <AppShell>
      <PageHeader
        title={t("使用记录")}
        desc={t("按模型、时间维度核对每一次调用与计费。")}
        actions={
          <>
            <button className="btn btn-icon" onClick={() => { loadSummary(); loadLogs(); }} title={t("刷新")}>
              <RefreshCw size={15} />
            </button>
            <a className="btn" href={UsageApi.exportUrl()} download>
              <Download size={14} /> {t("导出 CSV")}
            </a>
          </>
        }
      />

      <div className="grid g4" style={{ marginBottom: 20 }}>
        <Stat label={t("总请求数")} value={compact(stats?.requests ?? 0)} hint={t("dash.lastDays", { n: days })} icon={<Activity size={18} />} tone="blue" />
        <Stat
          label={t("总 Token")}
          value={compact(totalTokens)}
          hint={t("dash.ioHint", { i: compact(stats?.inputTokens ?? 0), o: compact(stats?.outputTokens ?? 0), c: compact(stats?.cachedTokens ?? 0) })}
          icon={<Zap size={18} />}
          tone="teal"
        />
        <Stat
          label={t("总消费")}
          value={usd(stats?.cost ?? 0, 4)}
          hint={t("dash.standard", { v: usd(stats?.standardCost ?? 0, 4) })}
          icon={<Coins size={18} />}
          tone="orange"
        />
        <Stat label={t("平均耗时")} value={ms(stats?.avgLatencyMs)} hint={t("网关平均响应")} icon={<Timer size={18} />} tone="purple" />
      </div>

      <Card style={{ padding: "12px 16px", marginBottom: 18 }}>
        <div className="between" style={{ flexWrap: "wrap", gap: 10 }}>
          <div className="row" style={{ gap: 10 }}>
            <span style={{ fontSize: 13, color: "var(--muted)" }}>{t("时间范围")}</span>
            <select className="select" style={{ width: 130, height: 36 }} value={days} onChange={(e) => setDays(e.target.value as "1" | "7" | "30")}>
              <option value="1">{t("近 24 小时")}</option>
              <option value="7">{t("近 7 天")}</option>
              <option value="30">{t("近 30 天")}</option>
            </select>
            <span className="chip chip-teal">{t("粒度")}：{granularity === "hour" ? t("按小时") : t("按天")}</span>
          </div>
          <Segmented
            value={granularity}
            onChange={setGranularity}
            options={[
              { value: "hour", label: t("按小时") },
              { value: "day", label: t("按天") },
            ]}
          />
        </div>
      </Card>

      <Card style={{ marginBottom: 18 }}>
        <CardHead title={t("调用趋势")} sub={t("请求量与消耗随时间的分布")} />
        <div style={{ padding: "16px 20px 18px" }}>
          <Chart option={trendOption} height={214} />
        </div>
      </Card>

      <div className="grid g2" style={{ marginBottom: 18 }}>
        <Card>
          <CardHead
            title={t("模型分布")}
            sub={t("按用量排序")}
            extra={
              <Segmented
                size="sm"
                value={barMode}
                onChange={setBarMode}
                options={[
                  { value: "tokens", label: t("按 Token") },
                  { value: "cost", label: t("按实际消费") },
                ]}
              />
            }
          />
          {models.length === 0 ? (
            <Empty compact text={t("暂无模型用量")} />
          ) : (
            <div style={{ padding: "10px 12px 16px" }}>
              <Chart option={barOption} height={Math.max(200, Math.min(models.length, 8) * 34 + 40)} />
            </div>
          )}
        </Card>

        <Card>
          <CardHead title={t("分组使用分布")} sub={t("按渠道分组统计")} />
          {models.length === 0 ? (
            <Empty compact text={t("暂无分组数据")} />
          ) : (
            <div style={{ padding: "10px 12px 16px" }}>
              <Chart option={pieOption} height={238} />
            </div>
          )}
        </Card>
      </div>

      <Card>
        <CardHead title={t("调用明细")} sub={t("dash.totalRows", { n: total })} extra={<span className="chip chip-teal">{t("实时")}</span>} />
        {loading && logs.length === 0 ? (
          <div style={{ padding: 36, textAlign: "center", color: "var(--muted)" }}>{t("加载中…")}</div>
        ) : logs.length === 0 ? (
          <Empty text={t("暂无调用记录")} hint={t("调用 /v1/chat/completions 后这里会实时出现")} />
        ) : (
          <>
            <div className="table-wrap">
              <table className="table wide">
                <thead>
                  <tr>
                    <th>{t("时间")}</th>
                    <th>{t("模型")}</th>
                    <th>{t("端点")}</th>
                    <th>{t("输入 / 输出")}</th>
                    <th>{t("耗时")}</th>
                    <th>{t("消费")}</th>
                    <th>{t("状态")}</th>
                  </tr>
                </thead>
                <tbody>
                  {logs.map((l) => (
                    <tr key={l.id}>
                      <td style={{ fontSize: 12.5, color: "var(--muted2)", whiteSpace: "nowrap" }}>{dateTime(l.createdAt)}</td>
                      <td className="mono" style={{ fontSize: 12.5 }}>{l.model}</td>
                      <td><span className="chip">{l.endpoint}</span></td>
                      <td className="num" style={{ fontSize: 12.5 }}>{compact(l.inputTokens)} / {compact(l.outputTokens)}</td>
                      <td className="num" style={{ fontSize: 12.5 }}>{ms(l.latencyMs)}</td>
                      <td className="num" style={{ fontSize: 12.5 }}>{usdCost(l.cost)}</td>
                      <td>
                        <span className={`chip ${l.status === "success" ? "chip-green" : l.status === "aborted" ? "chip-orange" : "chip-red"}`}>
                          {l.status === "success" ? t("成功") : l.status === "aborted" ? t("中断") : t("失败")}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pager total={total} page={page} size={size} onPage={setPage} onSize={(s) => { setSize(s); setPage(1); }} />
          </>
        )}
      </Card>
    </AppShell>
  );
}
