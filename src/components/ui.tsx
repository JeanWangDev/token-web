"use client";

import { useI18n } from "@/lib/i18n";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { Activity, Check, ChevronLeft, ChevronRight, Copy, X } from "lucide-react";

/* ───────── 页面标题（TiMi 风格：左标题右操作） ───────── */
export function PageHeader({
  title,
  desc,
  actions,
}: {
  title: string;
  desc?: string;
  actions?: ReactNode;
}) {
  return (
    <div className="between" style={{ marginBottom: 20, flexWrap: "wrap", gap: 14, alignItems: "flex-end" }}>
      <div>
        <h1 style={{ margin: 0, fontSize: 24, fontWeight: 700, letterSpacing: "-0.02em", color: "var(--fg)" }}>
          {title}
        </h1>
        {desc ? <p style={{ margin: "6px 0 0", fontSize: 13.5, color: "var(--muted)" }}>{desc}</p> : null}
      </div>
      {actions ? <div className="row" style={{ flexWrap: "wrap" }}>{actions}</div> : null}
    </div>
  );
}

export function Card({
  children,
  style,
  className,
}: {
  children: ReactNode;
  style?: React.CSSProperties;
  className?: string;
}) {
  return (
    <div className={`card ${className ?? ""}`} style={style}>
      {children}
    </div>
  );
}

export function CardHead({
  title,
  sub,
  extra,
  icon,
}: {
  title: string;
  sub?: string;
  extra?: ReactNode;
  icon?: ReactNode;
}) {
  return (
    <div className="card-head">
      <div className="row" style={{ gap: 10, minWidth: 0 }}>
        {icon}
        <div style={{ minWidth: 0 }}>
          <h2 className="card-title">{title}</h2>
          {sub ? <p className="card-sub">{sub}</p> : null}
        </div>
      </div>
      {extra ? <div className="row" style={{ flexShrink: 0 }}>{extra}</div> : null}
    </div>
  );
}

/* ───────── 统计卡（40px 马卡龙图标方块） ───────── */
type Tone = "teal" | "green" | "purple" | "blue" | "orange" | "pink" | "yellow" | "red";

const TONE: Record<Tone, { fg: string; bg: string }> = {
  teal: { fg: "var(--primary-text)", bg: "var(--primary-soft)" },
  green: { fg: "var(--green)", bg: "var(--green-soft)" },
  purple: { fg: "var(--purple)", bg: "var(--purple-soft)" },
  blue: { fg: "var(--blue)", bg: "var(--blue-soft)" },
  orange: { fg: "var(--orange)", bg: "var(--orange-soft)" },
  pink: { fg: "var(--pink)", bg: "var(--pink-soft)" },
  yellow: { fg: "var(--yellow)", bg: "var(--yellow-soft)" },
  red: { fg: "var(--red)", bg: "var(--red-soft)" },
};

export function IconBox({ tone = "teal", children }: { tone?: Tone; children: ReactNode }) {
  const t = TONE[tone];
  return (
    <span
      style={{
        width: 40,
        height: 40,
        flexShrink: 0,
        borderRadius: 12,
        display: "grid",
        placeItems: "center",
        background: t.bg,
        color: t.fg,
      }}
    >
      {children}
    </span>
  );
}

export function Stat({
  label,
  value,
  hint,
  icon,
  tone = "teal",
  monoSuffix,
}: {
  label: string;
  value: ReactNode;
  hint?: ReactNode;
  icon: ReactNode;
  tone?: Tone;
  monoSuffix?: ReactNode;
}) {
  return (
    <div className="kpi">
      <div className="between" style={{ alignItems: "flex-start" }}>
        <div className="kpi-label">{label}</div>
        <span
          style={{
            width: 30,
            height: 30,
            borderRadius: 9,
            display: "grid",
            placeItems: "center",
            flexShrink: 0,
            background: `var(--${tone}-soft)`,
            color: `var(--${tone})`,
            marginTop: -2,
            marginRight: -3,
          }}
        >
          {icon}
        </span>
      </div>
      <div className="kpi-value num">
        {value}
        {monoSuffix}
      </div>
      {hint ? <div className="kpi-foot">{hint}</div> : null}
    </div>
  );
}

