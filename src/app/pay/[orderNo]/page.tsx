"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { QRCodeSVG } from "qrcode.react";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  Check,
  Clock,
  Loader2,
  RefreshCw,
  ShieldCheck,
  Wallet,
  XCircle,
} from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { Card, Empty, useToast } from "@/components/ui";
import { PayApi } from "@/services/api";
import { useAuthStore } from "@/stores/use-auth-store";
import type { PayOrderInfo } from "@/types/api";
import { dateTime, usd } from "@/utils/format";
import { useI18n } from "@/lib/i18n";

function clock(seconds: number) {
  const s = Math.max(0, seconds);
  return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
}

export default function PayCashierPage() {
  const { t } = useI18n();
  const params = useParams<{ orderNo: string }>();
  const router = useRouter();
  const toast = useToast();
  const orderNo = params?.orderNo ?? "";
  const [order, setOrder] = useState<PayOrderInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [checking, setChecking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [left, setLeft] = useState(0);
  const notified = useRef<string | null>(null);

  const load = useCallback(async () => {
    if (!orderNo) return;
    try {
      const res = await PayApi.detail(orderNo);
      setOrder(res);
      setLeft(res.expiresIn ?? 0);
    } catch (err) {
      toast(err instanceof Error ? err.message : t("订单加载失败"), "err");
    } finally {
      setLoading(false);
    }
  }, [orderNo, toast, t]);

  useEffect(() => {
    void load();
  }, [load]);

  // 倒计时
  useEffect(() => {
    if (!order || order.status !== "pending") return;
    const timer = setInterval(() => setLeft((v) => Math.max(0, v - 1)), 1000);
    return () => clearInterval(timer);
  }, [order]);

  // 待支付时轮询通道侧状态，支付成功自动到账
  const status = order?.status;
  useEffect(() => {
    if (status !== "pending" && status !== "reviewing") return;
    const timer = setInterval(() => {
      void load();
    }, 5000);
    return () => clearInterval(timer);
  }, [status, load]);

  useEffect(() => {
    if (!order) return;
    if (order.status === "paid" && notified.current !== order.orderNo) {
      notified.current = order.orderNo;
      toast(`${t("支付成功，到账")} ${usd(order.creditUsd, 2)}`, "ok");
      void useAuthStore.getState().refresh();
    }
  }, [order, toast, t]);

  const check = async () => {
    if (!order) return;
    setChecking(true);
    try {
      const next = await PayApi.check(order.orderNo);
      setOrder(next);
      setLeft(next.expiresIn ?? 0);
      if (next.status === "paid") toast(t("已确认到账"), "ok");
      else toast(t("暂未查询到付款，稍后再试"), "info");
    } catch (err) {
      toast(err instanceof Error ? err.message : t("查询失败"), "err");
    } finally {
      setChecking(false);
    }
  };

  const cancel = async () => {
    if (!order) return;
    setBusy(true);
    try {
      await PayApi.cancel(order.orderNo);
      toast(t("订单已取消"), "ok");
      await load();
    } catch (err) {
      toast(err instanceof Error ? err.message : t("取消失败"), "err");
    } finally {
      setBusy(false);
    }
  };

  const copy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      toast(t("订单号已复制"), "ok");
    } catch {
      toast(t("复制失败，请手动选择"), "err");
    }
  };

  if (loading) {
    return (
      <AppShell>
        <Card>
          <div style={{ padding: "32px 0", textAlign: "center", color: "var(--muted)" }}>
            <Loader2 size={20} className="spin" />
          </div>
        </Card>
      </AppShell>
    );
  }

  if (!order) {
    return (
      <AppShell>
        <Card>
          <Empty text={t("订单不存在")} hint={t("请回到订单列表重新选择")} />
        </Card>
      </AppShell>
    );
  }

  const paid = order.status === "paid";
  const closed = order.status === "closed" || order.status === "canceled";
  const refunded = order.status === "refunded";
  const pending = order.status === "pending";
  const qrValue = order.qrContent || order.payUrl || "";

  return (
    <AppShell>
      <div className="between" style={{ marginBottom: 18 }}>
        <button className="btn" onClick={() => router.push("/orders")}>
          <ArrowLeft size={14} /> {t("返回订单")}
        </button>
        <div className="row" style={{ gap: 8 }}>
          <span className="chip">{t("收银台")}</span>
          <span className="chip">{order.packageName}</span>
        </div>
      </div>

      <div className="pay-cashier">
        <Card>
          {paid ? (
            <div style={{ textAlign: "center", padding: "28px 8px" }}>
              <div
                style={{
                  width: 64,
                  height: 64,
                  borderRadius: "50%",
                  margin: "0 auto 16px",
                  display: "grid",
                  placeItems: "center",
                  background: "var(--green-soft)",
                  color: "var(--green)",
                }}
              >
                <Check size={30} strokeWidth={2.6} />
              </div>
              <div style={{ fontSize: 19, fontWeight: 700, marginBottom: 6 }}>{t("充值已到账")}</div>
              <p style={{ margin: 0, fontSize: 13, color: "var(--muted)" }}>
                {t("本次增加")} {usd(order.creditUsd, 2)} {t("额度，可用于全部模型")}
              </p>
              <div className="row" style={{ justifyContent: "center", gap: 10, marginTop: 20 }}>
                <Link href="/models" className="btn btn-primary">{t("去调用模型")}</Link>
                <Link href="/orders" className="btn">{t("查看订单")}</Link>
              </div>
            </div>
          ) : closed || refunded ? (
            <div style={{ textAlign: "center", padding: "28px 8px" }}>
              <div
                style={{
                  width: 64,
                  height: 64,
                  borderRadius: "50%",
                  margin: "0 auto 16px",
                  display: "grid",
                  placeItems: "center",
                  background: "var(--red-soft)",
                  color: "var(--red)",
                }}
              >
                <XCircle size={28} strokeWidth={2.4} />
              </div>
              <div style={{ fontSize: 19, fontWeight: 700, marginBottom: 6 }}>
                {refunded ? t("订单已退款") : t("订单已关闭")}
              </div>
              <p style={{ margin: 0, fontSize: 13, color: "var(--muted)" }}>
                {refunded
                  ? t("本次充值额度已退回，如需继续使用请重新下单")
                  : t("该订单已取消或超时未支付，二维码已失效，不能再付款")}
              </p>
              <div className="row" style={{ justifyContent: "center", gap: 10, marginTop: 20 }}>
                <Link href="/billing" className="btn btn-primary">{t("重新充值")}</Link>
                <Link href="/orders" className="btn">{t("返回订单")}</Link>
              </div>
            </div>
          ) : (
            <div className="pay-cashier-body">
              <div style={{ textAlign: "center" }}>
                <div
                  style={{
                    padding: 14,
                    borderRadius: 14,
                    background: "#fff",
                    border: "1px solid var(--border)",
                    display: "grid",
                    placeItems: "center",
                    width: "fit-content",
                    margin: "0 auto 12px",
                  }}
                >
                  {qrValue ? (
                    <QRCodeSVG value={qrValue} size={196} level="M" marginSize={0} />
                  ) : (
                    <div style={{ width: 196, height: 196, display: "grid", placeItems: "center", fontSize: 12.5, color: "var(--muted2)" }}>
                      {t("正在获取支付信息…")}
                    </div>
                  )}
                </div>
                <div style={{ fontSize: 13, color: "var(--muted)" }}>
                  {t("打开微信或支付宝，扫一扫完成支付")}
                </div>
                <div
                  className="row"
                  style={{
                    justifyContent: "center",
                    gap: 6,
                    marginTop: 10,
                    fontSize: 12.5,
                    color: left > 0 ? "var(--muted)" : "var(--red)",
                  }}
                >
                  <Clock size={13} />
                  {left > 0 ? `${t("支付剩余时间")} ${clock(left)}` : t("二维码已过期，请重新下单")}
                </div>
              </div>

              <div>
                <div style={{ fontSize: 12.5, color: "var(--muted2)" }}>{t("应付金额")}</div>
                <div className="num" style={{ fontSize: 34, fontWeight: 760, letterSpacing: "-0.02em", lineHeight: 1.15 }}>
                  ¥{order.amountCny.toFixed(2)}
                </div>
                <div
                  className="row"
                  style={{
                    gap: 8,
                    marginTop: 10,
                    padding: "10px 12px",
                    borderRadius: 12,
                    background: "var(--card2)",
                  }}
                >
                  <Wallet size={15} style={{ color: "var(--primary-text)" }} />
                  <span style={{ fontSize: 12.5, color: "var(--muted)" }}>{t("到账额度")}</span>
                  <span className="num" style={{ marginLeft: "auto", fontSize: 15, fontWeight: 700, color: "var(--primary-text)" }}>
                    {usd(order.creditUsd, 2)}
                  </span>
                </div>

                <div style={{ marginTop: 14, fontSize: 12.5, lineHeight: 1.9, color: "var(--muted)" }}>
                  <div className="between">
                    <span>{t("订单号")}</span>
                    <button className="btn btn-sm" onClick={() => copy(order.orderNo)}>
                      {order.orderNo}
                    </button>
                  </div>
                  <div className="between">
                    <span>{t("支付方式")}</span>
                    <span>
                      {order.payMethod === "alipay"
                        ? t("支付宝")
                        : order.payMethod === "wechat"
                          ? t("微信支付")
                          : t("微信 / 支付宝")}
                    </span>
                  </div>
                  <div className="between">
                    <span>{t("创建时间")}</span>
                    <span>{dateTime(order.createdAt)}</span>
                  </div>
                </div>

                <div className="row" style={{ gap: 8, marginTop: 16 }}>
                  <button
                    className="btn btn-primary"
                    style={{ flex: 1 }}
                    onClick={check}
                    disabled={checking || !pending}
                  >
                    {checking ? <Loader2 size={14} className="spin" /> : <RefreshCw size={14} />}
                    {t("我已支付")}
                  </button>
                  {pending ? (
                    <button className="btn btn-danger" onClick={cancel} disabled={busy}>
                      <XCircle size={14} /> {t("取消订单")}
                    </button>
                  ) : null}
                </div>

                <div
                  className="row"
                  style={{ gap: 6, marginTop: 12, fontSize: 11.5, color: "var(--muted2)", lineHeight: 1.6 }}
                >
                  <ShieldCheck size={13} />
                  {t("支付结果由支付通道回调确认，本页会自动刷新，无需手动反复查询")}
                </div>
              </div>
            </div>
          )}
        </Card>
      </div>
    </AppShell>
  );
}
