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
  const [queryMethod, setQueryMethod] = useState("");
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
    if (typeof window === "undefined") return;
    const m = new URLSearchParams(window.location.search).get("m") ?? "";
    if (m) setQueryMethod(m);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (!order || order.status !== "pending") return;
    const timer = setInterval(() => setLeft((v) => Math.max(0, v - 1)), 1000);
    return () => clearInterval(timer);
  }, [order]);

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

  const pendingChip = order?.status === "pending";
  const top = (
    <div className="cashier-top">
      <button className="btn btn-sm" onClick={() => router.push("/orders")}>
        <ArrowLeft size={14} /> {t("返回订单")}
      </button>
      <span className={`chip ${pendingChip ? "chip-orange" : ""}`}>{pendingChip ? t("待支付") : t("订单")}</span>
    </div>
  );

  if (loading) {
    return (
      <AppShell>
        <div className="cashier">
          {top}
          <Card>
            <div className="cashier-loading">
              <Loader2 size={20} className="spin" />
            </div>
          </Card>
        </div>
      </AppShell>
    );
  }

  if (!order) {
    return (
      <AppShell>
        <div className="cashier">
          {top}
          <Card>
            <Empty text={t("订单不存在")} hint={t("请回到订单列表重新选择")} />
          </Card>
        </div>
      </AppShell>
    );
  }

  const paid = order.status === "paid";
  const closed = order.status === "closed" || order.status === "canceled";
  const refunded = order.status === "refunded";
  const pending = order.status === "pending";
  const qrValue = order.qrContent || order.payUrl || "";
  const externalUrl = /^https?:\/\//i.test(qrValue) ? qrValue : order.payUrl || "";

  const method = order.payMethod === "aggpay" || !order.payMethod ? queryMethod || order.payMethod : order.payMethod;
  const payLabel =
    method === "alipay"
      ? t("支付宝")
      : method === "wechat"
        ? t("微信支付")
        : method === "unionpay"
          ? t("云闪付")
          : t("微信 / 支付宝");
  const scanHint =
    method === "wechat"
      ? t("请用微信扫一扫完成支付")
      : method === "alipay"
        ? t("请用支付宝扫一扫完成支付")
        : t("扫一扫完成支付");

  return (
    <AppShell>
      <div className="cashier">
        {top}

        <Card className="cashier-card">
          <div className="cashier-head">
            <div className="cashier-head-label">{order.packageName}</div>
            <div className="cashier-amount">¥{order.amountCny.toFixed(2)}</div>
            <div className="cashier-head-sub">
              {paid ? t("已到账") : t("到账额度")} {usd(order.creditUsd, 2)}
            </div>
          </div>

          {paid ? (
            <div className="cashier-body cashier-state">
              <div className="cashier-badge is-ok">
                <Check size={26} strokeWidth={2.6} />
              </div>
              <div className="cashier-state-title">{t("充值已到账")}</div>
              <p className="cashier-state-desc">
                {t("额度已加入余额，可用于全部模型调用")}
              </p>
              <div className="cashier-state-actions">
                <Link href="/models" className="btn btn-primary">{t("去调用模型")}</Link>
                <Link href="/orders" className="btn">{t("查看订单")}</Link>
              </div>
            </div>
          ) : closed || refunded ? (
            <div className="cashier-body cashier-state">
              <div className="cashier-badge is-off">
                <XCircle size={26} strokeWidth={2.4} />
              </div>
              <div className="cashier-state-title">
                {refunded ? t("订单已退款") : t("订单已关闭")}
              </div>
              <p className="cashier-state-desc">
                {refunded
                  ? t("本次充值额度已退回，如需继续使用请重新下单")
                  : t("该订单已取消或超时未支付，二维码已失效，不能再付款")}
              </p>
              <div className="cashier-state-actions">
                <Link href="/billing" className="btn btn-primary">{t("重新充值")}</Link>
                <Link href="/orders" className="btn">{t("返回订单")}</Link>
              </div>
            </div>
          ) : (
            <>
              <div className="cashier-body">
                <div className="cashier-qr">
                  {qrValue ? (
                    <QRCodeSVG value={qrValue} size={188} level="M" marginSize={0} />
                  ) : (
                    <div className="cashier-qr-empty">{t("正在获取支付信息…")}</div>
                  )}
                </div>

                <div className="cashier-scan-hint">
                  {payLabel} · {scanHint}
                </div>

                <div className={`cashier-timer ${left > 0 ? "" : ""}`}>
                  <Clock size={13} />
                  {left > 0
                    ? `${t("支付剩余")} ${clock(left)}`
                    : t("扫码后请尽快完成支付，超时订单自动关闭")}
                </div>
              </div>

              <div className="cashier-actions">
                {pending && externalUrl ? (
                  <a
                    href={externalUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="btn"
                  style={{ justifyContent: "center" }}
                  >
                    {t("打开支付页")}
                  </a>
                ) : null}
                <button className="btn btn-primary" onClick={check} disabled={checking || !pending}>
                  {checking ? <Loader2 size={15} className="spin" /> : <RefreshCw size={15} />}
                  {t("我已支付，检测到账")}
                </button>
                {pending ? (
                  <button className="btn btn-ghost" onClick={cancel} disabled={busy}>
                    {t("取消订单")}
                  </button>
                ) : null}
              </div>

              <div className="cashier-meta">
                <div className="cashier-meta-row">
                  <span>{t("订单号")}</span>
                  <button className="cashier-meta-copy" onClick={() => copy(order.orderNo)}>
                    {order.orderNo}
                  </button>
                </div>
                <div className="cashier-meta-row">
                  <span>{t("支付方式")}</span>
                  <span>{payLabel}</span>
                </div>
                <div className="cashier-meta-row">
                  <span>{t("创建时间")}</span>
                  <span>{dateTime(order.createdAt)}</span>
                </div>
                <div className="cashier-meta-row">
                  <span>{t("到账额度")}</span>
                  <span className="row" style={{ gap: 5 }}>
                    <Wallet size={12} />
                    {usd(order.creditUsd, 2)}
                  </span>
                </div>
              </div>

              <div className="cashier-foot">
                <ShieldCheck size={13} />
                {t("支付结果由支付通道回调确认，本页会自动刷新")}
              </div>
            </>
          )}
        </Card>
      </div>
    </AppShell>
  );
}
