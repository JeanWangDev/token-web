"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { useTheme } from "next-themes";
import {
  Activity,
  BarChart3,
  BookOpen,
  Building2,
  ChevronDown,
  Gift,
  Gauge,
  Globe,
  Headset,
  KeyRound,
  Layers,
  Menu,
  Moon,
  Palette,
  PanelLeftClose,
  PanelLeftOpen,
  ReceiptText,
  RotateCcw,
  Sun,
  Ticket,
  User2,
  Wallet,
  X,
} from "lucide-react";
import { BRAND_NAME } from "@/config/env";
import { useAuthStore } from "@/stores/use-auth-store";
import { usd } from "@/utils/format";

const NAV = [
  { href: "/dashboard", label: "仪表盘", icon: Gauge },
  { href: "/keys", label: "API 密钥", icon: KeyRound },
  { href: "/image", label: "AI 绘画", icon: Palette },
  { href: "/usage", label: "使用记录", icon: BarChart3 },
  { href: "/invoices", label: "我的发票", icon: ReceiptText },
  { href: "/refund", label: "申请退款", icon: RotateCcw },
  { href: "/orders", label: "我的订单", icon: Ticket },
  { href: "/redeem", label: "兑换", icon: Gift },
  { href: "/referral", label: "邀请有礼", icon: Gift },
  { href: "/profile", label: "个人资料", icon: User2 },
];

const TOP = [
  { href: "/docs", label: "客服", icon: Headset },
  { href: "/docs", label: "站点检测", icon: Activity },
  { href: "/image", label: "AI 绘画", icon: Palette },
  { href: "/models", label: "模型广场", icon: Layers },
  { href: "/billing", label: "充值", icon: Wallet },
  { href: "/docs", label: "教程", icon: BookOpen },
  { href: "/enterprise", label: "企业合作", icon: Building2 },
];