/* ───────── 空态 ───────── */
export function Empty({
  text = "暂无数据",
  hint,
  action,
  compact,
}: {
  text?: string;
  hint?: string;
  action?: ReactNode;
  compact?: boolean;
}) {
  return (
    <div style={{ padding: compact ? "28px 16px" : "56px 16px", textAlign: "center" }}>
      <span
        style={{
          width: 52,
          height: 52,
          borderRadius: 16,
          display: "inline-grid",
          placeItems: "center",
          background: "var(--card2)",
          border: "1px solid var(--border)",
          color: "var(--muted2)",
          marginBottom: 12,
        }}
      >
        <Activity size={20} strokeWidth={1.6} />
      </span>
      <div style={{ fontSize: 14, fontWeight: 600, color: "var(--fg2)" }}>{text}</div>
      {hint ? <div style={{ fontSize: 12.5, color: "var(--muted)", marginTop: 5 }}>{hint}</div> : null}
      {action ? <div style={{ marginTop: 16 }}>{action}</div> : null}
    </div>
  );
}

/* ───────── 弹窗 ───────── */
export function Modal({
  open,
  title,
  onClose,
  children,
  footer,
  width,
}: {
  open: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
  width?: number;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div className="overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal" style={width ? { maxWidth: width } : undefined}>
        <div className="modal-head">
          <h3 style={{ margin: 0, fontSize: 16, fontWeight: 650 }}>{title}</h3>
          <button className="btn btn-sm btn-icon" onClick={onClose} aria-label="关闭">
            <X size={15} />
          </button>
        </div>
        <div className="modal-body">{children}</div>
        {footer ? <div className="modal-foot">{footer}</div> : null}
      </div>
    </div>
  );
}

export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <div style={{ marginBottom: 16 }}>
      <label className="label">{label}</label>
      {children}
      {hint ? <div style={{ fontSize: 11.5, color: "var(--muted2)", marginTop: 5 }}>{hint}</div> : null}
    </div>
  );
}

