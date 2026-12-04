"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Activity, Coins, Download, RefreshCw, Timer, Zap } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { Card, CardHead, Empty, PageHeader, Pager, Segmented, Stat, useToast } from "@/components/ui";
import { TrendChart, type Point } from "@/components/trend-chart";
import { UsageApi } from "@/services/api";
import type { ModelUsage, RequestLog, Stats } from "@/types/api";
import { compact, dateTime, fillDays, ms, usd, usdCost } from "@/utils/format";

export default function UsagePage() {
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
      toast(err instanceof Error ? err.message : "加载失败", "err");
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

  const totalTokens = (stats?.inputTokens ?? 0) + (stats?.outputTokens ?? 0);

  return (
    <AppShell>
      <PageHeader
        title="使用记录"
        desc="按模型、时间维度核对每一次调用与计费。"
        actions={
          <>
            <button className="btn btn-icon" onClick={() => { loadSummary(); loadLogs(); }} title="刷新">
              <RefreshCw size={15} />
            </button>
            <a className="btn" href={UsageApi.exportUrl()} download>
              <Download size={14} /> 导出 CSV
            </a>
          </>
        }
      />

      <div className="grid g4" style={{ marginBottom: 20 }}>
        <Stat label="总请求数" value={compact(stats?.requests ?? 0)} hint={`近 ${days} 天`} icon={<Activity size={18} />} tone="blue" />
        <Stat
          label="总 Token"
          value={compact(totalTokens)}
          hint={`输入 ${compact(stats?.inputTokens ?? 0)} · 输出 ${compact(stats?.outputTokens ?? 0)} · 缓存 ${compact(stats?.cachedTokens ?? 0)}`}
          icon={<Zap size={18} />}
          tone="teal"
        />
        <Stat
          label="总消费"
          value={usd(stats?.cost ?? 0, 4)}
          hint={`标准 ${usd(stats?.standardCost ?? 0, 4)}`}
          icon={<Coins size={18} />}
          tone="orange"
        />
        <Stat label="平均耗时" value={ms(stats?.avgLatencyMs)} hint="网关平均响应" icon={<Timer size={18} />} tone="purple" />
      </div>

      <Card style={{ padding: "12px 16px", marginBottom: 18 }}>
        <div className="between" style={{ flexWrap: "wrap", gap: 10 }}>
          <div className="row" style={{ gap: 10 }}>
            <span style={{ fontSize: 13, color: "var(--muted)" }}>时间范围</span>
            <select className="select" style={{ width: 130, height: 36 }} value={days} onChange={(e) => setDays(e.target.value as "1" | "7" | "30")}>
              <option value="1">近 24 小时</option>
              <option value="7">近 7 天</option>
              <option value="30">近 30 天</option>
            </select>
            <span className="chip chip-teal">粒度：{granularity === "hour" ? "按小时" : "按天"}</span>
          </div>
          <Segmented
            value={granularity}
            onChange={setGranularity}
            options={[
              { value: "hour", label: "按小时" },
              { value: "day", label: "按天" },
            ]}
          />
        </div>
      </Card>

      <Card style={{ marginBottom: 18 }}>
        <CardHead title="调用趋势" sub="请求量与消耗随时间的分布" />
        <div style={{ padding: "16px 20px 18px" }}>
          <TrendChart data={series} metric="requests" height={180} format={(v) => v.toFixed(0)} />
        </div>
      </Card>

      <div className="grid g2" style={{ marginBottom: 18 }}>
        <Card>
          <CardHead
            title="模型分布"
            sub="按用量排序"
            extra={
              <Segmented
                size="sm"
                value={barMode}
                onChange={setBarMode}
                options={[
                  { value: "tokens", label: "按 Token" },
                  { value: "cost", label: "按实际消费" },
                ]}
              />
            }
          />
          {models.length === 0 ? (
            <Empty compact text="暂无模型用量" />
          ) : (
            <div style={{ padding: "16px 20px 20px", display: "flex", flexDirection: "column", gap: 13 }}>
              {models.slice(0, 8).map((m) => {
                const v = barMode === "tokens" ? m.tokens : m.cost;
                return (
                  <div key={m.model}>
                    <div className="between" style={{ fontSize: 12.5, marginBottom: 5 }}>
                      <span className="mono" style={{ color: "var(--fg2)" }}>{m.model}</span>
                      <span className="muted num">{barMode === "tokens" ? compact(m.tokens) : usdCost(m.cost)}</span>
                    </div>
                    <div style={{ height: 6, borderRadius: 6, background: "var(--card2)", overflow: "hidden" }}>
                      <div style={{ width: `${Math.max(2, (v / maxModel) * 100)}%`, height: "100%", borderRadius: 6, background: "linear-gradient(90deg,#2dd4bf,#0d9488)" }} />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </Card>

        <Card>
          <CardHead title="分组使用分布" sub="按渠道分组统计" />
          {models.length === 0 ? (
            <Empty compact text="暂无分组数据" />
          ) : (
            <div style={{ padding: "16px 20px 20px", display: "flex", flexDirection: "column", gap: 13 }}>
              {models.slice(0, 4).map((m, i) => {
                const colors = ["#14b8a6", "#8b5cf6", "#3b82f6", "#f59e0b"];
                const share = models.reduce((s, x) => s + x.cost, 0);
                const ratio = share ? m.cost / share : 0;
                return (
                  <div key={m.model} className="between" style={{ fontSize: 12.5 }}>
                    <span className="row" style={{ gap: 8 }}>
                      <span style={{ width: 8, height: 8, borderRadius: 3, background: colors[i % 4] }} />
                      <span style={{ color: "var(--fg2)" }}>{m.model}</span>
                    </span>
                    <span className="row" style={{ gap: 10 }}>
                      <span className="muted num">{(ratio * 100).toFixed(1)}%</span>
                      <span className="chip">{usdCost(m.cost)}</span>
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </Card>
      </div>

      <Card>
        <CardHead title="调用明细" sub={`共 ${total} 条`} extra={<span className="chip chip-teal">实时</span>} />
        {loading && logs.length === 0 ? (
          <div style={{ padding: 36, textAlign: "center", color: "var(--muted)" }}>加载中…</div>
        ) : logs.length === 0 ? (
          <Empty text="暂无调用记录" hint="调用 /v1/chat/completions 后这里会实时出现" />
        ) : (
          <>
            <div className="table-wrap">
              <table className="table wide">
                <thead>
                  <tr>
                    <th>时间</th>
                    <th>模型</th>
                    <th>端点</th>
                    <th>输入 / 输出</th>
                    <th>耗时</th>
                    <th>消费</th>
                    <th>状态</th>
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
                          {l.status === "success" ? "成功" : l.status === "aborted" ? "中断" : "失败"}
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
