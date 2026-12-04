"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { Check, CreditCard, Gift, Sparkles, Wallet } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { Card, Empty, Modal, PageHeader, useToast } from "@/components/ui";
import { BillingApi } from "@/services/api";
import type { Order, RechargePackage } from "@/types/api";
import { usd, usdCost } from "@/utils/format";

const RATE = 7.1;

export default function BillingPage() {
  const [packages, setPackages] = useState<RechargePackage[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [payFor, setPayFor] = useState<RechargePackage | null>(null);
  const [method, setMethod] = useState("alipay");
  const [busy, setBusy] = useState(false);
  const toast = useToast();

  const load = useCallback(async () => {
    try {
      const [p, o] = await Promise.all([BillingApi.packages(), BillingApi.orders()]);
      setPackages(p.items ?? []);
      setOrders(o.items ?? []);
    } catch (err) {
      toast(err instanceof Error ? err.message : "加载失败", "err");
    }
  }, [toast]);

  useEffect(() => {
    load();
  }, [load]);

  const buy = async () => {
    if (!payFor) return;
    setBusy(true);
    try {
      const order = await BillingApi.createOrder(payFor.id, method);
      const result = await BillingApi.pay(order.orderNo);
      toast(`充值成功，到账 ${usd(result.creditUsd, 2)}`, "ok");
      setPayFor(null);
      load();
    } catch (err) {
      toast(err instanceof Error ? err.message : "支付失败", "err");
    } finally {
      setBusy(false);
    }
  };

  return (
    <AppShell>
      <PageHeader
        title="充值"
        desc="选择套餐，支付后余额即时到账，可用于全部模型。"
        actions={
          <>
            <Link href="/redeem" className="btn"><Gift size={14} /> 兑换码</Link>
            <Link href="/orders" className="btn">我的订单</Link>
          </>
        }
      />

      {packages.length === 0 ? (
        <Card><Empty text="暂无可购买套餐" hint="请联系管理员配置充值套餐" /></Card>
      ) : (
        <div className="grid g2" style={{ marginBottom: 24 }}>
          {packages.map((p, i) => {
            const tag = p.tag || (i === 0 ? "首充专享" : p.id % 3 === 0 ? "热门" : "");
            const tagTone = i === 0 ? "var(--green-soft)" : "var(--orange-soft)";
            const tagColor = i === 0 ? "var(--green)" : "var(--orange)";
            return (
              <Card key={p.id} style={{ padding: 0, overflow: "hidden", position: "relative" }}>
                <div style={{ padding: 20 }}>
                  <div className="between" style={{ alignItems: "flex-start" }}>
                    {tag ? (
                      <span className="chip" style={{ background: tagTone, color: tagColor, border: "none", fontWeight: 600 }}>
                        {tag}
                      </span>
                    ) : <span />}
                    <span className="chip chip-teal"><Wallet size={12} /> 余额</span>
                  </div>

                  <h3 style={{ margin: "14px 0 6px", fontSize: 17, fontWeight: 700, letterSpacing: "-0.01em" }}>
                    {p.name}
                  </h3>
                  <p style={{ margin: 0, fontSize: 12.5, color: "var(--muted)" }}>
                    支付 ¥{p.priceCny.toFixed(2)} 获得 {usd(p.creditUsd, 2)} 额度
                  </p>

                  <div
                    className="row"
                    style={{ gap: 8, margin: "16px 0", padding: "12px 14px", borderRadius: 12, background: "linear-gradient(135deg, rgba(45,212,191,.12), rgba(13,148,136,.06))" }}
                  >
                    <Sparkles size={16} style={{ color: "var(--primary-text)" }} />
                    <span className="num" style={{ fontSize: 22, fontWeight: 750, color: "var(--primary-text)" }}>
                      + {usd(p.creditUsd, 2)}
                    </span>
                    <span style={{ fontSize: 12.5, color: "var(--muted)" }}>余额</span>
                  </div>

                  <div className="between" style={{ paddingTop: 14, borderTop: "1px solid var(--border-soft)" }}>
                    <div>
                      <div className="num" style={{ fontSize: 18, fontWeight: 700 }}>
                        ¥{p.priceCny.toFixed(2)}
                      </div>
                      <div style={{ fontSize: 11.5, color: "var(--muted2)" }}>
                        ≈ {usd(p.priceCny / RATE, 2)}
                      </div>
                    </div>
                    <button className="btn btn-primary" onClick={() => setPayFor(p)}>立即购买</button>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <Card>
        <div className="card-head">
          <h2 className="card-title">最近订单</h2>
          <Link href="/orders" className="btn btn-sm">全部订单</Link>
        </div>
        {orders.length === 0 ? (
          <Empty compact text="暂无订单" hint="购买套餐后会显示在这里" />
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>订单号</th>
                  <th>套餐</th>
                  <th>金额</th>
                  <th>到账</th>
                  <th>状态</th>
                </tr>
              </thead>
              <tbody>
                {orders.slice(0, 6).map((o) => (
                  <tr key={o.id}>
                    <td className="mono" style={{ fontSize: 12 }}>{o.orderNo}</td>
                    <td>{o.packageName}</td>
                    <td className="num">¥{o.amountCny.toFixed(2)}</td>
                    <td className="num">{usdCost(o.creditUsd)}</td>
                    <td>
                      <span className={`chip ${o.status === "paid" ? "chip-green" : o.status === "pending" ? "chip-orange" : "chip-red"}`}>
                        {o.status === "paid" ? "已支付" : o.status === "pending" ? "待支付" : "已关闭"}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Modal
        open={!!payFor}
        title="确认支付"
        onClose={() => setPayFor(null)}
        footer={
          <>
            <button className="btn" onClick={() => setPayFor(null)}>取消</button>
            <button className="btn btn-primary" onClick={buy} disabled={busy}>
              {busy ? "处理中…" : `支付 ¥${payFor?.priceCny.toFixed(2) ?? "0.00"}`}
            </button>
          </>
        }
      >
        {payFor ? (
          <>
            <div style={{ padding: 14, borderRadius: 12, background: "var(--card2)", marginBottom: 16 }}>
              <div className="between" style={{ marginBottom: 6 }}>
                <span style={{ fontSize: 13, color: "var(--muted)" }}>套餐</span>
                <span style={{ fontSize: 13.5, fontWeight: 600 }}>{payFor.name}</span>
              </div>
              <div className="between">
                <span style={{ fontSize: 13, color: "var(--muted)" }}>到账</span>
                <span className="num" style={{ fontSize: 14, fontWeight: 700, color: "var(--primary-text)" }}>{usd(payFor.creditUsd, 2)}</span>
              </div>
            </div>
            <label className="label">支付方式</label>
            <div className="stack" style={{ gap: 8 }}>
              {[
                { v: "alipay", label: "支付宝" },
                { v: "wechat", label: "微信支付" },
                { v: "usdt", label: "USDT（TRC20）" },
              ].map((o) => (
                <button
                  key={o.v}
                  className="between"
                  onClick={() => setMethod(o.v)}
                  style={{
                    padding: "12px 14px",
                    borderRadius: 10,
                    cursor: "pointer",
                    textAlign: "left",
                    border: `1px solid ${method === o.v ? "var(--primary-2)" : "var(--border)"}`,
                    background: method === o.v ? "var(--primary-soft)" : "var(--card)",
                  }}
                >
                  <span className="row" style={{ gap: 8, fontSize: 13.5 }}>
                    <CreditCard size={15} /> {o.label}
                  </span>
                  {method === o.v ? <Check size={15} style={{ color: "var(--primary-text)" }} /> : null}
                </button>
              ))}
            </div>
          </>
        ) : null}
      </Modal>
    </AppShell>
  );
}
