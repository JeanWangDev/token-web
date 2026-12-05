"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useTheme } from "next-themes";
import { Check, Eye, EyeOff, Globe, Loader2, Lock, Mail, Moon, Sun } from "lucide-react";
import { API_BASE, BRAND_NAME, BRAND_SUFFIX } from "@/config/env";
import { useAuthStore } from "@/stores/use-auth-store";
import { useI18n } from "@/lib/i18n";
import { BrandCrew, Logo } from "@/components/brand";
import { Captcha } from "@/components/captcha";

function GoogleMark({ size = 17 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden>
      <path
        fill="#4285F4"
        d="M45.1 24.5c0-1.6-.1-2.7-.4-3.9H24v7.1h12c-.2 1.8-1.5 4.5-4.3 6.4l6.6 5.1c3.9-3.6 6.8-8.9 6.8-14.7z"
      />
      <path
        fill="#34A853"
        d="M24 46c5.9 0 10.9-1.9 14.5-5.3l-6.9-5.3c-1.9 1.3-4.4 2.2-7.6 2.2-5.8 0-10.7-3.8-12.5-9.1l-7.1 5.5C8.1 41.1 15.4 46 24 46z"
      />
      <path
        fill="#FBBC05"
        d="M11.5 28.5c-.5-1.4-.8-2.9-.8-4.5s.3-3.1.7-4.5l-7.1-5.6C2.8 17 2 20.4 2 24s.8 7 2.3 10.1l7.2-5.6z"
      />
      <path
        fill="#EA4335"
        d="M24 10.4c4 0 6.8 1.8 8.4 3.2l6.1-6C34.9 4.1 29.9 2 24 2 15.4 2 8.1 6.9 4.3 14.4l7.1 5.5C13.3 14.6 18.2 10.4 24 10.4z"
      />
    </svg>
  );
}

