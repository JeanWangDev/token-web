"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { useTheme } from "next-themes";
import {
  BookOpen,
  Building2,
  Check,
  ChevronDown,
  CreditCard,
  Gauge,
  Gift,
  Globe,
  Image as ImageIcon,
  KeyRound,
  Layers,
  LineChart,
  LogOut,
  Menu,
  Moon,
  Palette,
  ReceiptText,
  RotateCcw,
  Sun,
  Ticket,
  User2,
  Wallet,
  X,
} from "lucide-react";
import { BRAND_NAME, BRAND_SUFFIX } from "@/config/env";
import { useAuthStore } from "@/stores/use-auth-store";
import { useUiStore, SKINS } from "@/stores/use-ui-store";
import { useI18n, type Lang } from "@/lib/i18n";
import { usd } from "@/utils/format";
import { Logo } from "@/components/brand";

/** 主导航：只放最常用的 5 项，其余收进 More */
const PRIMARY = [
  { href: "/dashboard", key: "nav.dashboard", icon: Gauge },
  { href: "/models", key: "nav.models", icon: Layers },
  { href: "/keys", key: "nav.keys", icon: KeyRound },
  { href: "/usage", key: "nav.usage", icon: LineChart },
  { href: "/billing", key: "nav.billing", icon: Wallet },
];

const SECONDARY = [
  { href: "/image", key: "nav.image", icon: ImageIcon },
  { href: "/orders", key: "nav.orders", icon: Ticket },
  { href: "/redeem", key: "nav.redeem", icon: Gift },
  { href: "/referral", key: "nav.referral", icon: Gift },
  { href: "/invoices", key: "nav.invoices", icon: ReceiptText },
  { href: "/refund", key: "nav.refund", icon: RotateCcw },
  { href: "/profile", key: "nav.profile", icon: User2 },
  { href: "/docs", key: "nav.docs", icon: BookOpen },
  { href: "/enterprise", key: "nav.enterprise", icon: Building2 },
];

