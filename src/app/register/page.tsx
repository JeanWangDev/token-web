"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowRight } from "lucide-react";
import { BRAND_NAME } from "@/config/env";
import { useAuthStore } from "@/stores/use-auth-store";

export default function RegisterPage() {
  const router = useRouter();
  const { register } = useAuthStore();
  const [form, setForm] = useState({ email: "", nickname: "", password: "", confirm: "", inviteCode: "" });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  function update(key: keyof typeof form, value: string) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    if (form.password.length < 8) {
      setError("密码至少 8 位");
      return;
    }
    if (form.password !== form.confirm) {
      setError("两次输入的密码不一致");
      return;
    }
    setLoading(true);
    try {
      await register({
        email: form.email.trim(),
        password: form.password,
        nickname: form.nickname.trim() || undefined,
        inviteCode: form.inviteCode.trim() || undefined,
      });
      router.replace("/dashboard");
    } catch (err) {
      setError(err instanceof Error ? err.message : "注册失败");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div style={{ minHeight: "100vh", background: "var(--bg)", position: "relative", display: "grid", placeItems: "center", padding: "40px 20px" }}>
      <div aria-hidden style={{ position: "fixed", inset: 0, backgroundImage: "var(--mesh)", pointerEvents: "none" }} />

      <div className="card" style={{ position: "relative", width: "100%", maxWidth: 440, padding: 28 }}>
        <div className="row" style={{ gap: 10, marginBottom: 22 }}>
          <span
            style={{
              width: 34, height: 34, borderRadius: 10,
              background: "linear-gradient(135deg,#2dd4bf,#0d9488)",
              display: "grid", placeItems: "center", color: "#fff", fontWeight: 800, fontSize: 15,
            }}
          >
            星
          </span>
          <div>
            <div style={{ fontSize: 15.5, fontWeight: 750 }}>{BRAND_NAME}</div>
            <div style={{ fontSize: 11, color: "var(--muted)" }}>注册即赠体验额度</div>
          </div>
        </div>

        <h2 style={{ margin: "0 0 4px", fontSize: 21, fontWeight: 700, letterSpacing: "-0.02em" }}>创建账号</h2>
        <p style={{ margin: "0 0 20px", fontSize: 13, color: "var(--muted)" }}>30 秒完成，立刻调用模型</p>

        <form onSubmit={submit}>
          <label className="label">邮箱</label>
          <input className="input" type="email" value={form.email} onChange={(e) => update("email", e.target.value)} placeholder="you@example.com" style={{ marginBottom: 12 }} required />

          <label className="label">昵称</label>
          <input className="input" value={form.nickname} onChange={(e) => update("nickname", e.target.value)} placeholder="可选" style={{ marginBottom: 12 }} />

          <div className="grid g2" style={{ gap: 12, marginBottom: 12 }}>
            <div>
              <label className="label">密码</label>
              <input className="input" type="password" value={form.password} onChange={(e) => update("password", e.target.value)} placeholder="至少 8 位" required />
            </div>
            <div>
              <label className="label">确认密码</label>
              <input className="input" type="password" value={form.confirm} onChange={(e) => update("confirm", e.target.value)} placeholder="再输入一次" required />
            </div>
          </div>

          <label className="label">邀请码</label>
          <input className="input mono" value={form.inviteCode} onChange={(e) => update("inviteCode", e.target.value)} placeholder="可选" />

          {error ? (
            <div style={{ marginTop: 12, fontSize: 12.5, color: "var(--red)", background: "var(--red-soft)", padding: "8px 10px", borderRadius: 8 }}>
              {error}
            </div>
          ) : null}

          <button className="btn btn-primary btn-block" type="submit" disabled={loading} style={{ marginTop: 20 }}>
            {loading ? "创建中…" : "注册并登录"} <ArrowRight size={15} />
          </button>
        </form>

        <div className="between" style={{ marginTop: 18, fontSize: 12.5, color: "var(--muted)" }}>
          <span>已有账号？</span>
          <Link href="/login" style={{ color: "var(--primary-text)", fontWeight: 600 }}>去登录</Link>
        </div>
      </div>
    </div>
  );
}
