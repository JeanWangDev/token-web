"use client";

import { useCallback, useEffect, useState } from "react";
import { Gift, Share2, Users, Wallet } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { Card, CardHead, CopyButton, Empty, PageHeader, Stat, useToast } from "@/components/ui";
import { BillingApi } from "@/services/api";
import { usd } from "@/utils/format";
import { useI18n } from "@/lib/i18n";

export default function ReferralPage() {
  const { t } = useI18n();
  const [data, setData] = useState<{ code: string; invited: number; reward: number; perInvite: number } | null>(null);
  const toast = useToast();

  const load = useCallback(async () => {
    try {
      setData(await BillingApi.referral());
    } catch (err) {
      toast(err instanceof Error ? err.message : t("加载失败"), "err");
    }
  }, [toast]);

  useEffect(() => {
    load();
  }, [load]);

  const link = typeof window !== "undefined" && data?.code ? `${window.location.origin}/register?invite=${data.code}` : "";

  return (
    <AppShell>
      <PageHeader title={t("邀请有礼")} desc={t("邀请注册即得奖励，好友首充再返一次。")} />

      <div className="grid g3" style={{ marginBottom: 20 }}>
        <Stat label={t("已邀请人数")} value={`${data?.invited ?? 0}`} icon={<Users size={18} />} tone="blue" />
        <Stat label={t("累计奖励")} value={usd(data?.reward ?? 0, 2)} icon={<Wallet size={18} />} tone="teal" />
        <Stat label={t("每位奖励")} value={usd(data?.perInvite ?? 0, 2)} hint={t("好友完成首充后结算")} icon={<Gift size={18} />} tone="orange" />
      </div>

      <div className="grid grid-left">
        <Card>
          <CardHead title={t("我的邀请码")} icon={<Share2 size={17} style={{ color: "var(--primary-text)" }} />} />
          <div style={{ padding: 20 }}>
            <div className="row" style={{ gap: 10, padding: 14, borderRadius: 12, background: "var(--card2)", border: "1px dashed var(--border)" }}>
              <span className="mono" style={{ fontSize: 20, fontWeight: 750, letterSpacing: "0.08em", flex: 1, color: "var(--primary-text)" }}>
                {data?.code ?? "—"}
              </span>
              <CopyButton text={data?.code ?? ""} className="btn btn-sm" label={t("复制")} size={13} />
            </div>

            <label className="label" style={{ marginTop: 18 }}>{t("邀请链接")}</label>
            <div className="row" style={{ gap: 8 }}>
              <input className="input mono" readOnly value={link} style={{ fontSize: 12.5 }} />
              <CopyButton text={link} className="btn" label={t("复制")} size={13} />
            </div>

            <button className="btn btn-primary btn-block" style={{ marginTop: 16 }} onClick={() => { if (link) { navigator.clipboard.writeText(link); toast("邀请链接已复制", "ok"); } }}>
              {t("复制邀请链接")}
            </button>
          </div>
        </Card>

        <Card>
          <CardHead title={t("邀请记录")} />
          <Empty compact text={t("暂无邀请记录")} hint={t("好友通过你的链接注册后会显示在这里")} />
        </Card>
      </div>
    </AppShell>
  );
}
