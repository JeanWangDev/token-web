"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { RefreshCw, Search } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { Card, Empty, PageHeader, Pager, Segmented, useToast } from "@/components/ui";
import { BillingApi } from "@/services/api";
import type { Order } from "@/types/api";
import { dateTime, usdCost } from "@/utils/format";

const STATUS_LABEL: Record<string, string> = { paid: "已支付", pending: "待支付", closed: "已关闭" };

export default function OrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [q, setQ] = useState("");
  const [status, setStatus] = useState<"all" | "paid" | "pending">("all");
  const [page, setPage] = useState(1);
  const [size, setSize] = useState(20);
  const toast = useToast();

  const load = useCallback(async () => {
    try {
      const res = await BillingApi.orders();
      setOrders(res.items ?? []);
    } catch (err) {
      toast(err instanceof Error ? err.message : "加载失败", "err");
    }
  }, [toast]);

  useEffect(() => {
    load();
  }, [load]);

  const filtered = useMemo(
    () =>
      orders.filter((o) => {
        if (status !== "all" && o.status !== status) return false;
        if (q && !`${o.orderNo} ${o.packageName}`.toLowerCase().includes(q.toLowerCase())) return false;
        return true;
      }),
    [orders, q, status],
  );

  const paged = filtered.slice((page - 1) * size, page * size);

  const pay = async (order: Order) => {
    try {
      await BillingApi.pay(order.orderNo);
      toast("支付成功，余额已到账", "ok");
      load();
    } catch (err) {
      toast(err instanceof Error ? err.message : "支付失败", "err");
    }
  };

  return (
    <AppShell>
      <PageHeader
        title="我的订单"
        desc="查看充值订单状态与到账情况。"
        actions={<button className="btn" onClick={load}><RefreshCw size={14} /> 刷新</button>}
      />

      <div className="row" style={{ gap: 10, marginBottom: 16, flexWrap: "wrap" }}>
        <div style={{ position: "relative", flex: 1, minWidth: 240 }}>
          <Search size={15} style={{ position: "absolute", left: 12, top: 13, color: "var(--muted2)" }} />
          <input className="input" style={{ paddingLeft: 34 }} placeholder="搜索订单号或套餐…" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <Segmented
          value={status}
          onChange={(v) => { setStatus(v); setPage(1); }}
          options={[
            { value: "all", label: "全部" },
            { value: "paid", label: "已支付" },
            { value: "pending", label: "待支付" },
          ]}
        />
      </div>

      <Card>
        {paged.length === 0 ? (
          <Empty text="暂无订单" hint="在「充值」页购买套餐后会生成订单" />
        ) : (
          <>
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>订单号</th>
                    <th>套餐</th>
                    <th>金额</th>
                    <th>到账</th>
                    <th>支付方式</th>
                    <th>状态</th>
                    <th>创建时间</th>
                    <th style={{ textAlign: "right" }}>操作</th>
                  </tr>
                </thead>
                <tbody>
                  {paged.map((o) => (
                    <tr key={o.id}>
                      <td className="mono" style={{ fontSize: 12 }}>{o.orderNo}</td>
                      <td>{o.packageName}</td>
                      <td className="num">¥{o.amountCny.toFixed(2)}</td>
                      <td className="num">{usdCost(o.creditUsd)}</td>
                      <td><span className="chip">{o.payMethod}</span></td>
                      <td>
                        <span className={`chip ${o.status === "paid" ? "chip-green" : o.status === "pending" ? "chip-orange" : "chip-red"}`}>
                          {STATUS_LABEL[o.status] ?? o.status}
                        </span>
                      </td>
                      <td style={{ fontSize: 12.5, color: "var(--muted2)" }}>{dateTime(o.createdAt)}</td>
                      <td style={{ textAlign: "right" }}>
                        {o.status === "pending" ? (
                          <button className="btn btn-sm btn-primary" onClick={() => pay(o)}>去支付</button>
                        ) : (
                          <span className="gray2" style={{ fontSize: 12 }}>—</span>
                        )}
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
    </AppShell>
  );
}