export default function LoginPage() {
  const router = useRouter();
  const { login, user, hydrated } = useAuthStore();
  const { t, lang, toggle } = useI18n();
  const { theme, setTheme } = useTheme();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [remember, setRemember] = useState(true);
  const [loading, setLoading] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [captcha, setCaptcha] = useState("");
  const [captchaInput, setCaptchaInput] = useState("");
  const [demoOpen, setDemoOpen] = useState(false);

  useEffect(() => setMounted(true), []);

  useEffect(() => {
    if (hydrated && user) router.replace("/dashboard");
  }, [hydrated, user, router]);

  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const e = q.get("error");
    if (e) {
      setError(
        e === "oauth_not_configured"
          ? lang === "zh"
            ? "Google 登录尚未配置，请使用邮箱登录"
            : "Google sign-in is not configured yet. Please use email instead."
          : decodeURIComponent(e)
      );
    }
    if (q.get("registered") === "1") {
      setNotice(lang === "zh" ? "注册成功，请登录" : "Account created. Please sign in.");
    }
  }, [lang]);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    if (captchaInput.trim().toUpperCase() !== captcha.toUpperCase()) {
      setError(lang === "zh" ? "验证码不正确，请重新输入" : "Incorrect verification code.");
      setCaptchaInput("");
      setCaptcha("");
      return;
    }
    setLoading(true);
    try {
      await login(email.trim(), password);
      router.replace("/dashboard");
    } catch (err) {
      setError(err instanceof Error ? err.message : t("auth.login.failed"));
    } finally {
      setLoading(false);
    }
  }

  function googleSignIn() {
    window.location.href = `${API_BASE}/api/auth/oauth/google/start`;
  }

  return (
    <div className="auth-split">
      {/* ── 左：品牌板 ── */}
      <aside className="auth-brand">
        <div className="auth-brand-top">
          <div className="auth-mark">
            <Logo size={34} />
            <div className="auth-mark-txt">
              <b>{BRAND_NAME}</b>
              <span>{BRAND_SUFFIX}</span>
            </div>
          </div>
          <span className="auth-tag">INFRA / v2</span>
        </div>

        <div className="auth-lead">
          <span className="auth-kicker">
            <i />
            {lang === "zh" ? "统一推理入口" : "UNIFIED INFERENCE"}
          </span>
          <h2>
            {lang === "zh" ? (
              <>
                <span>一个 Key，</span>
                <em>调用所有主流大模型</em>
              </>
            ) : (
              <>
                <span>One key for</span>
                <em>every frontier model</em>
              </>
            )}
          </h2>
          <p>
            {lang === "zh"
              ? "统一接入 OpenAI / Anthropic / Gemini 协议，按量计费、用量透明、失败自动重试。"
              : "One endpoint for OpenAI, Anthropic and Gemini APIs — metered billing, transparent usage, automatic retries."}
          </p>

          <div className="auth-stats">
            <div>
              <b>42</b>
              <span>{lang === "zh" ? "接入模型" : "Models"}</span>
            </div>
            <div>
              <b>18<em>ms</em></b>
              <span>{lang === "zh" ? "首字延迟" : "TTFT"}</span>
            </div>
            <div>
              <b>99.99<em>%</em></b>
              <span>{lang === "zh" ? "月度可用性" : "Uptime"}</span>
            </div>
          </div>
        </div>

        <div className="auth-brand-art">
          <BrandCrew height={300} />
        </div>

        <div className="auth-brand-foot">
          <span className="auth-status">
            <i /> {lang === "zh" ? "全部系统正常" : "All systems operational"}
          </span>
          <span className="auth-ver">cn-east-1 · 99.9% SLA</span>
        </div>
      </aside>

      {/* ── 右：表单 ── */}
      <main className="auth-panel">
        <div className="auth-corner">
          <button className="btn btn-sm btn-ghost" onClick={toggle} title={t("top.language")}>
            <Globe size={14} /> {lang === "zh" ? "EN" : "中文"}
          </button>
          <button
            className="btn btn-sm btn-ghost btn-icon"
            onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
            title={t("top.theme")}
          >
            {mounted && theme === "dark" ? <Sun size={15} /> : <Moon size={15} />}
          </button>
        </div>

        <div className="auth-col">
          <span className="auth-kicker">
            <i />
            {lang === "zh" ? "控制台登录" : "CONSOLE ACCESS"}
          </span>
          <h1 className="auth-title">{t("auth.login.title")}</h1>
          <p className="auth-sub">{t("auth.login.subtitle")}</p>

          {notice ? (
            <div
              className="row"
              style={{
                gap: 7,
                padding: "9px 12px",
                borderRadius: 10,
                background: "var(--green-soft)",
                color: "var(--green)",
                fontSize: 12.5,
                marginBottom: 16,
              }}
            >
              <Check size={14} /> {notice}
            </div>
          ) : null}

          <form onSubmit={submit}>
            <div style={{ marginBottom: 16 }}>
              <label className="label" htmlFor="email">
                {lang === "zh" ? "账号" : "Account"}
              </label>
              <div className="field">
                <span className="field-icon">
                  <Mail size={15} />
                </span>
                <input
                  id="email"
                  className="input"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={lang === "zh" ? "输入登录账号" : "Enter your email"}
                  style={{ height: 44 }}
                  required
                />
              </div>
            </div>

            <div style={{ marginBottom: 4 }}>
              <div className="between" style={{ marginBottom: 7 }}>
                <label className="label" htmlFor="password" style={{ marginBottom: 0 }}>
                  {lang === "zh" ? "密码" : "Password"}
                </label>
                <Link href="/forgot" style={{ fontSize: 12.5, color: "var(--primary-text)", fontWeight: 550 }}>
                  {t("auth.login.forgot")}
                </Link>
              </div>
              <div className="field">
                <span className="field-icon">
                  <Lock size={15} />
                </span>
                <input
                  id="password"
                  className="input"
                  type={showPw ? "text" : "password"}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={lang === "zh" ? "输入登录密码" : "Enter your password"}
                  style={{ height: 44, paddingRight: 44 }}
                  required
                />
                <span className="field-suffix">
                  <button
                    type="button"
                    className="btn btn-sm btn-icon btn-ghost"
                    onClick={() => setShowPw((v) => !v)}
                    aria-label={showPw ? t("隐藏密码") : t("显示密码")}
                    title={showPw ? t("隐藏密码") : t("显示密码")}
                  >
                    {showPw ? <EyeOff size={15} /> : <Eye size={15} />}
                  </button>
                </span>
              </div>
            </div>

            <div style={{ marginTop: 14 }}>
              <label className="label" htmlFor="captcha">
                {lang === "zh" ? "验证码" : "Verification code"}
              </label>
              <div className="row" style={{ gap: 10 }}>
                <div className="field" style={{ flex: 1 }}>
                  <input
                    id="captcha"
                    className="input"
                    value={captchaInput}
                    onChange={(e) => setCaptchaInput(e.target.value.toUpperCase())}
                    placeholder={lang === "zh" ? "输入右侧 4 位字符" : "Enter the 4 characters"}
                    maxLength={4}
                    autoComplete="off"
                    style={{ height: 44, letterSpacing: "0.28em", fontWeight: 600 }}
                    required
                  />
                </div>
                <Captcha code={captcha} onChange={setCaptcha} />
              </div>
            </div>

            <label
              className="row"
              style={{ gap: 7, fontSize: 12.5, color: "var(--muted)", cursor: "pointer", margin: "14px 0 20px" }}
            >
              <input
                type="checkbox"
                checked={remember}
                onChange={(e) => setRemember(e.target.checked)}
                style={{ accentColor: "var(--primary-2)", width: 14, height: 14 }}
              />
              {t("auth.login.remember")}
            </label>

            {error ? (
              <div
                style={{
                  marginBottom: 14,
                  fontSize: 12.5,
                  color: "var(--red)",
                  background: "var(--red-soft)",
                  padding: "9px 12px",
                  borderRadius: 10,
                  lineHeight: 1.6,
                }}
              >
                {error}
              </div>
            ) : null}

            <button className="auth-submit" type="submit" disabled={loading}>
              {loading ? t("auth.login.submitting") : t("auth.login.submit")}
            </button>
          </form>

          <div className="auth-alt">{t("auth.login.or")}</div>

          <button className="auth-oauth" onClick={googleSignIn} type="button">
            <GoogleMark />
            {t("auth.login.google")}
          </button>

          <div className="auth-demo">
            <button type="button" className="auth-demo-head" onClick={() => setDemoOpen((v) => !v)}>
              <span>{lang === "zh" ? "测试账号" : "Test account"}</span>
              <span className="auth-demo-toggle">{demoOpen ? "−" : "+"}</span>
            </button>
            {demoOpen ? (
              <div className="auth-demo-body">
                <div>
                  <span>demo@token.local</span>
                  <span>demo123456</span>
                </div>
                <div>
                  <span>admin@token.local</span>
                  <span>admin123456</span>
                </div>
                <button
                  type="button"
                  className="auth-demo-fill"
                  onClick={() => {
                    setEmail("demo@token.local");
                    setPassword("demo123456");
                    setDemoOpen(false);
                  }}
                >
                  {lang === "zh" ? "一键填入演示账号" : "Fill demo account"}
                </button>
              </div>
            ) : null}
          </div>

          <div className="auth-foot">
            {t("auth.login.noAccount")}
            <Link href="/register">{t("auth.login.signUp")} →</Link>
          </div>
        </div>

        <div className="auth-meta">
          <span>© 2026 {BRAND_NAME}</span>
          <a href="/docs">Docs</a>
          <a href="/docs#terms">Terms</a>
          <a href="/docs#privacy">Privacy</a>
        </div>
      </main>
    </div>
  );
}
