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
  MessageSquare,
  Moon,
  Palette,
  PanelLeft,
  Plug,
  ReceiptText,
  RotateCcw,
  Sun,
  Ticket,
  User2,
  Wallet,
  X,
} from "lucide-react";
import { APP_ENV, BRAND_NAME, BRAND_SUFFIX, CONSOLE_ORIGIN, ENV_LABEL } from "@/config/env";
import { useAuthStore } from "@/stores/use-auth-store";
import { useUiStore, SKINS } from "@/stores/use-ui-store";
import { useI18n, type Lang } from "@/lib/i18n";
import { usd } from "@/utils/format";
import { Logo } from "@/components/brand";

/** 侧边导航：按业务分组，全部平铺可见 */
const NAV_GROUPS: {
  title: string;
  adminOnly?: boolean;
  items: { href: string; key: string; icon: typeof Gauge }[] }[] = [
  {
    title: "nav.group.overview",
    items: [{ href: "/dashboard", key: "nav.dashboard", icon: Gauge }],
  },
  {
    title: "nav.group.models",
    items: [
      { href: "/chat", key: "nav.chat", icon: MessageSquare },
      { href: "/models", key: "nav.models", icon: Layers },
      { href: "/keys", key: "nav.keys", icon: KeyRound },
      { href: "/usage", key: "nav.usage", icon: LineChart },
      { href: "/image", key: "nav.image", icon: ImageIcon },
    ],
  },
  {
    title: "nav.group.billing",
    items: [
      { href: "/billing", key: "nav.billing", icon: Wallet },
      { href: "/orders", key: "nav.orders", icon: Ticket },
      { href: "/redeem", key: "nav.redeem", icon: Gift },
      { href: "/invoices", key: "nav.invoices", icon: ReceiptText },
      { href: "/refund", key: "nav.refund", icon: RotateCcw },
      { href: "/referral", key: "nav.referral", icon: Gift },
    ],
  },
  {
    title: "nav.group.account",
    items: [
      { href: "/profile", key: "nav.profile", icon: User2 },
      { href: "/enterprise", key: "nav.enterprise", icon: Building2 },
    ],
  },
  {
    title: "nav.group.help",
    items: [{ href: "/docs", key: "nav.docs", icon: BookOpen }],
  },
  {
    // 只有 admin 能看到：上游渠道与密钥管理
    title: "nav.group.admin",
    adminOnly: true,
    items: [
      { href: "/admin-orders", key: "nav.adminOrders", icon: ReceiptText },
      { href: "/channels", key: "nav.channels", icon: Plug },
    ],
  },
];