/* ── 轻量下拉（portal 渲染，避开 backdrop-filter 裁剪） ── */
function Dropdown({
  trigger,
  children,
  align = "right",
  width = 200,
}: {
  trigger: (open: boolean) => ReactNode;
  children: (close: () => void) => ReactNode;
  align?: "left" | "right";
  width?: number;
}) {
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState<{ top: number; left: number }>({ top: 0, left: 0 });
  const ref = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  function place() {
    const el = ref.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const left = align === "right" ? r.right - width : r.left;
    setPos({
      top: Math.min(r.bottom + 8, window.innerHeight - 40),
      left: Math.max(8, Math.min(left, window.innerWidth - width - 8)),
    });
  }

  useEffect(() => {
    if (!open) return;
    place();
    function onDoc(e: MouseEvent) {
      const t = e.target as Node;
      if (ref.current && ref.current.contains(t)) return;
      if (panelRef.current && panelRef.current.contains(t)) return;
      setOpen(false);
    }
    function onEsc(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    window.addEventListener("resize", place);
    window.addEventListener("scroll", place, true);
    document.addEventListener("mousedown", onDoc);
    document.addEventListener("keydown", onEsc);
    return () => {
      window.removeEventListener("resize", place);
      window.removeEventListener("scroll", place, true);
      document.removeEventListener("mousedown", onDoc);
      document.removeEventListener("keydown", onEsc);
    };
  }, [open, align, width]);

  return (
    <div ref={ref} style={{ position: "relative" }}>
      <div onClick={() => setOpen((v) => !v)}>{trigger(open)}</div>
      {open && typeof document !== "undefined"
        ? createPortal(
            <div
              ref={panelRef}
              className="popover"
              style={{ position: "fixed", top: pos.top, left: pos.left, width, zIndex: 9999 }}
            >
              {children(() => setOpen(false))}
            </div>,
            document.body
          )
        : null}
    </div>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const path = usePathname();
  const router = useRouter();
  const { user, hydrated, hydrate, logout } = useAuthStore();
  const { theme, setTheme } = useTheme();
  const { skin, setSkin } = useUiStore();
  const { t, lang, setLang } = useI18n();

  const [mounted, setMounted] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    setMounted(true);
    hydrate();
  }, [hydrate]);

  useEffect(() => {
    if (hydrated && !user) router.replace("/login");
  }, [hydrated, user, router]);

  useEffect(() => setMobileOpen(false), [path]);

  if (!hydrated) {
    return (
      <div style={{ minHeight: "100vh", display: "grid", placeItems: "center", background: "var(--bg)" }}>
        <div className="row" style={{ color: "var(--muted)", fontSize: 13 }}>
          <span className="live-dot" /> {t("common.loading")}
        </div>
      </div>
    );
  }

  const initial = (user?.nickname || user?.email || "U").trim().charAt(0).toUpperCase();
  const isDark = mounted && theme === "dark";
  const isActive = (href: string) => path === href || path.startsWith(`${href}/`);

  return (
    <div style={{ minHeight: "100vh", background: "var(--bg)", display: "flex", flexDirection: "column" }}>
      <div
        aria-hidden
        style={{ position: "fixed", inset: 0, zIndex: 0, pointerEvents: "none", backgroundImage: "var(--mesh)" }}
      />

      {/* ═══ 顶栏 ═══ */}
      <header className="shell-head" style={{ position: "sticky", zIndex: 100 }}>
        <Link href="/dashboard" className="shell-brand" aria-label={BRAND_NAME}>
          <Logo size={30} />
          <span className="brand-name">
            <span style={{ fontSize: 15, fontWeight: 730, letterSpacing: "-0.03em" }}>{BRAND_NAME}</span>
            <span style={{ fontSize: 9, letterSpacing: "0.16em", color: "var(--muted2)", textTransform: "uppercase" }}>
              {BRAND_SUFFIX}
            </span>
          </span>
        </Link>

        <button
          className="btn btn-sm btn-icon btn-ghost mobile-only"
          onClick={() => setMobileOpen(true)}
          aria-label="menu"
        >
          <Menu size={17} />
        </button>

        <div className="shell-actions" style={{ marginLeft: "auto" }}>
          {/* 余额 */}
          <Link
            href="/billing"
            className="row num hide-sm"
            style={{
              gap: 5,
              height: 30,
              padding: "0 11px",
              borderRadius: 999,
              background: "var(--primary-soft)",
              color: "var(--primary-text)",
              fontSize: 12.5,
              fontWeight: 640,
            }}
          >
            <CreditCard size={13.5} /> {usd(user?.balance ?? 0, 2)}
          </Link>

          {/* 语言 */}
          <Dropdown
            width={168}
            trigger={() => (
              <button className="btn btn-sm btn-ghost btn-icon" title={t("top.language")}>
                <Globe size={15} />
              </button>
            )}
          >
            {(close) => (
              <>
                {(["zh", "en"] as Lang[]).map((l) => (
                  <button
                    key={l}
                    className="popover-item"
                    data-active={lang === l}
                    onClick={() => {
                      setLang(l);
                      close();
                    }}
                  >
                    <Globe size={14} />
                    <span>{l === "zh" ? "简体中文" : "English"}</span>
                    {lang === l ? <Check size={14} style={{ marginLeft: "auto" }} /> : null}
                  </button>
                ))}
              </>
            )}
          </Dropdown>

          {/* 皮肤 */}
          <Dropdown
            width={186}
            trigger={() => (
              <button className="btn btn-sm btn-ghost btn-icon" title={t("top.skin")}>
                <Palette size={15} />
              </button>
            )}
          >
            {(close) => (
              <>
                <div style={{ padding: "6px 10px 4px", fontSize: 11, color: "var(--muted2)", fontWeight: 560 }}>
                  {t("top.skin")}
                </div>
                {SKINS.map((s) => (
                  <button
                    key={s.code}
                    className="popover-item"
                    data-active={skin === s.code}
                    onClick={() => {
                      setSkin(s.code);
                      close();
                    }}
                  >
                    <span
                      style={{
                        width: 13,
                        height: 13,
                        borderRadius: 4,
                        background: s.hex,
                        flexShrink: 0,
                        boxShadow: "inset 0 0 0 1px rgba(0,0,0,.08)",
                      }}
                    />
                    <span>{lang === "zh" ? s.zh : s.en}</span>
                    {skin === s.code ? <Check size={14} style={{ marginLeft: "auto" }} /> : null}
                  </button>
                ))}
              </>
            )}
          </Dropdown>

          {/* 主题 */}
          <button
            className="btn btn-sm btn-ghost btn-icon"
            onClick={() => setTheme(isDark ? "light" : "dark")}
            title={t("top.theme")}
          >
            {isDark ? <Sun size={15} /> : <Moon size={15} />}
          </button>

          {/* 用户 */}
          <Dropdown
            width={218}
            trigger={() => (
              <button className="btn btn-sm btn-ghost" style={{ gap: 0, padding: 3, height: 34 }}>
                <span
                  style={{
                    width: 29,
                    height: 29,
                    borderRadius: "50%",
                    background: "linear-gradient(135deg, var(--primary-2), var(--primary))",
                    color: "#fff",
                    display: "grid",
                    placeItems: "center",
                    fontSize: 12,
                    fontWeight: 700,
                  }}
                >
                  {initial}
                </span>
              </button>
            )}
          >
            {(close) => (
              <>
                <div style={{ padding: "8px 10px 6px" }}>
                  <div style={{ fontSize: 12.8, fontWeight: 620, color: "var(--fg)" }}>
                    {user?.nickname || t("top.user")}
                  </div>
                  <div style={{ fontSize: 11, color: "var(--muted2)", overflow: "hidden", textOverflow: "ellipsis" }}>
                    {user?.email}
                  </div>
                </div>
                <hr className="hr" style={{ margin: "4px 4px" }} />
                <Link href="/profile" className="popover-item" onClick={close}>
                  <User2 size={14} /> {t("nav.profile")}
                </Link>
                <Link href="/keys" className="popover-item" onClick={close}>
                  <KeyRound size={14} /> {t("nav.keys")}
                </Link>
                <Link href="/billing" className="popover-item" onClick={close}>
                  <Wallet size={14} /> {t("nav.billing")}
                </Link>
                <hr className="hr" style={{ margin: "5px 4px" }} />
                <button
                  className="popover-item"
                  style={{ color: "var(--red)" }}
                  onClick={() => {
                    close();
                    logout();
                  }}
                >
                  <LogOut size={14} /> {t("nav.logout")}
                </button>
              </>
            )}
          </Dropdown>
        </div>
      </header>

      <div className="tabs-bar" style={{ position: "sticky", top: 66, zIndex: 90 }}>
        <nav className="page-tabs" aria-label="all modules">
          {[...PRIMARY, ...SECONDARY].map(({ href, key, icon: Icon }) => (
            <Link key={`tab-${href}-${key}`} href={href} className="page-tab" data-active={isActive(href)}>
              <Icon size={13.5} strokeWidth={1.9} />
              {t(key)}
            </Link>
          ))}
        </nav>
      </div>

      <main className="shell-main" style={{ position: "relative", zIndex: 1 }}>
        <div className="fade-in">{children}</div>
      </main>

      {/* 移动端抽屉 */}
      {mobileOpen ? (
        <>
          <div
            onClick={() => setMobileOpen(false)}
            style={{ position: "fixed", inset: 0, background: "rgba(8,11,17,.45)", zIndex: 60, backdropFilter: "blur(3px)" }}
          />
          <div
            className="mobile-drawer"
            style={{
              position: "fixed",
              inset: "0 auto 0 0",
              width: 258,
              zIndex: 70,
              background: "var(--card)",
              padding: 14,
              overflowY: "auto",
              boxShadow: "var(--shadow-lg)",
            }}
          >
            <div className="between" style={{ marginBottom: 14, padding: "0 4px" }}>
              <div className="row" style={{ gap: 8 }}>
                <Logo size={28} />
                <span style={{ fontWeight: 720, fontSize: 14 }}>{BRAND_NAME}</span>
              </div>
              <button className="btn btn-sm btn-icon btn-ghost" onClick={() => setMobileOpen(false)}>
                <X size={15} />
              </button>
            </div>
            {[...PRIMARY, ...SECONDARY].map(({ href, key, icon: Icon }) => (
              <Link
                key={key}
                href={href}
                className="row"
                data-active={isActive(href)}
                style={{
                  padding: "9px 10px",
                  borderRadius: 9,
                  fontSize: 13.2,
                  color: isActive(href) ? "var(--primary-text)" : "var(--muted)",
                  background: isActive(href) ? "var(--primary-soft)" : "transparent",
                }}
              >
                <Icon size={16} /> {t(key)}
              </Link>
            ))}
          </div>
        </>
      ) : null}

      <style>{`
        .mobile-only { display: none; }
        @media (max-width: 900px) {
          .hide-sm { display: none !important; }
        }
        @media (max-width: 620px) {
          .brand-name { display: none; }
        }
        @media (max-width: 720px) {
          .mobile-only { display: inline-flex; }
        }
        @media (max-width: 560px) {
          .shell-actions > *:nth-child(2),
          .shell-actions > *:nth-child(3) { display: none !important; }
        }
      `}</style>
    </div>
  );
}
