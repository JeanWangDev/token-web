"use client";

import { useState } from "react";
import { Gift, Ticket } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { Card, CardHead, Field, PageHeader, useToast } from "@/components/ui";
import { BillingApi } from "@/services/api";
import { usd } from "@/utils/format";

export default function RedeemPage() {
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ creditUsd: number; concurrency: number } | null>(null);
  const toast = useToast();

  const submit = async () => {
    if (!code.trim()) return toast("请输入兑换码", "err");
    setBusy(true);
    try {
      const res = await BillingApi.redeem(code.trim());
      setResult(res);
      setCode("");
      toast("兑换成功", "ok");
    } catch (err) {
      toast(err instanceof Error ? err.message : "兑换失败", "err");
    } finally {
      setBusy(false);
    }
  };

  return (
    <AppShell>
      <PageHeader title="兑换" desc="使用兑换码充值余额或提升并发额度。" />

      <div className="grid grid-left">
        <Card>
          <CardHead title="输入兑换码" icon={<Ticket size={17} style={{ color: "var(--primary-text)" }} />} />
          <div style={{ padding: 20 }}>
            <Field label="兑换码" hint="兑换码区分大小写，兑换后立即生效">
              <input
                className="input mono"
                placeholder="例如 WELCOME-1USD"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && submit()}
              />
            </Field>
            <button className="btn btn-primary btn-block" onClick={submit} disabled={busy}>
              {busy ? "兑换中…" : "立即兑换"}
            </button>

            {result ? (
              <div style={{ marginTop: 16, padding: 14, borderRadius: 12, background: "var(--primary-soft)" }}>
                <div style={{ fontSize: 13, color: "var(--primary-text)", fontWeight: 600, marginBottom: 6 }}>兑换成功</div>
                {result.creditUsd ? <div style={{ fontSize: 12.5, color: "var(--fg2)" }}>余额 +{usd(result.creditUsd, 2)}</div> : null}
                {result.concurrency ? <div style={{ fontSize: 12.5, color: "var(--fg2)" }}>并发 +{result.concurrency}</div> : null}
              </div>
            ) : null}
          </div>
        </Card>

        <Card>
          <CardHead title="兑换说明" icon={<Gift size={17} style={{ color: "var(--purple)" }} />} />
          <div style={{ padding: "18px 20px", fontSize: 13, color: "var(--muted)", lineHeight: 1.9 }}>
            <p style={{ marginTop: 0 }}>1. 每个兑换码仅可使用一次，绑定当前账号。</p>
            <p>2. 余额类兑换码到账后可直接用于模型调用。</p>
            <p>3. 并发类兑换码提升账号同时处理请求的上限。</p>
            <p style={{ marginBottom: 0 }}>4. 如遇兑换异常，请通过「客服」提交兑换码与时间。</p>
          </div>
        </Card>
      </div>
    </AppShell>
  );
}
