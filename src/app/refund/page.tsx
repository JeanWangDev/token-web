"use client";

import { useState } from "react";
import { RotateCcw, ShieldCheck } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { Card, CardHead, Empty, Field, PageHeader, useToast } from "@/components/ui";
import { useI18n } from "@/lib/i18n";

export default function RefundPage() {
  const { t } = useI18n();
  const [form, setForm] = useState({ amount: "", reason: "", contact: "" });
  const [busy, setBusy] = useState(false);
  const toast = useToast();

  const submit = () => {
    if (!form.amount || !form.reason) return toast("请填写退款金额与原因", "err");
    setBusy(true);
    setTimeout(() => {
      setBusy(false);
      setForm({ amount: "", reason: "", contact: "" });
      toast("退款工单已提交，客服将在 24 小时内联系你", "ok");
    }, 500);
  };

  return (
    <AppShell>
      <PageHeader title={t("申请退款")} desc={t("未消费余额可申请原路退回，已消费部分不支持退款。")} />

      <div className="grid grid-left">
        <Card>
          <CardHead title={t("提交退款工单")} icon={<RotateCcw size={17} style={{ color: "var(--orange)" }} />} />
          <div style={{ padding: 20 }}>
            <Field label={t("退款金额（$）")} hint={t("不超过当前未消费余额")}>
              <input className="input" type="number" min={0} step="0.01" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} placeholder="0.00" />
            </Field>
            <Field label={t("退款原因")}>
              <textarea className="input" rows={4} value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} placeholder={t("请说明退款原因，便于加速审核")} />
            </Field>
            <Field label={t("联系方式")}>
              <input className="input" value={form.contact} onChange={(e) => setForm({ ...form, contact: e.target.value })} placeholder={t("邮箱或 Telegram")} />
            </Field>
            <button className="btn btn-primary btn-block" onClick={submit} disabled={busy}>
              {busy ? t("提交中…") : t("提交申请")}
            </button>
          </div>
        </Card>

        <div className="stack">
          <Card>
            <CardHead title={t("退款规则")} icon={<ShieldCheck size={17} style={{ color: "var(--green)" }} />} />
            <div style={{ padding: "18px 20px", fontSize: 13, color: "var(--muted)", lineHeight: 1.9 }}>
              <p style={{ marginTop: 0 }}>{t("1. 仅未消费余额可退，赠送额度与奖励金额不退。")}</p>
              <p>{t("2. 退款按原支付渠道退回，1–7 个工作日到账。")}</p>
              <p>{t("3. 存在异常调用或风控标记的账号需人工复核。")}</p>
              <p style={{ marginBottom: 0 }}>{t("4. 单笔退款低于 ¥10 将合并处理。")}</p>
            </div>
          </Card>
          <Card>
            <CardHead title={t("退款记录")} />
            <Empty compact text={t("暂无退款记录")} />
          </Card>
        </div>
      </div>
    </AppShell>
  );
}