const NAV_FLAT = NAV_GROUPS.flatMap((g) => g.items);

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
  const [drawer, setDrawer] = useState(false);
  const [collapsed, setCollapsed] = useState(false);

  useEffect(() => {
    setMounted(true);
    hydrate();
    try {
      setCollapsed(localStorage.getItem("app.nav.collapsed") === "1");
    } catch {
      /* ignore */
    }
  }, [hydrate]);

  useEffect(() => {
    if (hydrated && !user) router.replace("/login");
  }, [hydrated, user, router]);

  useEffect(() => setDrawer(false), [path]);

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
  const navGroups = NAV_GROUPS.filter((g) => !g.adminOnly || user?.role === "admin");
  const navFlat = navGroups.flatMap((g) => g.items);
  const current = navFlat.find((n) => isActive(n.href));

  function toggleCollapsed() {
    const next = !collapsed;
    setCollapsed(next);
    try {
      localStorage.setItem("app.nav.collapsed", next ? "1" : "0");
    } catch {
      /* ignore */
    }
  }

  const navList = (
    <nav className="side-nav">
      {navGroups.map((group) => (
        <div className="side-group" key={group.title}>
          <div className="side-group-title">{t(group.title)}</div>
          {group.items.map(({ href, key, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              className="side-item"
              data-active={isActive(href)}
              title={t(key)}
              onClick={() => setDrawer(false)}
            >
              <Icon size={16.5} strokeWidth={1.85} className="side-ico" />
              <span className="side-label">{t(key)}</span>
            </Link>
          ))}
        </div>
      ))}
    </nav>
  );

  return (
    <div className="app-frame" data-collapsed={collapsed ? "1" : "0"}>
      <div
        aria-hidden
        style={{ position: "fixed", inset: 0, zIndex: 0, pointerEvents: "none", backgroundImage: "var(--mesh)" }}
      />

      {/* ═══ 左侧导航 ═══ */}
      <aside className="sidenav">
        <Link href="/dashboard" className="side-brand" aria-label={BRAND_NAME}>
          <Logo size={28} />
          <span className="side-brand-text">
            <span className="side-brand-name">
              {BRAND_NAME}
              {ENV_LABEL[APP_ENV] ? (
                <span className="env-badge" title={`${APP_ENV} · ${CONSOLE_ORIGIN}`}>
                  {ENV_LABEL[APP_ENV]}
                </span>
              ) : null}
            </span>
            <span className="side-brand-sub">{BRAND_SUFFIX}</span>
          </span>
        </Link>

        {navList}

        <div className="side-foot">
          <Link href="/billing" className="side-balance" title={t("nav.billing")}>
            <CreditCard size={15} strokeWidth={1.9} className="side-ico" />
            <span className="side-label num">{usd(user?.balance ?? 0, 2)}</span>
          </Link>
          <button className="side-collapse" onClick={toggleCollapsed} title={t("nav.collapse")} aria-label="collapse">
            <PanelLeft size={15} strokeWidth={1.9} />
            <span className="side-label">{t("nav.collapse")}</span>
          </button>
        </div>
      </aside>

      {/* ═══ 右主区 ═══ */}
      <div className="side-main">
        <header className="topbar">
          <button className="btn btn-sm btn-icon btn-ghost drawer-btn" onClick={() => setDrawer(true)} aria-label="menu">
            <Menu size={16.5} />
          </button>
          <div className="crumb">
            <span className="crumb-root">{BRAND_NAME}</span>
            <span className="crumb-sep">/</span>
            <span className="crumb-cur">{current ? t(current.key) : BRAND_SUFFIX}</span>
          </div>

          <div className="topbar-actions">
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

            <button
              className="btn btn-sm btn-ghost btn-icon"
              onClick={() => setTheme(isDark ? "light" : "dark")}
              title={t("top.theme")}
            >
              {isDark ? <Sun size={15} /> : <Moon size={15} />}
            </button>

            <Dropdown
              width={218}
              trigger={() => (
                <button className="top-user" title={user?.email ?? ""}>
                  <span className="top-avatar">{initial}</span>
                  <span className="top-user-name">{user?.nickname || user?.email?.split("@")[0]}</span>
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

        <main className="shell-main">
          <div className="page-body fade-in">{children}</div>
        </main>
      </div>

      {/* 移动端抽屉 */}
      {drawer ? (
        <>
          <div onClick={() => setDrawer(false)} className="drawer-mask" />
          <div className="drawer">
            <div className="between" style={{ marginBottom: 12, padding: "2px 6px" }}>
              <div className="row" style={{ gap: 8 }}>
                <Logo size={26} />
                <span style={{ fontWeight: 720, fontSize: 14 }}>{BRAND_NAME}</span>
              </div>
              <button className="btn btn-sm btn-icon btn-ghost" onClick={() => setDrawer(false)}>
                <X size={15} />
              </button>
            </div>
            {navGroups.map((group) => (
              <div key={`m-${group.title}`} className="side-group">
                <div className="side-group-title">{t(group.title)}</div>
                {group.items.map(({ href, key, icon: Icon }) => (
                  <Link key={`m-${href}`} href={href} className="side-item" data-active={isActive(href)}>
                    <Icon size={16.5} strokeWidth={1.85} />
                    <span className="side-label">{t(key)}</span>
                  </Link>
                ))}
              </div>
            ))}
          </div>
        </>
      ) : null}

      <style>{`
        .mobile-only { display: none; }
        @media (max-width: 900px) { .hide-sm { display: none !important; } }
      `}</style>
    </div>
  );
}
