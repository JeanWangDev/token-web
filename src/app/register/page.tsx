"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useTheme } from "next-themes";
import { Check, Eye, EyeOff, Globe, Lock, Mail, Moon, Sun, User as UserIcon } from "lucide-react";
import { API_BASE, BRAND_NAME, BRAND_SUFFIX } from "@/config/env";
import { useAuthStore } from "@/stores/use-auth-store";
import { useI18n } from "@/lib/i18n";
import { BrandCrew, Logo } from "@/components/brand";
import { Captcha } from "@/components/captcha";

function GoogleMark({ size = 17 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden>
      <path fill="#4285F4" d="M45.1 24.5c0-1.6-.1-2.7-.4-3.9H24v7.1h12c-.2 1.8-1.5 4.5-4.3 6.4l6.6 5.1c3.9-3.6 6.8-8.9 6.8-14.7z" />
      <path fill="#34A853" d="M24 46c5.9 0 10.9-1.9 14.5-5.3l-6.9-5.3c-1.9 1.3-4.4 2.2-7.6 2.2-5.8 0-10.7-3.8-12.5-9.1l-7.1 5.5C8.1 41.1 15.4 46 24 46z" />
      <path fill="#FBBC05" d="M11.5 28.5c-.5-1.4-.8-2.9-.8-4.5s.3-3.1.7-4.5l-7.1-5.6C2.8 17 2 20.4 2 24s.8 7 2.3 10.1l7.2-5.6z" />
      <path fill="#EA4335" d="M24 10.4c4 0 6.8 1.8 8.4 3.2l6.1-6C34.9 4.1 29.9 2 24 2 15.4 2 8.1 6.9 4.3 14.4l7.1 5.5C13.3 14.6 18.2 10.4 24 10.4z" />
    </svg>
  );
}

/** 密码强度 0-4 */
function scorePassword(pw: string) {
  let s = 0;
  if (pw.length >= 8) s++;
  if (pw.length >= 12) s++;
  if (/[a-z]/.test(pw) && /[A-Z]/.test(pw)) s++;
  if (/\d/.test(pw) && /[^\w\s]/.test(pw)) s++;
  return Math.min(s, 4);
}

