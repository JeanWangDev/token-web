"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { RefreshCw, RotateCcw, Search, XCircle } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { PayModal } from "@/components/pay-modal";
import { Card, Empty, Modal, PageHeader, Pager, Segmented, useToast } from "@/components/ui";
import { PayApi } from "@/services/api";
import { useAuthStore } from "@/stores/use-auth-store";
import type { PayOrderInfo } from "@/types/api";
import { dateTime, usd, usdCost } from "@/utils/format";
import { useI18n } from "@/lib/i18n";

const STATUS_LABEL: Record<string, string> = {
  paid: "已支付",
  pending: "待支付",
  closed: "已关闭",
  refunded: "已退款",
  refund_reviewing: "退款中",
};

const STATUS_TONE: Record<string, string> = {
  paid: "chip-green",
  pending: "chip-orange",
  reviewing: "chip-orange",
  closed: "chip-red",
  refunded: "chip-red",
  refund_reviewing: "chip-orange",
};

type Filter = "all" | "paid" | "pending" | "refunded";

export default function OrdersPage() {
  const { t } = useI18n();
  const [orders, setOrders] = useState<PayOrderInfo[]>([]);
  const [q, setQ] = useState("");
  const [status, setStatus] = useState<Filter>("all");
  const [page, setPage] = useState(1);
  const [size, setSize] = useState(20);
  const [current, setCurrent] = useState<PayOrderInfo | null>(null);
  const [refundFor, setRefundFor] = useState<PayOrderInfo | null>(null);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const toast = useToast();

  const load = useCallback(async () => {
    try {
      const res = await PayApi.orders(200);
      setOrders(res.items ?? []);
    } catch (err) {
      toast(err instanceof Error ? err.message : t("加载失败"), "err");
    }
  }, [toast]);

  useEffect(() => {
    load();
  }, [load]);

  const filtered = useMemo(
    () =>
      orders.filter((o) => {
        if (status === "paid" && o.status !== "paid") return false;
        if (status === "pending" && o.status !== "pending" && o.status !== "reviewing") return false;
        if (status === "refunded" && o.status !== "refunded" && o.status !== "refund_reviewing") return false;
        if (q && !`${o.orderNo} ${o.packageName}`.toLowerCase().includes(q.toLowerCase())) return false;
        return true;
      }),
    [orders, q, status],
  );

  const paged = filtered.slice((page - 1) * size, page * size);

  const cancelOrder = async (o: PayOrderInfo) => {
    if (busy) return;
    setBusy(true);
    try {
      await PayApi.cancel(o.orderNo);
      toast(t("订单已取消"), "ok");
      if (current?.orderNo === o.orderNo) setCurrent(null);
      void load();
    } catch (err) {
      toast(err instanceof Error ? err.message : t("取消失败"), "err");
    } finally {
      setBusy(false);
    }
  };

  const submitRefund = async () => {
    if (!refundFor) return;
    setBusy(true);
    try {
      const res = await PayApi.refund(refundFor.orderNo, reason || t("用户申请退款"));
      toast(res.message || t("退款已提交"), res.refundStatus === "refunded" ? "ok" : "info");
      setRefundFor(null);
      setReason("");
      void load();
      void useAuthStore.getState().refresh();
    } catch (err) {
      toast(err instanceof Error ? err.message : t("退款失败"), "err");
    } finally {
      setBusy(false);
    }
  };

  return (
    <AppShell>
      <PageHeader
        title={t("我的订单")}
        desc={t("查看充值订单状态、支付方式与到账情况。")}
        actions={<button className="btn" onClick={load}><RefreshCw size={14} />{t("刷新")}</button>}
      />

      <div className="row" style={{ gap: 10, marginBottom: 16, flexWrap: "wrap" }}>
        <div style={{ position: "relative", flex: 1, minWidth: 240 }}>
          <Search size={15} style={{ position: "absolute", left: 12, top: 13, color: "var(--muted2)" }} />
          <input className="input" style={{ paddingLeft: 34 }} placeholder={t("搜索订单号或套餐…")} value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <Segmented
          value={status}
          onChange={(v) => { setStatus(v); setPage(1); }}
          options={[
            { value: "all", label: t("全部") },
            { value: "paid", label: t("已支付") },
            { value: "pending", label: t("待处理") },
            { value: "refunded", label: t("已退款") },
          ]}
        />
      </div>

      <Card>
        {paged.length === 0 ? (
          <Empty text={t("暂无订单")} hint={t("在「充值」页购买套餐后会生成订单")} />
        ) : (
          <>
            <div className="table-wrap">
              <table className="table wide">
                <thead>
                  <tr>
                    <th>{t("订单号")}</th>
                    <th>{t("套餐")}</th>
                    <th>{t("金额")}</th>
                    <th>{t("到账")}</th>
                    <th>{t("支付方式")}</th>
                    <th>{t("状态")}</th>
                    <th>{t("创建时间")}</th>
                    <th style={{ textAlign: "right" }}>{t("操作")}</th>
                  </tr>
                </thead>
                <tbody>
                  {paged.map((o) => (
                    <tr key={o.orderNo}>
                      <td className="mono" style={{ fontSize: 12 }}>{o.orderNo}</td>
                      <td>{o.packageName}</td>
                      <td className="num">¥{o.amountCny.toFixed(2)}</td>
                      <td className="num">{usdCost(o.creditUsd)}</td>
                      <td><span className="chip">{o.payMethod === "alipay" ? t("支付宝") : t("微信")}</span></td>
                      <td>
                        <span className={`chip ${STATUS_TONE[o.status] ?? ""}`}>
                          {t(STATUS_LABEL[o.status] ?? o.status)}
                        </span>
                      </td>
                      <td style={{ fontSize: 12.5, color: "var(--muted2)" }}>{dateTime(o.createdAt)}</td>
                      <td style={{ textAlign: "right" }}>
                        <div className="row" style={{ gap: 6, justifyContent: "flex-end" }}>
                          {o.status === "pending" ? (
                            <>
                              <button className="btn btn-sm btn-primary" onClick={() => setCurrent(o)}>{t("继续支付")}</button>
                              <button className="btn btn-sm btn-danger" onClick={() => cancelOrder(o)} disabled={busy}>
                                <XCircle size={12} /> {t("取消")}
                              </button>
                            </>
                          ) : null}
                          <button className="btn btn-sm" onClick={() => setCurrent(o)}>{t("详情")}</button>
                          {o.status === "paid" && !o.refundStatus ? (
                            <button className="btn btn-sm" onClick={() => { setRefundFor(o); setReason(""); }}>
                              <RotateCcw size={12} /> {t("退款")}
                            </button>
                          ) : null}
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

      <PayModal
        open={!!current}
        order={current}
        onClose={() => setCurrent(null)}
        onPaid={() => {
          void load();
          void useAuthStore.getState().refresh();
        }}
      />

      <Modal
        open={!!refundFor}
        title={t("申请退款")}
        onClose={() => setRefundFor(null)}
        footer={
          <>
            <button className="btn" onClick={() => setRefundFor(null)}>{t("取消")}</button>
            <button className="btn btn-primary" onClick={submitRefund} disabled={busy}>
              {busy ? t("提交中…") : t("确认退款")}
            </button>
          </>
        }
      >
        {refundFor ? (
          <>
            <div style={{ padding: 14, borderRadius: 12, background: "var(--card2)", marginBottom: 14 }}>
              <div className="between" style={{ marginBottom: 6 }}>
                <span style={{ fontSize: 13, color: "var(--muted)" }}>{t("订单")}</span>
                <span className="mono" style={{ fontSize: 12.5 }}>{refundFor.orderNo}</span>
              </div>
              <div className="between">
                <span style={{ fontSize: 13, color: "var(--muted)" }}>{t("退款金额")}</span>
                <span className="num" style={{ fontSize: 15, fontWeight: 700 }}>
                  ¥{refundFor.amountCny.toFixed(2)} / {usd(refundFor.creditUsd, 2)}
                </span>
              </div>
            </div>
            <label className="label">{t("退款原因")}</label>
            <input className="input" value={reason} onChange={(e) => setReason(e.target.value)} placeholder={t("选填，便于客服核对")} />
            <p style={{ fontSize: 12, color: "var(--muted2)", marginTop: 10, lineHeight: 1.7 }}>
              {t("退款会同步撤回本次充值到账的额度；已消费部分不支持退款。通道退款成功后余额立即扣回。")}
            </p>
          </>
        ) : null}
      </Modal>
    </AppShell>
  );
}
