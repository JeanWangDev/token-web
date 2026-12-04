"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowRight, KeyRound, ShieldCheck, Sparkles, Zap } from "lucide-react";
import { BRAND_NAME } from "@/config/env";
import { useAuthStore } from "@/stores/use-auth-store";

const FEATURES = [
  { icon: Zap, title: "统一接入", desc: "一个地址覆盖 Claude / GPT / Gemini 等主流模型" },
  { icon: ShieldCheck, title: "稳定转发", desc: "多渠道路由、失败重试与并发闸门" },
  { icon: Sparkles, title: "透明计费", desc: "按 token 实时计量，账单可核对" },
];

export default function LoginPage() {
  const router = useRouter();
  const { login, user, hydrated } = useAuthStore();
  const [email, setEmail] = useState("demo@token.local");
  const [password, setPassword] = useState("demo123456");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (hydrated && user) router.replace("/dashboard");
  }, [hydrated, user, router]);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    setLoading(true);
    try {
      await login(email.trim(), password);
      router.replace("/dashboard");
    } catch (err) {
      setError(err instanceof Error ? err.message : "登录失败");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div style={{ minHeight: "100vh", background: "var(--bg)", position: "relative" }}>
      <div aria-hidden style={{ position: "fixed", inset: 0, backgroundImage: "var(--mesh)", pointerEvents: "none" }} />

      <div
        style={{
          position: "relative",
          maxWidth: 1080,
          margin: "0 auto",
          minHeight: "100vh",
          display: "grid",
          gridTemplateColumns: "minmax(0, 1fr) minmax(0, 440px)",
          gap: 48,
          alignItems: "center",
          padding: "48px 24px",
        }}
        className="auth-grid"
      >
        {/* 左侧品牌区 */}
        <section className="auth-hero">
          <div className="row" style={{ gap: 10, marginBottom: 32 }}>
            <span
              style={{
                width: 40, height: 40, borderRadius: 12,
                background: "linear-gradient(135deg,#2dd4bf,#0d9488)",
                display: "grid", placeItems: "center", color: "#fff", fontWeight: 800, fontSize: 17,
              }}
            >
              星
            </span>
            <div>
              <div style={{ fontSize: 17, fontWeight: 750, letterSpacing: "-0.02em" }}>{BRAND_NAME}</div>
              <div style={{ fontSize: 11.5, color: "var(--muted)" }}>AI 模型网关</div>
            </div>
          </div>

          <h1 style={{ margin: 0, fontSize: 38, lineHeight: 1.2, fontWeight: 780, letterSpacing: "-0.035em" }}>
            一把密钥
            <br />
            打通所有<span style={{ color: "var(--primary-text)" }}>大模型</span>
          </h1>
          <p style={{ margin: "16px 0 32px", fontSize: 14.5, color: "var(--muted)", maxWidth: 420, lineHeight: 1.8 }}>
            兼容 OpenAI 与 Anthropic 双协议，替换 base_url 即可迁移现有代码，按 token 实时结算。
          </p>

          <div className="stack" style={{ gap: 14 }}>
            {FEATURES.map((f) => (
              <div key={f.title} className="row" style={{ gap: 12, alignItems: "flex-start" }}>
                <span
                  style={{
                    width: 34, height: 34, borderRadius: 10, flexShrink: 0,
                    display: "grid", placeItems: "center",
                    background: "var(--card)", border: "1px solid var(--border)", color: "var(--primary-text)",
                  }}
                >
                  <f.icon size={16} />
                </span>
                <div>
                  <div style={{ fontSize: 13.5, fontWeight: 600 }}>{f.title}</div>
                  <div style={{ fontSize: 12.5, color: "var(--muted)", marginTop: 2 }}>{f.desc}</div>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* 右侧登录卡 */}
        <section className="card" style={{ padding: 28 }}>
          <h2 style={{ margin: 0, fontSize: 21, fontWeight: 700, letterSpacing: "-0.02em" }}>登录控制台</h2>
          <p style={{ margin: "6px 0 22px", fontSize: 13, color: "var(--muted)" }}>使用邮箱与密码继续</p>

          <form onSubmit={submit}>
            <label className="label">邮箱</label>
            <input
              className="input"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              style={{ marginBottom: 14 }}
              required
            />
            <label className="label">密码</label>
            <input
              className="input"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              required
            />

            {error ? (
              <div style={{ marginTop: 12, fontSize: 12.5, color: "var(--red)", background: "var(--red-soft)", padding: "8px 10px", borderRadius: 8 }}>
                {error}
              </div>
            ) : null}

            <button className="btn btn-primary btn-block" type="submit" disabled={loading} style={{ marginTop: 20 }}>
              {loading ? "登录中…" : "登录"} <ArrowRight size={15} />
            </button>
          </form>

          <div className="between" style={{ marginTop: 18, fontSize: 12.5, color: "var(--muted)" }}>
            <span>还没有账号？</span>
            <Link href="/register" style={{ color: "var(--primary-text)", fontWeight: 600 }}>免费注册</Link>
          </div>

          <div style={{ marginTop: 20, paddingTop: 16, borderTop: "1px solid var(--border-soft)", fontSize: 12, color: "var(--muted2)" }}>
            <div className="row" style={{ gap: 6, marginBottom: 4 }}>
              <KeyRound size={12} /> 演示账号：demo@token.local / demo123456
            </div>
            <div>管理员：admin@token.local / admin123456</div>
          </div>
        </section>
      </div>

      <style>{`@media (max-width: 900px){ .auth-grid { grid-template-columns: minmax(0,1fr) !important; } .auth-hero { display:none !important; } }`}</style>
    </div>
  );
}
