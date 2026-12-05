"use client";

import { useCallback, useEffect, useState } from "react";
import { BadgeCheck, RefreshCw, Search, XCircle } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { Card, Empty, PageHeader, Pager, Segmented, useToast } from "@/components/ui";
import { AdminOrderApi } from "@/services/api";
import type { PayOrderInfo } from "@/types/api";
import { dateTime, usd } from "@/utils/format";
import { useI18n } from "@/lib/i18n";

const STATUS_LABEL: Record<string, string> = {
  pending: "待支付",
  paid: "已支付",
  closed: "已关闭",
  refunded: "已退款",
  refund_reviewing: "退款中",
};

const STATUS_TONE: Record<string, string> = {
  paid: "chip-green",
  pending: "chip-orange",
  closed: "chip-red",
  refunded: "chip-red",
  refund_reviewing: "chip-orange",
};

type Filter = "all" | "pending" | "paid" | "closed";

export default function AdminOrdersPage() {
  const { t } = useI18n();
  const [items, setItems] = useState<PayOrderInfo[]>([]);
  const [total, setTotal] = useState(0);
  const [q, setQ] = useState("");
  const [status, setStatus] = useState<Filter>("all");
  const [page, setPage] = useState(1);
  const [size, setSize] = useState(20);
  const [busy, setBusy] = useState<string | null>(null);
  const toast = useToast();

  const load = useCallback(async () => {
    try {
      const res = await AdminOrderApi.list({ status, q, page, size });
      setItems(res.items ?? []);
      setTotal(res.total ?? 0);
    } catch (err) {
      toast(err instanceof Error ? err.message : t("加载失败"), "err");
    }
  }, [status, q, page, size, toast, t]);

  useEffect(() => {
    void load();
  }, [load]);

  const run = async (orderNo: string, action: "close" | "confirm") => {
    setBusy(orderNo);
    try {
      if (action === "close") {
        await AdminOrderApi.close(orderNo);
        toast(t("订单已关闭"), "ok");
      } else {
        const res = await AdminOrderApi.confirm(orderNo);
        toast(res.duplicated ? t("该订单已入账") : t("已确认入账"), "ok");
      }
      void load();
    } catch (err) {
      toast(err instanceof Error ? err.message : t("操作失败"), "err");
    } finally {
      setBusy(null);
    }
  };

  return (
    <AppShell>
      <PageHeader
        title={t("订单管理")}
        desc={t("全站充值订单：核对到账、人工补单、关闭未支付订单。")}
        actions={
          <button className="btn" onClick={load}>
            <RefreshCw size={14} />
            {t("刷新")}
          </button>
        }
      />

      <div className="row" style={{ gap: 10, marginBottom: 16, flexWrap: "wrap" }}>
        <div style={{ position: "relative", flex: 1, minWidth: 240 }}>
          <Search size={15} style={{ position: "absolute", left: 12, top: 13, color: "var(--muted2)" }} />
          <input
            className="input"
            style={{ paddingLeft: 34 }}
            placeholder={t("订单号 / 用户邮箱 / 交易号")}
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setPage(1);
            }}
          />
        </div>
        <Segmented
          value={status}
          onChange={(v) => {
            setStatus(v);
            setPage(1);
          }}
          options={[
            { value: "all", label: t("全部") },
            { value: "pending", label: t("待支付") },
            { value: "paid", label: t("已支付") },
            { value: "closed", label: t("已关闭") },
          ]}
        />
      </div>

      <Card>
        {items.length === 0 ? (
          <Empty text={t("没有符合条件的订单")} hint={t("换一个筛选条件试试")} />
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
                    <th>{t("状态")}</th>
                    <th>{t("创建时间")}</th>
                    <th style={{ textAlign: "right" }}>{t("操作")}</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((o) => (
                    <tr key={o.orderNo}>
                      <td className="mono" style={{ fontSize: 12 }}>{o.orderNo}</td>
                      <td>{o.packageName}</td>
                      <td className="num">¥{o.amountCny.toFixed(2)}</td>
                      <td className="num">{usd(o.creditUsd, 2)}</td>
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
                              <button
                                className="btn btn-sm btn-primary"
                                onClick={() => run(o.orderNo, "confirm")}
                                disabled={busy === o.orderNo}
                              >
                                <BadgeCheck size={12} /> {t("确认到账")}
                              </button>
                              <button
                                className="btn btn-sm btn-danger"
                                onClick={() => run(o.orderNo, "close")}
                                disabled={busy === o.orderNo}
                              >
                                <XCircle size={12} /> {t("关闭")}
                              </button>
                            </>
                          ) : (
                            <span style={{ fontSize: 12, color: "var(--muted2)" }}>—</span>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pager
              total={total}
              page={page}
              size={size}
              onPage={setPage}
              onSize={(s) => {
                setSize(s);
                setPage(1);
              }}
            />
          </>
        )}
      </Card>
    </AppShell>
  );
}
