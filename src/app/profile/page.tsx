"use client";

import { useCallback, useEffect, useState } from "react";
import { LogOut, ShieldCheck, User2, Wallet } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { Card, CardHead, Empty, Field, PageHeader, Stat, useToast, useCopy } from "@/components/ui";
import { ProfileApi } from "@/services/api";
import { useAuthStore } from "@/stores/use-auth-store";
import type { LedgerEntry } from "@/types/api";
import { dateTime, usd, usdCost } from "@/utils/format";
import { useI18n } from "@/lib/i18n";

export default function ProfilePage() {
  const { t } = useI18n();
  const { user, logout, refresh } = useAuthStore();
  const [nickname, setNickname] = useState("");
  const [pwd, setPwd] = useState({ oldPassword: "", newPassword: "" });
  const [ledger, setLedger] = useState<LedgerEntry[]>([]);
  const [balance, setBalance] = useState(0);
  const [busy, setBusy] = useState(false);
  const toast = useToast();
  const copy = useCopy();

  const loadLedger = useCallback(async () => {
    try {
      const res = await ProfileApi.ledger(30);
      setLedger(res.items ?? []);
      setBalance(res.balance ?? 0);
    } catch {
      /* ignore */
    }
  }, []);

  useEffect(() => {
    setNickname(user?.nickname ?? "");
    loadLedger();
  }, [user, loadLedger]);

  const saveNickname = async () => {
    setBusy(true);
    try {
      await ProfileApi.updateNickname(nickname);
      await refresh();
      toast("资料已更新", "ok");
    } catch (err) {
      toast(err instanceof Error ? err.message : t("更新失败"), "err");
    } finally {
      setBusy(false);
    }
  };

  const savePassword = async () => {
    if (!pwd.oldPassword || pwd.newPassword.length < 6) return toast("请填写原密码，新密码至少 6 位", "err");
    setBusy(true);
    try {
      await ProfileApi.updatePassword(pwd.oldPassword, pwd.newPassword);
      setPwd({ oldPassword: "", newPassword: "" });
      toast("密码已更新", "ok");
    } catch (err) {
      toast(err instanceof Error ? err.message : t("修改失败"), "err");
    } finally {
      setBusy(false);
    }
  };

  const initial = (user?.nickname || user?.email || "U").trim().charAt(0).toUpperCase();

  return (
    <AppShell>
      <PageHeader title={t("个人资料")} desc={t("账号信息、安全设置与余额流水。")} />

      <div className="grid g3" style={{ marginBottom: 20 }}>
        <Stat label={t("当前余额")} value={usd(balance, 2)} icon={<Wallet size={18} />} tone="teal" />
        <Stat label={t("并发上限")} value={`${user?.concurrency ?? 0}`} icon={<ShieldCheck size={18} />} tone="purple" />
        <Stat label={t("邀请码")} value={<span className="mono" style={{ fontSize: 16 }}>{user?.referralCode ?? "—"}</span>} hint={t("点击邀请页可复制链接")} icon={<User2 size={18} />} tone="blue" />
      </div>

      <div className="grid g2" style={{ marginBottom: 20 }}>
        <Card>
          <CardHead title={t("基本信息")} />
          <div style={{ padding: 20 }}>
            <div className="row" style={{ gap: 14, marginBottom: 18 }}>
              <span
                style={{
                  width: 56, height: 56, borderRadius: "50%",
                  background: "linear-gradient(135deg,#2dd4bf,#0d9488)",
                  color: "#fff", display: "grid", placeItems: "center", fontSize: 22, fontWeight: 750,
                }}
              >
                {initial}
              </span>
              <div>
                <div style={{ fontSize: 16, fontWeight: 700 }}>{user?.nickname || t("未设置昵称")}</div>
                <div style={{ fontSize: 12.5, color: "var(--muted)" }}>{user?.email}</div>
              </div>
            </div>
            <Field label={t("昵称")}>
              <input className="input" value={nickname} onChange={(e) => setNickname(e.target.value)} placeholder={t("设置昵称")} />
            </Field>
            <Field label={t("邮箱")}>
              <input className="input" value={user?.email ?? ""} readOnly style={{ background: "var(--card2)", color: "var(--muted)" }} />
            </Field>
            <button className="btn btn-primary" onClick={saveNickname} disabled={busy}>{t("保存资料")}</button>
          </div>
        </Card>

        <Card>
          <CardHead title={t("安全设置")} />
          <div style={{ padding: 20 }}>
            <Field label={t("原密码")}>
              <input className="input" type="password" value={pwd.oldPassword} onChange={(e) => setPwd({ ...pwd, oldPassword: e.target.value })} placeholder="••••••" />
            </Field>
            <Field label={t("新密码")} hint={t("至少 6 位，建议包含大小写与数字")}>
              <input className="input" type="password" value={pwd.newPassword} onChange={(e) => setPwd({ ...pwd, newPassword: e.target.value })} placeholder="••••••" />
            </Field>
            <button className="btn btn-primary" onClick={savePassword} disabled={busy}>{t("更新密码")}</button>

            <div style={{ marginTop: 24, paddingTop: 18, borderTop: "1px solid var(--border-soft)" }}>
              <div className="between">
                <div>
                  <div style={{ fontSize: 13.5, fontWeight: 600 }}>{t("退出登录")}</div>
                  <div style={{ fontSize: 12, color: "var(--muted)" }}>{t("退出后需要重新输入账号密码")}</div>
                </div>
                <button className="btn" onClick={logout}><LogOut size={14} />{t("退出")}</button>
              </div>
            </div>
          </div>
        </Card>
      </div>

      <Card>
        <CardHead title={t("余额流水")} sub={t("最近 30 条")} extra={<button className="btn btn-sm" onClick={() => copy(user?.referralCode ?? "")}>{t("复制邀请码")}</button>} />
        {ledger.length === 0 ? (
          <Empty compact text={t("暂无流水")} hint={t("充值、兑换与调用的扣费都会记录在这里")} />
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>{t("时间")}</th>
                  <th>{t("类型")}</th>
                  <th>{t("金额")}</th>
                  <th>{t("余额")}</th>
                  <th>{t("备注")}</th>
                </tr>
              </thead>
              <tbody>
                {ledger.map((l) => (
                  <tr key={l.id}>
                    <td style={{ fontSize: 12.5, color: "var(--muted2)" }}>{dateTime(l.createdAt)}</td>
                    <td>
                      <span className={`chip ${l.type === "consume" ? "chip-orange" : "chip-green"}`}>
                        {{ consume: t("消费"), recharge: t("充值"), redeem: t("兑换"), refund: t("退款"), adjust: t("调整"), grant: t("赠送") }[l.type] ?? l.type}
                      </span>
                    </td>
                    <td className="num" style={{ color: l.amount < 0 ? "var(--red)" : "var(--green)", fontWeight: 550 }}>
                      {l.amount > 0 ? "+" : ""}{usdCost(Math.abs(l.amount))}
                    </td>
                    <td className="num">{usdCost(l.balanceAfter)}</td>
                    <td style={{ fontSize: 12.5, color: "var(--muted)" }}>{l.note}</td>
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
