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

  const rate = meta?.rate ?? 7;
  const rateText = Number.isInteger(rate) ? String(rate) : rate.toFixed(2);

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

  const submit = async (payType?: string, openExternal = false) => {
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
    // 先同步开一个空白标签，异步拿到第三方地址后再重定向，避免浏览器拦截弹窗
    const externalWin =
      openExternal && typeof window !== "undefined" ? window.open("", "_blank") : null;
    setBusy(true);
    try {
      const created = await PayApi.create({
        packageId: mode === "package" ? picked?.id : undefined,
        amountCny: mode === "custom" ? customValue : undefined,
        payMethod: channel === "aggpay" ? (payType ?? payMethod) : channel,
      });
      setOrders((prev) => [created, ...prev].slice(0, 20));
      const chosen = payType ?? payMethod;
      // Web 端走第三方托管支付页：新标签打开通道返回的收银台地址
      const external = created.qrContent || created.payUrl || "";
      if (externalWin) {
        if (/^https?:\/\//i.test(external)) {
          externalWin.location.href = external;
        } else {
          externalWin.close();
        }
      }
      router.push(`/pay/${created.orderNo}${channel === "aggpay" ? `?m=${chosen}` : ""}`);
    } catch (err) {
      externalWin?.close();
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
          {t("汇率 1 USD = ¥{r}", { r: rateText })}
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
        <Card className="amount-card">
          <div className="amount-main">
            <div className="card-head" style={{ padding: 0, marginBottom: 14 }}>
              <h2 className="card-title">{t("自定义金额")}</h2>
              <span className="chip">{t("按需充值")}</span>
            </div>

            <div className="amount-quick">
              {QUICK_AMOUNTS.map((v) => (
                <button
                  key={v}
                  className={`amount-chip ${Number(custom) === v ? "is-on" : ""}`}
                  onClick={() => setCustom(String(v))}
                >
                  ¥{v}
                </button>
              ))}
            </div>

            <div style={{ marginTop: 16 }}>
              <label className="label">{t("充值金额（元）")}</label>
              <div className="amount-input">
                <span>¥</span>
                <input
                  type="number"
                  min={meta?.minAmountCny ?? 1}
                  max={meta?.maxAmountCny ?? 50000}
                  value={custom}
                  onChange={(e) => setCustom(e.target.value)}
                  placeholder="1 ~ 50000"
                />
              </div>
              <div style={{ fontSize: 11.5, color: "var(--muted2)", marginTop: 8 }}>
                {t("单笔 ¥{a} 起，上限 ¥{b}", {
                  a: meta?.minAmountCny ?? 1,
                  b: meta?.maxAmountCny ?? 50000,
                })}
              </div>
            </div>
          </div>

          <div className="amount-side">
            <div style={{ fontSize: 12, color: "var(--muted2)" }}>{t("预计到账额度")}</div>
            <div className="num" style={{ fontSize: 30, fontWeight: 760, letterSpacing: "-0.02em", lineHeight: 1.2, marginTop: 2 }}>
              {usd(creditPreview, 2)}
            </div>
            <div style={{ marginTop: 12, display: "grid", gap: 6, fontSize: 12.5 }}>
              <div className="between">
                <span style={{ color: "var(--muted2)" }}>{t("折算汇率")}</span>
                <span className="num" style={{ color: "var(--muted)" }}>1 USD = ¥{rateText}</span>
              </div>
              <div className="between">
                <span style={{ color: "var(--muted2)" }}>{t("到账方式")}</span>
                <span style={{ color: "var(--muted)" }}>{t("支付成功后即时到账")}</span>
              </div>
            </div>
          </div>
        </Card>
      )}

      <Card className="checkout">
        <div className="checkout-main">
          <div className="card-head" style={{ padding: 0, marginBottom: 14 }}>
            <h2 className="card-title">{t("支付方式")}</h2>
            <span className="chip">{t("扫码支付")}</span>
          </div>

          <div className="checkout-paylist">
            {(meta?.methods ?? []).map((m) => {
              const disabled = !m.enabled;
              const active = channel === m.channel;
              return (
                <button
                  key={m.channel}
                  className={`checkout-pay ${active ? "is-on" : ""}`}
                  onClick={() => !disabled && setChannel(m.channel)}
                  disabled={disabled}
                >
                  <span className="checkout-pay-icon">
                    {t(CHANNEL_ICON[m.channel]) || <CreditCard size={15} />}
                  </span>
                  <span style={{ flex: 1, minWidth: 0 }}>
                    <span style={{ display: "block", fontSize: 13.5, fontWeight: 600 }}>
                      {t(m.name)}
                      {disabled ? t("（未开通）") : ""}
                    </span>
                    <span style={{ display: "block", fontSize: 11.5, color: "var(--muted2)", marginTop: 2 }}>
                      {m.note || "—"}
                    </span>
                  </span>
                  {active ? <Check size={16} style={{ color: "var(--primary-text)", flex: "0 0 auto" }} /> : null}
                </button>
              );
            })}
          </div>

          {channel === "aggpay" ? (
            <>
              <div className="label" style={{ marginTop: 16 }}>{t("支付应用")}</div>
              <div className="checkout-apps">
                {[
                  { v: "wechat", label: t("微信支付") },
                  { v: "alipay", label: t("支付宝") },
                ].map((item) => (
                  <button
                    key={item.v}
                    className={`checkout-app ${payMethod === item.v ? "is-on" : ""}`}
                    disabled={busy || amountPreview <= 0}
                    onClick={() => {
                      setPayMethod(item.v);
                      // 点「微信支付 / 支付宝」：下单后新标签打开第三方支付页，本页进收银台兜底
                      void submit(item.v, true);
                    }}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </>
          ) : null}

          <div className="checkout-tips">
            <div className="checkout-tips-title">{t("支付说明")}</div>
            <ol>
              <li>{t("点「微信支付 / 支付宝」会直接生成订单并跳转收银台扫码")}</li>
              <li>{t("支付成功后由通道回调，本页额度即时到账")}</li>
              <li>{t("单笔 ¥1 起，未支付订单 30 分钟内有效，可随时取消")}</li>
            </ol>
          </div>
        </div>

        <div className="checkout-side">
          <div style={{ fontSize: 12, color: "var(--muted2)" }}>{t("订单摘要")}</div>
          <div style={{ marginTop: 4, fontSize: 13.5, fontWeight: 650 }}>
            {mode === "package" ? picked?.name ?? t("未选择套餐") : t("自定义充值")}
          </div>

          <div style={{ marginTop: 16, fontSize: 12, color: "var(--muted2)" }}>{t("应付金额")}</div>
          <div className="num" style={{ fontSize: 30, fontWeight: 760, letterSpacing: "-0.02em", lineHeight: 1.2 }}>
            ¥{amountPreview.toFixed(2)}
          </div>

          <div style={{ marginTop: 12, display: "grid", gap: 6, fontSize: 12.5 }}>
            <div className="between">
              <span style={{ color: "var(--muted2)" }}>{t("到账额度")}</span>
              <span className="num" style={{ fontWeight: 700, color: "var(--primary-text)" }}>
                {usd(creditPreview, 2)}
              </span>
            </div>
            <div className="between">
              <span style={{ color: "var(--muted2)" }}>{t("折算汇率")}</span>
              <span className="num" style={{ color: "var(--muted)" }}>1 USD = ¥{rateText}</span>
            </div>
          </div>

          <button
            className="btn btn-primary checkout-submit"
            style={{ width: "100%", justifyContent: "center", height: 42, marginTop: 18 }}
            onClick={() => submit()}
            disabled={busy || amountPreview <= 0}
          >
            {busy ? t("下单中…") : amountPreview <= 0 ? t("请先选择套餐") : t("去支付")}
          </button>
          <div style={{ marginTop: 10, fontSize: 11.5, lineHeight: 1.7, color: "var(--muted2)" }}>
            {t("下单后进入收银台扫码，到账额度立即可用于全部模型。")}
          </div>
        </div>
      </Card>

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
