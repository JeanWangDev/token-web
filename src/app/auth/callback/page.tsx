"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, ShieldAlert } from "lucide-react";
import { setToken } from "@/utils/auth-cookie";
import { useAuthStore } from "@/stores/use-auth-store";
import { useI18n } from "@/lib/i18n";

/** 第三方登录回调落地点：拿到后端签发的 JWT → 写入本地 → 进控制台 */
export default function AuthCallbackPage() {
  const router = useRouter();
  const { hydrate } = useAuthStore();
  const { lang } = useI18n();
  const [error, setError] = useState("");

  useEffect(() => {
    const token = new URLSearchParams(window.location.search).get("token");
    if (!token) {
      setError(lang === "zh" ? "缺少登录凭证，请重新登录" : "Missing credentials, please sign in again");
      return;
    }
    try {
      setToken(token);
      hydrate()
        .then(() => router.replace("/dashboard"))
        .catch(() => router.replace("/dashboard"));
    } catch {
      setError(lang === "zh" ? "写入登录状态失败" : "Failed to persist session");
    }
  }, [router, hydrate, lang]);

  return (
    <div style={{ minHeight: "100vh", display: "grid", placeItems: "center", background: "var(--bg)", padding: 24 }}>
      <div className="card" style={{ padding: 32, maxWidth: 380, width: "100%", textAlign: "center" }}>
        {error ? (
          <>
            <div
              style={{
                width: 44, height: 44, borderRadius: 13, margin: "0 auto 14px",
                display: "grid", placeItems: "center",
                background: "var(--red-soft)", color: "var(--red)",
              }}
            >
              <ShieldAlert size={20} />
            </div>
            <div style={{ fontSize: 15, fontWeight: 650, marginBottom: 6 }}>
              {lang === "zh" ? "登录未完成" : "Sign-in incomplete"}
            </div>
            <div style={{ fontSize: 13, color: "var(--muted)", marginBottom: 18 }}>{error}</div>
            <a href="/login" className="btn btn-primary btn-block">
              {lang === "zh" ? "返回登录" : "Back to sign in"}
            </a>
          </>
        ) : (
          <>
            <Loader2 size={22} className="spin" style={{ color: "var(--primary-2)", margin: "0 auto 12px" }} />
            <div style={{ fontSize: 14, fontWeight: 600 }}>
              {lang === "zh" ? "正在登录…" : "Signing you in…"}
            </div>
            <div style={{ fontSize: 12.5, color: "var(--muted)", marginTop: 5 }}>
              {lang === "zh" ? "正在跳转到控制台" : "Redirecting to dashboard"}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
