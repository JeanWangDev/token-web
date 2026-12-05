"use client";

import { useState } from "react";
import { Building2, CheckCircle2, Handshake, ShieldCheck, Zap } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { Card, CardHead, Field, PageHeader, useToast } from "@/components/ui";
import { useI18n } from "@/lib/i18n";

const BENEFITS = [
  { icon: Zap, title: "专属高并发", desc: "独立通道与并发池，高峰期优先调度" },
  { icon: ShieldCheck, title: "稳定 SLA", desc: "99.9% 可用性承诺与专属技术支持" },
  { icon: Handshake, title: "按月结算", desc: "支持对公转账、合同与增值税专用发票" },
  { icon: Building2, title: "私有化部署", desc: "可部署至企业内网或专有云环境" },
];

export default function EnterprisePage() {
  const { t } = useI18n();
  const [form, setForm] = useState({ company: "", contact: "", phone: "", demand: "" });
  const toast = useToast();

  return (
    <AppShell>
      <PageHeader title={t("企业合作")} desc={t("为团队提供稳定额度、专属通道与合规结算。")} />

      <div className="grid g2" style={{ marginBottom: 20 }}>
        {BENEFITS.map((b) => (
          <Card key={b.title} style={{ padding: 18, display: "flex", gap: 12 }}>
            <span style={{ width: 40, height: 40, borderRadius: 12, display: "grid", placeItems: "center", background: "var(--primary-soft)", color: "var(--primary-text)", flexShrink: 0 }}>
              <b.icon size={18} />
            </span>
            <div>
              <div style={{ fontSize: 14, fontWeight: 650 }}>{t(b.title)}</div>
              <div style={{ fontSize: 12.5, color: "var(--muted)", marginTop: 3 }}>{t(b.desc)}</div>
            </div>
          </Card>
        ))}
      </div>

      <Card>
        <CardHead title={t("留下联系方式")} sub={t("商务会在 1 个工作日内联系你")} />
        <div style={{ padding: 20, maxWidth: 640 }}>
          <div className="grid g2" style={{ gap: 14 }}>
            <Field label={t("公司名称")}>
              <input className="input" value={form.company} onChange={(e) => setForm({ ...form, company: e.target.value })} placeholder={t("XX 科技有限公司")} />
            </Field>
            <Field label={t("联系人")}>
              <input className="input" value={form.contact} onChange={(e) => setForm({ ...form, contact: e.target.value })} placeholder={t("姓名")} />
            </Field>
          </div>
          <Field label={t("手机 / 微信")}>
            <input className="input" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="13800000000" />
          </Field>
          <Field label={t("需求描述")} hint={t("预估月消费、并发要求、结算方式等")}>
            <textarea className="input" rows={4} value={form.demand} onChange={(e) => setForm({ ...form, demand: e.target.value })} placeholder={t("我们预计月消费 5000 美元，需要 200 并发…")} />
          </Field>
          <button className="btn btn-primary" onClick={() => { if (!form.company || !form.phone) return toast("请填写公司名称与联系方式", "err"); toast("已收到合作需求，商务会尽快联系你", "ok"); }}>
            <CheckCircle2 size={15} /> {t("提交需求")}
          </button>
        </div>
      </Card>
    </AppShell>
  );
}