/* ───────── 分段控件 ───────── */
export function Segmented<T extends string>({
  value,
  options,
  onChange,
  size = "md",
}: {
  value: T;
  options: { value: T; label: string }[];
  onChange: (v: T) => void;
  size?: "sm" | "md";
}) {
  return (
    <div
      style={{
        display: "inline-flex",
        padding: 3,
        gap: 2,
        borderRadius: 10,
        background: "var(--card2)",
        border: "1px solid var(--border)",
      }}
    >
      {options.map((o) => {
        const active = o.value === value;
        return (
          <button
            key={o.value}
            onClick={() => onChange(o.value)}
            style={{
              height: size === "sm" ? 26 : 30,
              padding: size === "sm" ? "0 9px" : "0 12px",
              borderRadius: 8,
              border: "none",
              cursor: "pointer",
              fontSize: size === "sm" ? 12 : 12.5,
              fontWeight: active ? 600 : 450,
              background: active ? "var(--card)" : "transparent",
              color: active ? "var(--fg)" : "var(--muted)",
              boxShadow: active ? "var(--shadow)" : "none",
            }}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

/* ───────── 复制 ───────── */
export function CopyButton({
  text,
  label,
  className = "btn btn-sm btn-icon",
  size = 14,
}: {
  text: string;
  label?: string;
  className?: string;
  size?: number;
}) {
  const [done, setDone] = useState(false);
  return (
    <button
      className={className}
      title="复制"
      onClick={async (e) => {
        e.stopPropagation();
        try {
          await navigator.clipboard.writeText(text);
        } catch {
          const ta = document.createElement("textarea");
          ta.value = text;
          document.body.appendChild(ta);
          ta.select();
          document.execCommand("copy");
          ta.remove();
        }
        setDone(true);
        setTimeout(() => setDone(false), 1400);
      }}
    >
      {done ? <Check size={size} style={{ color: "var(--green)" }} /> : <Copy size={size} />}
      {label ? <span>{done ? "已复制" : label}</span> : null}
    </button>
  );
}

/* ───────── Toast（无 Provider，直接挂 DOM） ───────── */
type ToastItem = { id: number; text: string; type: "ok" | "err" | "info" };

export function useToast() {
  return useCallback((text: string, type: "ok" | "err" | "info" = "info") => {
    if (typeof document === "undefined") return;
    const host = document.getElementById("toast-host") ?? (() => {
      const el = document.createElement("div");
      el.id = "toast-host";
      el.style.cssText =
        "position:fixed;z-index:200;top:18px;left:50%;transform:translateX(-50%);display:flex;flex-direction:column;gap:8px;align-items:center;pointer-events:none";
      document.body.appendChild(el);
      return el;
    })();
    const el = document.createElement("div");
    const color =
      type === "ok" ? "var(--green)" : type === "err" ? "var(--red)" : "var(--fg)";
    el.style.cssText = `pointer-events:auto;background:var(--card);border:1px solid var(--border);border-left:3px solid ${color};color:var(--fg);font-size:13px;padding:10px 14px;border-radius:10px;box-shadow:var(--shadow-lg);opacity:0;transform:translateY(-6px);transition:all .18s`;
    el.textContent = text;
    host.appendChild(el);
    requestAnimationFrame(() => {
      el.style.opacity = "1";
      el.style.transform = "none";
    });
    setTimeout(() => {
      el.style.opacity = "0";
      el.style.transform = "translateY(-6px)";
      setTimeout(() => el.remove(), 200);
    }, 2400);
  }, []);
}

/* ───────── 分页条 ───────── */
export function Pager({
  total,
  page,
  size,
  onPage,
  onSize,
}: {
  total: number;
  page: number;
  size: number;
  onPage: (p: number) => void;
  onSize?: (s: number) => void;
}) {
  const { t } = useI18n();
  const pages = Math.max(1, Math.ceil(total / size));
  const from = total === 0 ? 0 : (page - 1) * size + 1;
  const to = Math.min(page * size, total);
  return (
    <div className="between" style={{ padding: "12px 16px", borderTop: "1px solid var(--border-soft)", flexWrap: "wrap", gap: 10 }}>
      <div style={{ fontSize: 12.5, color: "var(--muted)" }}>
        {t("显示 {from} 至 {to} 共 {total} 条结果", { from, to, total })}
        {onSize ? (
          <span style={{ marginLeft: 12 }}>
            {t("每页")}
            <select
              className="select"
              style={{ width: 70, height: 28, display: "inline-block", marginLeft: 6, fontSize: 12 }}
              value={size}
              onChange={(e) => onSize(Number(e.target.value))}
            >
              {[10, 20, 50, 100].map((n) => (
                <option key={n} value={n}>{n}</option>
              ))}
            </select>
          </span>
        ) : null}
      </div>
      <div className="row" style={{ gap: 6 }}>
        <button className="btn btn-sm btn-icon" disabled={page <= 1} onClick={() => onPage(page - 1)}>
          <ChevronLeft size={14} />
        </button>
        <span className="chip">{page} / {pages}</span>
        <button className="btn btn-sm btn-icon" disabled={page >= pages} onClick={() => onPage(page + 1)}>
          <ChevronRight size={14} />
        </button>
      </div>
    </div>
  );
}

export function useCopy() {
  const toast = useToast();
  return async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      /* ignore */
    }
    toast("已复制到剪贴板", "ok");
  };
}

export function useDebounced<T>(value: T, delay = 250) {
  const [v, setV] = useState(value);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    timer.current = setTimeout(() => setV(value), delay);
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, [value, delay]);
  return v;
}