export default function RegisterPage() {
  const router = useRouter();
  const { register } = useAuthStore();
  const { t, lang, toggle } = useI18n();
  const { theme, setTheme } = useTheme();

  const [form, setForm] = useState({ email: "", nickname: "", password: "", confirm: "", inviteCode: "" });
  const [showPw, setShowPw] = useState(false);
  const [agree, setAgree] = useState(true);
  const [loading, setLoading] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [error, setError] = useState("");
  const [captcha, setCaptcha] = useState("");
  const [captchaInput, setCaptchaInput] = useState("");

  useEffect(() => setMounted(true), []);

  function update(key: keyof typeof form, value: string) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    if (form.password.length < 8) {
      setError(lang === "zh" ? t("密码至少 8 位") : "Password must be at least 8 characters");
      return;
    }
    if (form.password !== form.confirm) {
      setError(lang === "zh" ? t("两次输入的密码不一致") : "Passwords do not match");
      return;
    }
    if (captchaInput.trim().toUpperCase() !== captcha.toUpperCase()) {
      setError(lang === "zh" ? "验证码不正确，请重新输入" : "Incorrect verification code.");
      setCaptchaInput("");
      setCaptcha("");
      return;
    }
    if (!agree) {
      setError(lang === "zh" ? t("请先同意服务条款") : "Please accept the terms first");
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
      setError(err instanceof Error ? err.message : lang === "zh" ? t("注册失败") : "Sign up failed");
    } finally {
      setLoading(false);
    }
  }

  const score = scorePassword(form.password);
  const meterColor = ["var(--border)", "var(--red)", "var(--orange)", "var(--yellow)", "var(--green)"];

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
            {lang === "zh" ? "三分钟接入" : "ONBOARD IN 3 MIN"}
          </span>
          <h2>
            {lang === "zh" ? (
              <>
                <span>注册即得 $1</span>
                <em>不用绑卡就能跑通</em>
              </>
            ) : (
              <>
                <span>Get $1 on signup</span>
                <em>no card required</em>
              </>
            )}
          </h2>
          <p>
            {lang === "zh"
              ? "一个控制台管理全部模型与密钥，用量按 token 结算，随时导出账单。"
              : "One console for every model and key — token-level billing, exportable invoices."}
          </p>

          <div className="auth-stats">
            <div>
              <b>$1</b>
              <span>{lang === "zh" ? "赠送额度" : "Free credit"}</span>
            </div>
            <div>
              <b>3<em>min</em></b>
              <span>{lang === "zh" ? "接入耗时" : "Setup"}</span>
            </div>
            <div>
              <b>0</b>
              <span>{lang === "zh" ? "绑卡要求" : "Card needed"}</span>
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
            {lang === "zh" ? "创建账户" : "CREATE ACCOUNT"}
          </span>
          <h1 className="auth-title">{t("auth.register.title")}</h1>
          <p className="auth-sub">{t("auth.register.subtitle")}</p>

          <form onSubmit={submit}>
            <div style={{ marginBottom: 13 }}>
              <label className="label">{t("auth.register.email")}</label>
              <div className="field">
                <span className="field-icon"><Mail size={15} /></span>
                <input
                  className="input"
                  type="email"
                  value={form.email}
                  onChange={(e) => update("email", e.target.value)}
                  placeholder="you@example.com"
                  style={{ height: 44 }}
                  required
                />
              </div>
            </div>

            <div style={{ marginBottom: 13 }}>
              <label className="label">{t("auth.register.nicknameOptional")}</label>
              <div className="field">
                <span className="field-icon"><UserIcon size={15} /></span>
                <input
                  className="input"
                  value={form.nickname}
                  onChange={(e) => update("nickname", e.target.value)}
                  placeholder={lang === "zh" ? t("怎么称呼你") : "What should we call you"}
                  style={{ height: 44 }}
                />
              </div>
            </div>

            <div style={{ marginBottom: 13 }}>
              <label className="label">{t("auth.register.password")}</label>
              <div className="field">
                <span className="field-icon"><Lock size={15} /></span>
                <input
                  className="input"
                  type={showPw ? "text" : "password"}
                  value={form.password}
                  onChange={(e) => update("password", e.target.value)}
                  placeholder={t("auth.register.passwordHint")}
                  style={{ height: 44, paddingRight: 44 }}
                  required
                />
                <span className="field-suffix">
                  <button
                    type="button"
                    className="btn btn-sm btn-icon btn-ghost"
                    onClick={() => setShowPw((v) => !v)}
                    aria-label={showPw ? t("隐藏密码") : t("显示密码")}
                  >
                    {showPw ? <EyeOff size={15} /> : <Eye size={15} />}
                  </button>
                </span>
              </div>
              {form.password ? (
                <div className="pw-meter">
                  {[0, 1, 2, 3].map((i) => (
                    <span key={i} style={{ background: i < score ? meterColor[score] : "var(--border)" }} />
                  ))}
                </div>
              ) : null}
            </div>

            <div style={{ marginBottom: 13 }}>
              <label className="label">{lang === "zh" ? t("确认密码") : "Confirm password"}</label>
              <div className="field">
                <span className="field-icon"><Lock size={15} /></span>
                <input
                  className="input"
                  type={showPw ? "text" : "password"}
                  value={form.confirm}
                  onChange={(e) => update("confirm", e.target.value)}
                  placeholder={lang === "zh" ? t("再输入一次") : "Repeat password"}
                  style={{ height: 44, paddingRight: 44 }}
                  required
                />
                <span className="field-suffix">
                  {form.confirm && form.confirm === form.password ? (
                    <span style={{ color: "var(--green)", display: "flex", paddingRight: 10 }}>
                      <Check size={15} />
                    </span>
                  ) : null}
                </span>
              </div>
            </div>

            <div style={{ marginBottom: 6 }}>
              <label className="label">{t("auth.register.inviteCode")}</label>
              <input
                className="input mono"
                value={form.inviteCode}
                onChange={(e) => update("inviteCode", e.target.value)}
                placeholder="ABC123"
                style={{ height: 42, width: "100%" }}
              />
            </div>

            <label
              className="row"
              style={{
                gap: 7,
                fontSize: 12.5,
                color: "var(--muted)",
                cursor: "pointer",
                margin: "14px 0 18px",
                alignItems: "flex-start",
              }}
            >
              <input
                type="checkbox"
                checked={agree}
                onChange={(e) => setAgree(e.target.checked)}
                style={{ accentColor: "var(--primary-2)", width: 14, height: 14, marginTop: 2 }}
              />
              <span>
                {t("auth.register.agree")}{" "}
                <Link href="/docs" style={{ color: "var(--primary-text)" }}>{t("auth.register.terms")}</Link>{" "}
                {t("auth.register.and")}{" "}
                <Link href="/docs" style={{ color: "var(--primary-text)" }}>{t("auth.register.privacy")}</Link>
              </span>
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

            <div style={{ marginBottom: 18 }}>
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

            <button className="auth-submit" type="submit" disabled={loading}>
              {loading ? t("auth.register.submitting") : t("auth.register.submit")}
            </button>
          </form>

          <div className="auth-alt">{t("auth.login.or")}</div>

          <button
            className="auth-oauth"
            type="button"
            onClick={() => (window.location.href = `${API_BASE}/api/auth/oauth/google/start?mode=register`)}
          >
            <GoogleMark />
            {t("auth.login.google")}
          </button>

          <div className="auth-foot">
            {t("auth.register.hasAccount")}
            <Link href="/login">{t("auth.register.signIn")} →</Link>
          </div>
        </div>
      </main>
    </div>
  );
}