export function AppShell({ children }: { children: ReactNode }) {
  const path = usePathname();
  const router = useRouter();
  const { user, hydrated, hydrate } = useAuthStore();
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    setMounted(true);
    hydrate();
    const saved = localStorage.getItem("app.sidebar.collapsed");
    if (saved === null) setCollapsed(window.innerWidth < 1180);
    else setCollapsed(saved === "1");
  }, [hydrate]);

  useEffect(() => {
    if (hydrated && !user) router.replace("/login");
  }, [hydrated, user, router]);

  useEffect(() => setMobileOpen(false), [path]);

  const toggleCollapsed = () => {
    const next = !collapsed;
    setCollapsed(next);
    localStorage.setItem("app.sidebar.collapsed", next ? "1" : "0");
  };

  if (!hydrated) {
    return (
      <div style={{ minHeight: "100vh", display: "grid", placeItems: "center", background: "var(--bg)" }}>
        <div className="row" style={{ color: "var(--muted)", fontSize: 13 }}>
          <span className="live-dot" /> 正在加载控制台…
        </div>
      </div>
    );
  }

  const initial = (user?.nickname || user?.email || "U").trim().charAt(0).toUpperCase();

  return (
    <div style={{ minHeight: "100vh", background: "var(--bg)" }}>
      <div
        aria-hidden
        style={{ position: "fixed", inset: 0, zIndex: 0, pointerEvents: "none", backgroundImage: "var(--mesh)" }}
      />

      {mobileOpen ? (
        <div
          onClick={() => setMobileOpen(false)}
          style={{ position: "fixed", inset: 0, background: "rgba(17,24,39,.32)", zIndex: 60, backdropFilter: "blur(2px)" }}
        />
      ) : null}

      <div style={{ display: "flex", position: "relative", zIndex: 1 }}>
        <aside
          className="app-sidebar"
          style={{
            width: collapsed ? 76 : 216,
            flexShrink: 0,
            height: "100vh",
            position: "sticky",
            top: 0,
            background: "var(--sidebar)",
            borderRight: "1px solid var(--border)",
            display: "flex",
            flexDirection: "column",
            transition: "width .18s ease",
          }}
        >
          <div
            className="row"
            style={{ gap: 10, padding: collapsed ? "18px 0" : "18px 16px", justifyContent: collapsed ? "center" : "flex-start" }}
          >
            <Link href="/dashboard" className="row" style={{ gap: 9, overflow: "hidden" }}>
              <span
                style={{
                  width: 34,
                  height: 34,
                  flexShrink: 0,
                  borderRadius: 10,
                  background: "linear-gradient(135deg, #2dd4bf, #0d9488)",
                  display: "grid",
                  placeItems: "center",
                  color: "#fff",
                  fontSize: 15,
                  fontWeight: 800,
                  boxShadow: "0 6px 14px -8px rgba(13,148,136,.8)",
                }}
              >
                星
              </span>
              {collapsed ? null : (
                <span style={{ display: "flex", flexDirection: "column", lineHeight: 1.1 }}>
                  <span style={{ fontWeight: 750, fontSize: 15.5, letterSpacing: "-0.02em" }}>{BRAND_NAME}</span>
                  <span style={{ fontSize: 10.5, color: "var(--muted)", marginTop: 2 }}>AI 模型网关</span>
                </span>
              )}
            </Link>
          </div>

          <nav style={{ flex: 1, overflowY: "auto", padding: collapsed ? "6px 10px" : "6px 12px" }}>
            {NAV.map(({ href, label, icon: Icon }) => {
              const active = path === href || path.startsWith(`${href}/`);
              return (
                <Link
                  key={href + label}
                  href={href}
                  title={collapsed ? label : undefined}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 11,
                    justifyContent: collapsed ? "center" : "flex-start",
                    padding: collapsed ? "10px 0" : "9.5px 12px",
                    marginBottom: 3,
                    borderRadius: 10,
                    fontSize: 13.5,
                    fontWeight: active ? 600 : 450,
                    color: active ? "var(--primary-text)" : "var(--muted)",
                    background: active ? "var(--primary-soft)" : "transparent",
                    transition: "background .14s, color .14s",
                  }}
                >
                  <Icon size={17} strokeWidth={active ? 2.2 : 1.9} style={{ flexShrink: 0 }} />
                  {collapsed ? null : <span>{label}</span>}
                </Link>
              );
            })}
          </nav>

          <div style={{ padding: 12, borderTop: "1px solid var(--border-soft)", display: "flex", flexDirection: "column", gap: 6 }}>
            <button
              className="btn btn-sm"
              style={{ justifyContent: collapsed ? "center" : "flex-start", padding: collapsed ? 0 : "0 10px" }}
              onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
            >
              {mounted && theme === "dark" ? <Sun size={15} /> : <Moon size={15} />}
              {collapsed ? null : <span>{mounted && theme === "dark" ? "浅色模式" : "深色模式"}</span>}
            </button>
            <button
              className="btn btn-sm"
              style={{ justifyContent: collapsed ? "center" : "flex-start", padding: collapsed ? 0 : "0 10px" }}
              onClick={toggleCollapsed}
            >
              {collapsed ? <PanelLeftOpen size={15} /> : <PanelLeftClose size={15} />}
              {collapsed ? null : <span>收起</span>}
            </button>
          </div>
        </aside>

        <div style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column" }}>
          <header
            style={{
              height: 64,
              position: "sticky",
              top: 0,
              zIndex: 40,
              display: "flex",
              alignItems: "center",
              gap: 10,
              padding: "0 22px",
              background: "var(--header)",
              backdropFilter: "blur(12px)",
              borderBottom: "1px solid var(--border)",
            }}
          >
            <button className="btn btn-sm btn-icon" onClick={() => setMobileOpen(true)} aria-label="菜单" style={{ marginRight: 2 }}>
              <Menu size={16} />
            </button>

            <div style={{ flex: 1 }} />

            <div className="top-shortcuts" style={{ display: "flex", alignItems: "center", gap: 2 }}>
              {TOP.map(({ href, label, icon: Icon }) => (
                <Link
                  key={label}
                  href={href}
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    gap: 2,
                    padding: "6px 8px",
                    borderRadius: 8,
                    color: "var(--muted)",
                    fontSize: 10.5,
                  }}
                >
                  <Icon size={16} />
                  <span>{label}</span>
                </Link>
              ))}
            </div>

            <button
              className="btn btn-sm"
              style={{ gap: 5, height: 32, border: "none", background: "transparent", color: "var(--muted)" }}
              title="切换语言"
            >
              <Globe size={15} /> ZH
            </button>

            <Link
              href="/billing"
              className="row"
              style={{
                gap: 6,
                height: 32,
                padding: "0 12px",
                borderRadius: 999,
                background: "var(--primary-soft)",
                color: "var(--primary-text)",
                fontSize: 13,
                fontWeight: 650,
              }}
            >
              <Wallet size={14} /> {usd(user?.balance ?? 0, 2)}
            </Link>

            <Link href="/profile" className="row" style={{ gap: 8, paddingLeft: 6 }}>
              <span
                style={{
                  width: 30,
                  height: 30,
                  borderRadius: "50%",
                  background: "linear-gradient(135deg, #2dd4bf, #0d9488)",
                  color: "#fff",
                  display: "grid",
                  placeItems: "center",
                  fontSize: 12.5,
                  fontWeight: 700,
                }}
              >
                {initial}
              </span>
              <span className="hide-sm" style={{ display: "flex", flexDirection: "column", lineHeight: 1.15 }}>
                <span style={{ fontSize: 12.5, fontWeight: 600, color: "var(--fg)" }}>{user?.nickname || "用户"}</span>
                <span style={{ fontSize: 10.5, color: "var(--muted2)" }}>{user?.email}</span>
              </span>
              <ChevronDown size={13} style={{ color: "var(--muted2)" }} className="hide-sm" />
            </Link>
          </header>

          <main style={{ padding: "24px 22px 48px", maxWidth: 1320, width: "100%", margin: "0 auto", flex: 1 }}>
            <div>{children}</div>
          </main>
        </div>
      </div>

      {mobileOpen ? (
        <div
          className="mobile-drawer"
          style={{ position: "fixed", inset: "0 auto 0 0", width: 240, zIndex: 70, background: "var(--sidebar)", padding: 16, overflowY: "auto" }}
        >
          <div className="between" style={{ marginBottom: 12 }}>
            <span style={{ fontWeight: 700 }}>{BRAND_NAME}</span>
            <button className="btn btn-sm btn-icon" onClick={() => setMobileOpen(false)}>
              <X size={15} />
            </button>
          </div>
          {NAV.map(({ href, label, icon: Icon }) => (
            <Link
              key={label}
              href={href}
              className="row"
              style={{ padding: "9px 10px", borderRadius: 9, color: "var(--muted)", fontSize: 13.5 }}
            >
              <Icon size={16} /> {label}
            </Link>
          ))}
        </div>
      ) : null}

      <style>{`
        @media (max-width: 900px) { .top-shortcuts { display: none !important; } }
        @media (max-width: 860px) { .hide-sm { display: none !important; } }
        @media (max-width: 820px) { .app-sidebar { display: none !important; } }
      `}</style>
    </div>
  );
}
