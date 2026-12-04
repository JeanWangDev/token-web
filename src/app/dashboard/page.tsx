"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Activity,
  ArrowRight,
  BarChart3,
  Coins,
  Flame,
  Gauge,
  KeyRound,
  Percent,
  RefreshCw,
  Timer,
  Wallet,
  Zap,
} from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { TrendChart, type Point } from "@/components/trend-chart";
import { Card, CardHead, Empty, PageHeader, Segmented, Stat, useToast } from "@/components/ui";
import { DashboardApi, UsageApi } from "@/services/api";
import type { DashboardData } from "@/types/api";
import { compact, dateTime, fillDays, ms, usd, usdCost } from "@/utils/format";

export default function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [series, setSeries] = useState<Point[]>([]);
  const [days, setDays] = useState<"7" | "30">("7");
  const [granularity, setGranularity] = useState<"day" | "hour">("day");
  const [loading, setLoading] = useState(true);
  const toast = useToast();

  const load = useCallback(
    async (d: number) => {
      setLoading(true);
      try {
        const [overview, summary] = await Promise.all([DashboardApi.overview(), UsageApi.summary(d)]);
        setData(overview);
        setSeries(fillDays(summary.series ?? [], d));
      } catch (err) {
        toast(err instanceof Error ? err.message : "加载失败", "err");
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
  const modelTotalCost = useMemo(
    () => modelRows.reduce((sum, m) => sum + Number(m.cost || 0), 0),
    [modelRows],
  );

  return (
    <AppShell>
      <PageHeader
        title="仪表盘"
        desc="余额、密钥与调用量一览，数据来自网关实时计量。"
        actions={
          <>
            <Link href="/docs" className="btn">接入文档</Link>
            <Link href="/keys" className="btn btn-primary">创建 API 密钥</Link>
          </>
        }
      />

      <div className="grid g2" style={{ marginBottom: 20 }}>
        <Stat label="余额" value={usd(data?.balance ?? 0, 2)} hint="可用余额" icon={<Wallet size={18} />} tone="teal" />
        <Stat
          label="API 密钥"
          value={`${data?.keyActiveCount ?? 0}`}
          hint={`共 ${data?.keyCount ?? 0} 把 · ${data?.concurrency ?? 0} 并发`}
          icon={<KeyRound size={18} />}
          tone="purple"
        />
        <Stat label="今日请求" value={compact(today?.requests ?? 0)} hint="总计" icon={<Activity size={18} />} tone="blue" />
        <Stat
          label="今日消费"
          value={usdCost(today?.cost ?? 0)}
          hint={`标准 ${usdCost(today?.standardCost ?? 0)}`}
          icon={<Coins size={18} />}
          tone="orange"
        />
        <Stat
          label="今日 Token"
          value={compact((today?.inputTokens ?? 0) + (today?.outputTokens ?? 0))}
          hint={`输入 ${compact(today?.inputTokens ?? 0)} · 输出 ${compact(today?.outputTokens ?? 0)} · 缓存 ${compact(today?.cachedTokens ?? 0)}`}
          icon={<Zap size={18} />}
          tone="pink"
        />
        <Stat
          label="累计 Token"
          value={compact(data?.totalTokens ?? 0)}
          hint="全部历史用量"
          icon={<Flame size={18} />}
          tone="yellow"
        />
        <Stat
          label="性能指标"
          value={`${data?.rpm ?? 0} RPM`}
          hint={`${compact(data?.tpm ?? 0)} TPM（近 1 分钟）`}
          icon={<Gauge size={18} />}
          tone="teal"
        />
        <Stat
          label="平均响应"
          value={ms(today?.avgLatencyMs)}
          hint="今日平均响应耗时"
          icon={<Timer size={18} />}
          tone="purple"
        />
        <Stat
          label="今日缓存命中率"
          value={`${((data?.todayCacheRate ?? 0) * 100).toFixed(1)}%`}
          hint="缓存命中 token 占比"
          icon={<Percent size={18} />}
          tone="green"
        />
        <Stat
          label="历史缓存命中率"
          value={`${((data?.historyCacheRate ?? 0) * 100).toFixed(1)}%`}
          hint="全部历史平均"
          icon={<BarChart3 size={18} />}
          tone="blue"
        />
      </div>

      <Card style={{ padding: "12px 16px", marginBottom: 20 }}>
        <div className="between" style={{ flexWrap: "wrap", gap: 10 }}>
          <div className="row" style={{ gap: 10 }}>
            <span style={{ fontSize: 13, color: "var(--muted)" }}>时间范围</span>
            <select
              className="select"
              style={{ width: 132, height: 36 }}
              value={days}
              onChange={(e) => setDays(e.target.value as "7" | "30")}
            >
              <option value="7">近 7 天</option>
              <option value="30">近 30 天</option>
            </select>
            <button className="btn btn-sm btn-icon" onClick={() => load(Number(days))} title="刷新">
              <RefreshCw size={14} className={loading ? "spin" : ""} />
            </button>
            <span className="chip chip-teal">粒度：{granularity === "day" ? "按天" : "按小时"}</span>
          </div>
          <Segmented
            value={granularity}
            onChange={setGranularity}
            options={[
              { value: "day", label: "按天" },
              { value: "hour", label: "按小时" },
            ]}
          />
        </div>
      </Card>

      <div className="grid grid-chart" style={{ marginBottom: 20 }}>
        <Card>
          <CardHead
            title="消耗趋势"
            sub={`近 ${days} 天请求与消费走势`}
            extra={<Link href="/usage" className="btn btn-sm">明细 <ArrowRight size={13} /></Link>}
          />
          <div style={{ padding: "16px 20px 18px" }}>
            <TrendChart data={series} metric="cost" height={190} format={(v) => v.toFixed(4)} />
          </div>
        </Card>

        <Card>
          <CardHead
            title="模型分布"
            sub="按实际消费排序"
            extra={<Link href="/models" className="chip chip-teal">全部模型</Link>}
          />
          {modelRows.length === 0 ? (
            <Empty compact text="暂无数据" hint="开始调用后，这里显示各模型消耗占比" />
          ) : (
            <div style={{ padding: "14px 20px 18px", display: "flex", flexDirection: "column", gap: 14 }}>
              {modelRows.slice(0, 5).map((m) => {
                const ratio = modelTotalCost ? Number(m.cost) / modelTotalCost : 0;
                return (
                  <div key={m.model}>
                    <div className="between" style={{ fontSize: 12.5, marginBottom: 6 }}>
                      <span className="mono" style={{ color: "var(--fg2)" }}>{m.model}</span>
                      <span className="muted num">{usdCost(m.cost)}</span>
                    </div>
                    <div style={{ height: 6, borderRadius: 6, background: "var(--card2)", overflow: "hidden" }}>
                      <div
                        style={{
                          width: `${Math.max(3, ratio * 100)}%`,
                          height: "100%",
                          borderRadius: 6,
                          background: "linear-gradient(90deg, #2dd4bf, #0d9488)",
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </Card>
      </div>

      <div className="grid grid-side">
        <Card>
          <CardHead title="最近使用" sub="最新 5 条调用记录" extra={<Link href="/usage" className="btn btn-sm">查看全部</Link>} />
          {(data?.recent ?? []).length === 0 ? (
            <Empty
              text="暂无使用记录"
              hint="开始使用 API 后，这里会显示最近的请求"
              action={<Link href="/docs" className="btn btn-sm btn-primary">查看接入示例</Link>}
            />
          ) : (
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>模型</th>
                    <th>Token</th>
                    <th>耗时</th>
                    <th>消费</th>
                    <th>时间</th>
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
          <CardHead title="快捷操作" />
          <div style={{ padding: 8 }}>
            {[
              { href: "/keys", label: "创建 API 密钥", desc: "生成新的 sk- 密钥并设置分组" },
              { href: "/usage", label: "查看使用记录", desc: "按模型、时间筛选调用明细" },
              { href: "/redeem", label: "兑换码", desc: "使用兑换码充值余额或并发" },
              { href: "/billing", label: "充值余额", desc: "选择套餐，即刻到账" },
            ].map((item) => (
              <Link key={item.href} href={item.href} className="between" style={{ padding: "12px 12px", borderRadius: 10 }}>
                <div>
                  <div style={{ fontSize: 13.5, fontWeight: 550, color: "var(--fg)" }}>{item.label}</div>
                  <div style={{ fontSize: 11.5, color: "var(--muted)", marginTop: 2 }}>{item.desc}</div>
                </div>
                <ArrowRight size={15} style={{ color: "var(--muted2)" }} />
              </Link>
            ))}
          </div>
        </Card>
      </div>

      <style>{`@keyframes spin { to { transform: rotate(360deg); } } .spin { animation: spin 1s linear infinite; }`}</style>
    </AppShell>
  );
}
