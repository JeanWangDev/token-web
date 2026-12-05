"use client";

import { QRCodeSVG } from "qrcode.react";
import { useCallback, useEffect, useRef, useState } from "react";
import { Check, Copy, ExternalLink, Loader2, RefreshCw, Wallet } from "lucide-react";
import { Modal, useToast } from "@/components/ui";
import { PayApi } from "@/services/api";
import type { PayOrderInfo } from "@/types/api";
import { usd } from "@/utils/format";

const STATUS_TEXT: Record<string, string> = {
  pending: "等待支付",
  reviewing: "等待核销",
  paid: "支付成功",
  closed: "订单已关闭",
  refunded: "已退款",
};

function clock(seconds: number) {
  const s = Math.max(0, seconds);
  return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
}

/**
 * 收银台：二维码 + 倒计时 + 自动查单 + USDT 凭证提交。
 * 支付结果不依赖前端判断，所有「成功」都来自后端 settle 之后的订单状态。
 */
export function PayModal({
  open,
  order,
  onClose,
  onPaid,
}: {
  open: boolean;
  order: PayOrderInfo | null;
  onClose: () => void;
  onPaid?: (order: PayOrderInfo) => void;
}) {
  const [current, setCurrent] = useState<PayOrderInfo | null>(order);
  const [left, setLeft] = useState(0);
  const [txHash, setTxHash] = useState("");
  const [busy, setBusy] = useState(false);
  const [checking, setChecking] = useState(false);
  const notified = useRef<string | null>(null);
  const toast = useToast();

  useEffect(() => {
    setCurrent(order);
    setTxHash("");
    notified.current = null;
    setLeft(order?.expiresIn ?? 0);
  }, [order]);

  const finish = useCallback(
    (next: PayOrderInfo) => {
      setCurrent(next);
      if (next.status === "paid" && notified.current !== next.orderNo) {
        notified.current = next.orderNo;
        toast(`支付成功，到账 ${usd(next.creditUsd, 2)}`, "ok");
        onPaid?.(next);
      }
    },
    [onPaid, toast],
  );

  const check = useCallback(
    async (silent = true) => {
      if (!current || current.status !== "pending") return;
      if (!silent) setChecking(true);
      try {
        const next = await PayApi.check(current.orderNo);
        finish(next);
      } catch (err) {
        if (!silent) toast(err instanceof Error ? err.message : "查单失败", "err");
      } finally {
        if (!silent) setChecking(false);
      }
    },
    [current, finish, toast],
  );

  // 倒计时
  useEffect(() => {
    if (!open || !current || current.status !== "pending") return;
    const timer = setInterval(() => setLeft((v) => Math.max(0, v - 1)), 1000);
    return () => clearInterval(timer);
  }, [open, current]);

  // 自动查单：前 1 分钟 3 秒一次，之后放慢到 8 秒 / 15 秒，避免对通道刷出上千次请求
  useEffect(() => {
    if (!open || !current || current.status !== "pending") return;
    let cancelled = false;
    let tries = 0;
    let timer: ReturnType<typeof setTimeout>;
    const loop = async () => {
      await check(true);
      if (cancelled) return;
      tries += 1;
      const delay = tries <= 20 ? 3000 : tries <= 40 ? 8000 : 15000;
      timer = setTimeout(loop, delay);
    };
    timer = setTimeout(loop, 3000);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [open, current?.orderNo, current?.status, check]);

  const paid = current?.status === "paid";
  const reviewing = current?.status === "reviewing";
  const expired = current?.status === "pending" && left === 0;

  const copy = async (text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      toast(`${label}已复制`, "ok");
    } catch {
      toast("复制失败，请手动选择", "err");
    }
  };

  const submitTx = async () => {
    if (!current) return;
    if (txHash.trim().length < 16) {
      toast("请填写完整的交易哈希", "err");
      return;
    }
    setBusy(true);
    try {
      await PayApi.claim(current.orderNo, txHash.trim());
      const next = await PayApi.detail(current.orderNo);
      setCurrent(next);
      toast("凭证已提交，核销后自动到账", "ok");
    } catch (err) {
      toast(err instanceof Error ? err.message : "提交失败", "err");
    } finally {
      setBusy(false);
    }
  };

  const mockPay = async () => {
    if (!current) return;
    setBusy(true);
    try {
      const next = await PayApi.mockSuccess(current.orderNo);
      finish(next);
    } catch (err) {
      toast(err instanceof Error ? err.message : "模拟支付失败", "err");
    } finally {
      setBusy(false);
    }
  };

  if (!current) return null;
  const qrValue = current.qrContent || current.payUrl || "";

  return (
    <Modal open={open} title={paid ? "支付成功" : "扫码支付"} onClose={onClose} width={460}>
      {paid ? (
        <div style={{ textAlign: "center", padding: "12px 0 4px" }}>
          <div
            style={{
              width: 64, height: 64, borderRadius: "50%", margin: "0 auto 16px",
              display: "grid", placeItems: "center",
              background: "var(--green-soft)", color: "var(--green)",
            }}
          >
            <Check size={30} strokeWidth={2.6} />
          </div>
          <div style={{ fontSize: 18, fontWeight: 700, marginBottom: 6 }}>充值已到账</div>
          <p style={{ margin: 0, fontSize: 13, color: "var(--muted)" }}>
            订单 {current.orderNo} · 增加 {usd(current.creditUsd, 2)} 额度
          </p>
          <div
            className="row"
            style={{ justifyContent: "center", gap: 8, marginTop: 18, padding: "12px 14px",
              borderRadius: 12, background: "var(--card2)" }}
          >
            <Wallet size={15} style={{ color: "var(--primary-text)" }} />
            <span style={{ fontSize: 13, color: "var(--muted)" }}>当前余额</span>
            <span className="num" style={{ fontSize: 15, fontWeight: 700 }}>
              {current.balance != null ? usd(current.balance, 2) : usd(current.creditUsd, 2)}
            </span>
          </div>
        </div>
      ) : (
        <>
          <div className="between" style={{ marginBottom: 14 }}>
            <div>
              <div style={{ fontSize: 12.5, color: "var(--muted)" }}>{current.packageName}</div>
              <div className="num" style={{ fontSize: 26, fontWeight: 750, letterSpacing: "-0.02em" }}>
                ¥{current.amountCny.toFixed(2)}
              </div>
            </div>
            <div style={{ textAlign: "right" }}>
              <div style={{ fontSize: 12, color: "var(--muted2)" }}>到账</div>
              <div className="num" style={{ fontSize: 15, fontWeight: 700, color: "var(--primary-text)" }}>
                {usd(current.creditUsd, 2)}
              </div>
            </div>
          </div>

          {reviewing ? (
            <div style={{ padding: "20px 16px", borderRadius: 12, background: "var(--orange-soft)", textAlign: "center" }}>
              <Loader2 size={22} className="spin" style={{ color: "var(--orange)" }} />
              <div style={{ marginTop: 10, fontSize: 14, fontWeight: 600 }}>凭证已提交，等待核销</div>
              <div style={{ marginTop: 4, fontSize: 12.5, color: "var(--muted)" }}>
                链上确认后余额自动到账，通常 10 分钟内完成
              </div>
            </div>
          ) : (
            <>
              <div
                style={{
                  padding: 16, borderRadius: 14, background: "#fff",
                  border: "1px solid var(--border)", display: "grid", placeItems: "center",
                  margin: "0 auto 12px", width: "fit-content",
                }}
              >
                {qrValue ? (
                  <QRCodeSVG value={qrValue} size={172} level="M" marginSize={0} />
                ) : (
                  <div style={{ width: 172, height: 172, display: "grid", placeItems: "center", fontSize: 12.5, color: "var(--muted2)" }}>
                    未获取到支付信息
                  </div>
                )}
              </div>

              <div style={{ textAlign: "center", fontSize: 12.5, color: "var(--muted)", marginBottom: 12 }}>
                {current.channel === "mock"
                  ? "联调环境：点击下方按钮模拟支付成功"
                  : current.channel === "usdt"
                    ? `请向下方 ${current.channel === "usdt" ? "USDT" : ""} 地址转入 ${current.amountUsdt.toFixed(2)} USDT（等值 ¥${current.amountCny.toFixed(2)}）`
                    : "使用微信或支付宝扫码，支付后自动到账"}
              </div>

              {current.channel === "usdt" ? (
                <div style={{ padding: 12, borderRadius: 12, background: "var(--card2)", marginBottom: 12 }}>
                  <div className="between" style={{ marginBottom: 8 }}>
                    <span style={{ fontSize: 12, color: "var(--muted2)" }}>收款地址</span>
                    <button className="btn btn-sm" onClick={() => copy(current.qrContent ?? "", "地址")}>
                      <Copy size={12} /> 复制
                    </button>
                  </div>
                  <div className="mono" style={{ fontSize: 12, wordBreak: "break-all", lineHeight: 1.6 }}>
                    {current.qrContent}
                  </div>
                  <div className="between" style={{ marginTop: 10 }}>
                    <span style={{ fontSize: 12, color: "var(--muted2)" }}>应付金额</span>
                    <button className="btn btn-sm" onClick={() => copy(current.amountUsdt.toFixed(2), "金额")}>
                      <Copy size={12} /> {current.amountUsdt.toFixed(2)} USDT
                    </button>
                  </div>
                </div>
              ) : null}

              {current.channel === "usdt" ? (
                <div style={{ marginBottom: 12 }}>
                  <label className="label">提交交易哈希</label>
                  <input
                    className="input"
                    placeholder="粘贴 TxID，核销后自动到账"
                    value={txHash}
                    onChange={(e) => setTxHash(e.target.value)}
                  />
                  <button className="btn btn-primary" style={{ width: "100%", marginTop: 8 }} onClick={submitTx} disabled={busy}>
                    {busy ? "提交中…" : "我已转账，提交凭证"}
                  </button>
                </div>
              ) : null}

              <div className="between" style={{ fontSize: 12, color: "var(--muted2)", marginBottom: 4 }}>
                <span>订单号 {current.orderNo}</span>
                <span style={{ color: expired ? "var(--red)" : undefined }}>
                  {expired ? "已过期" : `剩余 ${clock(left)}`}
                </span>
              </div>
            </>
          )}

          <div className="row" style={{ gap: 8, marginTop: 14 }}>
            <button className="btn" style={{ flex: 1 }} onClick={() => check(false)} disabled={checking || current.status !== "pending"}>
              {checking ? <Loader2 size={14} className="spin" /> : <RefreshCw size={14} />} 我已支付，检测
            </button>
            {current.channel === "mock" ? (
              <button className="btn btn-primary" style={{ flex: 1 }} onClick={mockPay} disabled={busy}>
                模拟支付成功
              </button>
            ) : current.payUrl ? (
              <a className="btn btn-primary" style={{ flex: 1, justifyContent: "center" }} href={current.payUrl} target="_blank" rel="noreferrer">
                <ExternalLink size={14} /> 打开支付页
              </a>
            ) : null}
          </div>
        </>
      )}
    </Modal>
  );
}

export { STATUS_TEXT as PAY_STATUS_TEXT };
