"use client";

import { useState } from "react";
import { FileText, Plus, Receipt } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { Card, CardHead, Empty, Field, Modal, PageHeader, Stat, useToast } from "@/components/ui";
import { useAuthStore } from "@/stores/use-auth-store";
import { usd } from "@/utils/format";
import { useI18n } from "@/lib/i18n";

export default function InvoicesPage() {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ title: "", taxNo: "", email: "", amount: "" });
  const { user } = useAuthStore();
  const toast = useToast();

  return (
    <AppShell>
      <PageHeader
        title={t("我的发票")}
        desc={t("为已消费金额申请增值税普通发票。")}
        actions={<button className="btn btn-primary" onClick={() => setOpen(true)}><Plus size={15} />{t("申请开票")}</button>}
      />

      <div className="grid g3" style={{ marginBottom: 20 }}>
        <Stat label={t("可开票金额")} value={usd(user?.balance ?? 0, 2)} hint={t("以实际消费为准")} icon={<Receipt size={18} />} tone="teal" />
        <Stat label={t("已开票金额")} value={usd(0, 2)} icon={<FileText size={18} />} tone="blue" />
        <Stat label={t("开票中")} value="0" hint={t("1–3 个工作日处理")} icon={<FileText size={18} />} tone="orange" />
      </div>

      <Card>
        <CardHead title={t("开票记录")} sub={t("电子发票将发送至预留邮箱")} />
        <Empty text={t("暂无开票记录")} hint={t("点击右上角「申请开票」提交第一张发票")} action={<button className="btn btn-sm" onClick={() => setOpen(true)}>{t("申请开票")}</button>} />
      </Card>

      <Modal
        open={open}
        title={t("申请开票")}
        onClose={() => setOpen(false)}
        footer={
          <>
            <button className="btn" onClick={() => setOpen(false)}>{t("取消")}</button>
            <button className="btn btn-primary" onClick={() => { setOpen(false); toast("申请已提交，1–3 个工作日内处理", "ok"); }}>{t("提交申请")}</button>
          </>
        }
      >
        <Field label={t("发票抬头")}>
          <input className="input" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder={t("个人或公司名称")} />
        </Field>
        <Field label={t("税号")} hint={t("个人抬头可留空")}>
          <input className="input mono" value={form.taxNo} onChange={(e) => setForm({ ...form, taxNo: e.target.value })} placeholder="91310000XXXXXXXXXX" />
        </Field>
        <Field label={t("接收邮箱")}>
          <input className="input" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="invoice@example.com" />
        </Field>
        <Field label={t("开票金额（$）")}>
          <input className="input" type="number" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} placeholder="100.00" />
        </Field>
      </Modal>
    </AppShell>
  );
}
