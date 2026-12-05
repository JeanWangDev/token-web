"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Check, CreditCard, Gift, Sparkles, Wallet } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { Card, Empty, PageHeader, useToast } from "@/components/ui";
import { BillingApi, PayApi } from "@/services/api";
import type { PayMeta, PayOrderInfo, RechargePackage } from "@/types/api";
import { dateTime, usd, usdCost } from "@/utils/format";
import { useI18n } from "@/lib/i18n";

const QUICK_AMOUNTS = [50, 100, 300, 500];

const CHANNEL_ICON: Record<string, string> = {
  aggpay: "微/支",
};

export default function BillingPage() {
  const { t, lang } = useI18n();
  const router = useRouter();
  const [packages, setPackages] = useState<RechargePackage[]>([]);
  const [orders, setOrders] = useState<PayOrderInfo[]>([]);
  const [meta, setMeta] = useState<PayMeta | null>(null);
  const [mode, setMode] = useState<"package" | "custom">("package");
  const [picked, setPicked] = useState<RechargePackage | null>(null);
  const [custom, setCustom] = useState("100");
  const [channel, setChannel] = useState("aggpay");
  const [payMethod, setPayMethod] = useState("wechat");
  const [busy, setBusy] = useState(false);
  const toast = useToast();

  const rate = meta?.rate ?? 7.1;

  const load = useCallback(async () => {
    try {
      const [p, o, m] = await Promise.all([
        BillingApi.packages(),
        PayApi.orders(20),
        PayApi.meta(),
      ]);
      setPackages(p.items ?? []);
      setOrders(o.items ?? []);
      setMeta(m);
      const first = m.methods?.find((x) => x.enabled);
      if (first) setChannel((prev) => (m.methods.some((x) => x.channel === prev && x.enabled) ? prev : first.channel));
    } catch (err) {
      toast(err instanceof Error ? err.message : t("加载失败"), "err");
    }
  }, [toast]);

  useEffect(() => {
    load();
  }, [load]);

  const customValue = useMemo(() => {
    const n = Number(custom);
    return Number.isFinite(n) && n > 0 ? n : 0;
  }, [custom]);

  const creditPreview = useMemo(() => {
    if (mode === "package") return picked?.creditUsd ?? 0;
    return customValue / rate;
  }, [mode, picked, customValue, rate]);

  const amountPreview = mode === "package" ? (picked?.priceCny ?? 0) : customValue;

  const submit = async () => {
    if (amountPreview <= 0) {
      toast("请选择套餐或填写充值金额", "err");
      return;
    }
    const min = meta?.minAmountCny ?? 1;
    const max = meta?.maxAmountCny ?? 50000;
    if (amountPreview < min) {
      toast(`单笔最低充值 ¥${min}`, "err");
      return;
    }
    if (amountPreview > max) {
      toast(`单笔最高充值 ¥${max}，超出可联系客服走对公转账`, "err");
      return;
    }
    if (!meta?.methods?.find((m) => m.channel === channel)?.enabled) {
      toast(t("支付通道暂不可用，请联系客服"), "err");
      return;
    }
    setBusy(true);
    try {
      const created = await PayApi.create({
        packageId: mode === "package" ? picked?.id : undefined,
        amountCny: mode === "custom" ? customValue : undefined,
        payMethod: channel === "aggpay" ? payMethod : channel,
      });
      setOrders((prev) => [created, ...prev].slice(0, 20));
      router.push(`/pay/${created.orderNo}`);
    } catch (err) {
      toast(err instanceof Error ? err.message : t("下单失败"), "err");
    } finally {
      setBusy(false);
    }
  };

  return (
    <AppShell>
      <PageHeader
        title={t("充值")}
        desc={t("选择套餐或自定义金额，支付后余额即时到账，可用于全部模型。")}
        actions={
          <>
            <Link href="/redeem" className="btn"><Gift size={14} />{t("兑换码")}</Link>
            <Link href="/orders" className="btn">{t("我的订单")}</Link>
          </>
        }
      />

      <div className="row" style={{ gap: 8, marginBottom: 16 }}>
        {[
          { v: "package", label: t("套餐充值") },
          { v: "custom", label: t("自定义金额") },
        ].map((t) => (
          <button
            key={t.v}
            className={`btn ${mode === t.v ? "btn-primary" : ""}`}
            onClick={() => setMode(t.v as "package" | "custom")}
          >
            {t.label}
          </button>
        ))}
        <span style={{ marginLeft: "auto", fontSize: 12.5, color: "var(--muted2)" }}>
          {t("汇率 1 USD = ¥{r}", { r: rate.toFixed(2) })}
        </span>
      </div>

      {mode === "package" ? (
        packages.length === 0 ? (
          <Card><Empty text={t("暂无可购买套餐")} hint={t("可切换到「自定义金额」直接充值")} /></Card>
        ) : (
          <div className="grid g2" style={{ marginBottom: 24 }}>
            {packages.map((p, i) => {
              const tag = p.tag ? t(p.tag) : i === 0 ? t("首充专享") : p.id % 3 === 0 ? t("热门") : "";
              const tagTone = i === 0 ? "var(--green-soft)" : "var(--orange-soft)";
              const tagColor = i === 0 ? "var(--green)" : "var(--orange)";
              const active = picked?.id === p.id;
              return (
                <Card
                  key={p.id}
                  style={{
                    padding: 0, overflow: "hidden", position: "relative", cursor: "pointer",
                    borderColor: active ? "var(--primary-2)" : undefined,
                    boxShadow: active ? "0 0 0 2px rgba(20,184,166,.18)" : undefined,
                  }}
                >
                  <div style={{ padding: 20 }} onClick={() => setPicked(p)}>
                    <div className="between" style={{ alignItems: "flex-start" }}>
                      {tag ? (
                        <span className="chip" style={{ background: tagTone, color: tagColor, border: "none", fontWeight: 600 }}>
                          {tag}
                        </span>
                      ) : <span />}
                      <span className="chip chip-teal"><Wallet size={12} />{t("余额")}</span>
                    </div>

                    <h3 style={{ margin: "14px 0 6px", fontSize: 17, fontWeight: 700, letterSpacing: "-0.01em" }}>
                      {lang === "zh" ? p.name : `$${p.creditUsd} credit`}
                    </h3>
                    <p style={{ margin: 0, fontSize: 12.5, color: "var(--muted)" }}>
                      {t("支付 ¥{a} 获得 {b} 额度", { a: p.priceCny.toFixed(2), b: usd(p.creditUsd, 2) })}
                    </p>

                    <div
                      className="row"
                      style={{ gap: 8, margin: "16px 0", padding: "12px 14px", borderRadius: 12, background: "linear-gradient(135deg, rgba(45,212,191,.12), rgba(13,148,136,.06))" }}
                    >
                      <Sparkles size={16} style={{ color: "var(--primary-text)" }} />
                      <span className="num" style={{ fontSize: 22, fontWeight: 750, color: "var(--primary-text)" }}>
                        + {usd(p.creditUsd, 2)}
                      </span>
                      <span style={{ fontSize: 12.5, color: "var(--muted)" }}>{t("余额")}</span>
                    </div>

                    <div className="between" style={{ paddingTop: 14, borderTop: "1px solid var(--border-soft)" }}>
                      <div>
                        <div className="num" style={{ fontSize: 18, fontWeight: 700 }}>¥{p.priceCny.toFixed(2)}</div>
                        <div style={{ fontSize: 11.5, color: "var(--muted2)" }}>≈ {usd(p.priceCny / rate, 2)}</div>
                      </div>
                      <span className={`btn ${active ? "btn-primary" : ""}`} style={{ pointerEvents: "none" }}>
                        {active ? t("已选择") : t("选择")}
                      </span>
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
        )
      ) : (
        <Card style={{ marginBottom: 24 }}>
          <div className="row" style={{ gap: 10, flexWrap: "wrap", marginBottom: 14 }}>
            {QUICK_AMOUNTS.map((v) => (
              <button
                key={v}
                className={`btn ${Number(custom) === v ? "btn-primary" : ""}`}
                onClick={() => setCustom(String(v))}
              >
                ¥{v}
              </button>
            ))}
          </div>
          <label className="label">{t("充值金额（元）")}</label>
          <input
            className="input"
            type="number"
            min={meta?.minAmountCny ?? 1}
            max={meta?.maxAmountCny ?? 50000}
            value={custom}
            onChange={(e) => setCustom(e.target.value)}
            placeholder={t("输入 1 ~ 50000 之间的金额")}
          />
          <div className="between" style={{ marginTop: 12, fontSize: 13 }}>
            <span style={{ color: "var(--muted)" }}>{t("预计到账额度")}</span>
            <span className="num" style={{ fontWeight: 700, color: "var(--primary-text)" }}>
              {usd(creditPreview, 2)}
            </span>
          </div>
          <div style={{ fontSize: 11.5, color: "var(--muted2)", marginTop: 4 }}>
            {t("单笔 ¥{a} 起，按 ¥{b}/USD 折算", { a: meta?.minAmountCny ?? 1, b: rate.toFixed(2) })}
          </div>
        </Card>
      )}

      <div className="pay-checkout">
        <Card>
          <div className="card-head">
            <h2 className="card-title">{t("支付方式")}</h2>
            <span className="chip">{t("扫码支付")}</span>
          </div>

          <div style={{ display: "grid", gap: 10 }}>
            {(meta?.methods ?? []).map((m) => {
              const disabled = !m.enabled;
              const active = channel === m.channel;
              return (
                <button
                  key={m.channel}
                  onClick={() => !disabled && setChannel(m.channel)}
                  disabled={disabled}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 12,
                    textAlign: "left",
                    padding: "14px 16px",
                    borderRadius: 12,
                    cursor: disabled ? "not-allowed" : "pointer",
                    border: `1px solid ${active ? "var(--primary-2)" : "var(--border)"}`,
                    background: active ? "var(--primary-soft)" : "var(--card)",
                    opacity: disabled ? 0.5 : 1,
                  }}
                >
                  <span
                    style={{
                      width: 36,
                      height: 36,
                      borderRadius: 10,
                      display: "grid",
                      placeItems: "center",
                      background: "var(--card2)",
                      fontSize: 12,
                      fontWeight: 700,
                      flex: "0 0 auto",
                    }}
                  >
                    {t(CHANNEL_ICON[m.channel]) || <CreditCard size={15} />}
                  </span>
                  <span style={{ flex: 1, minWidth: 0 }}>
                    <span style={{ display: "block", fontSize: 14, fontWeight: 600 }}>
                      {t(m.name)}
                      {disabled ? t("（未开通）") : ""}
                    </span>
                    <span style={{ display: "block", fontSize: 12, color: "var(--muted2)", marginTop: 3 }}>
                      {m.note || "—"}
                    </span>
                  </span>
                  {active ? <Check size={17} style={{ color: "var(--primary-text)" }} /> : null}
                </button>
              );
            })}
          </div>

          {channel === "aggpay" ? (
            <div style={{ marginTop: 18 }}>
              <label className="label">{t("选择支付应用")}</label>
              <div className="pay-apps">
                {[
                  { v: "wechat", label: t("微信支付") },
                  { v: "alipay", label: t("支付宝") },
                ].map((item) => (
                  <button
                    key={item.v}
                    className={`pay-app ${payMethod === item.v ? "is-on" : ""}`}
                    onClick={() => setPayMethod(item.v)}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>
          ) : null}
        </Card>

        <Card className="pay-summary">
          <div style={{ fontSize: 12.5, color: "var(--muted)" }}>{t("订单摘要")}</div>
          <div style={{ marginTop: 6, fontSize: 14.5, fontWeight: 650 }}>
            {mode === "package" ? picked?.name ?? t("未选择套餐") : t("自定义充值")}
          </div>

          <div style={{ marginTop: 18, fontSize: 12, color: "var(--muted2)" }}>{t("应付金额")}</div>
          <div
            className="num"
            style={{ fontSize: 34, fontWeight: 760, letterSpacing: "-0.02em", lineHeight: 1.15 }}
          >
            ¥{amountPreview.toFixed(2)}
          </div>

          <div
            style={{
              marginTop: 14,
              padding: "10px 12px",
              borderRadius: 12,
              background: "var(--card2)",
              display: "grid",
              gap: 6,
              fontSize: 12.5,
            }}
          >
            <div className="between">
              <span style={{ color: "var(--muted)" }}>{t("到账额度")}</span>
              <span className="num" style={{ fontWeight: 700, color: "var(--primary-text)" }}>
                {usd(creditPreview, 2)}
              </span>
            </div>
            <div className="between">
              <span style={{ color: "var(--muted)" }}>{t("折算汇率")}</span>
              <span className="num" style={{ color: "var(--muted2)" }}>
                1 USD = ¥{rate.toFixed(2)}
              </span>
            </div>
          </div>

          <button
            className="btn btn-primary"
            style={{ width: "100%", justifyContent: "center", marginTop: 16, height: 42 }}
            onClick={submit}
            disabled={busy || amountPreview <= 0}
          >
            {busy ? t("下单中…") : amountPreview <= 0 ? t("请先选择套餐") : t("去支付")}
          </button>
          <div style={{ marginTop: 10, fontSize: 11.5, lineHeight: 1.7, color: "var(--muted2)" }}>
            {t("下单后进入收银台扫码支付，到账后额度立即可用于全部模型。")}
          </div>
        </Card>
      </div>

      <Card>
        <div className="card-head">
          <h2 className="card-title">{t("最近订单")}</h2>
          <Link href="/orders" className="btn btn-sm">{t("全部订单")}</Link>
        </div>
        {orders.length === 0 ? (
          <Empty compact text={t("暂无订单")} hint={t("购买套餐后会显示在这里")} />
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>{t("订单号")}</th>
                  <th>{t("套餐")}</th>
                  <th>{t("金额")}</th>
                  <th>{t("到账")}</th>
                  <th>{t("状态")}</th>
                  <th>{t("时间")}</th>
                </tr>
              </thead>
              <tbody>
                {orders.slice(0, 6).map((o) => (
                  <tr key={o.orderNo}>
                    <td className="mono" style={{ fontSize: 12 }}>{o.orderNo}</td>
                    <td>{o.packageName}</td>
                    <td className="num">¥{o.amountCny.toFixed(2)}</td>
                    <td className="num">{usdCost(o.creditUsd)}</td>
                    <td>
                      <span className={`chip ${o.status === "paid" ? "chip-green" : o.status === "pending" || o.status === "reviewing" ? "chip-orange" : "chip-red"}`}>
                        {o.status === "paid" ? t("已支付") : o.status === "reviewing" ? t("待核销") : o.status === "pending" ? t("待支付") : o.status === "refunded" ? t("已退款") : t("已关闭")}
                      </span>
                    </td>
                    <td style={{ fontSize: 12.5, color: "var(--muted2)" }}>{dateTime(o.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

    </AppShell>
  );
}
