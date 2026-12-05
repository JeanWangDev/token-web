"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Starflow 品牌资产
 * Logo 概念：圆角方形底（品牌渐变） + 两条流动星轨 + 右上四角星芒。
 * 造型只用几何体，任何尺寸与单色场景都成立（图标、favicon、打印均可用）。
 */

export const BRAND_NAME = "Starflow";
export const BRAND_TAGLINE = "Unified LLM Gateway";

export function Logo({
  size = 32,
  radius = 0.3,
  mono = false,
}: {
  size?: number;
  radius?: number;
  mono?: boolean;
}) {
  const id = mono ? "sf-mono" : "sf-grad";
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" fill="none" aria-label="Starflow">
      <defs>
        <linearGradient id={id} x1="2" y1="0" x2="38" y2="40" gradientUnits="userSpaceOnUse">
          <stop stopColor="var(--primary)" />
          <stop offset="1" stopColor="var(--primary-2)" />
        </linearGradient>
      </defs>
      <rect
        x="1"
        y="1"
        width="38"
        height="38"
        rx={40 * radius}
        fill={mono ? "currentColor" : `url(#${id})`}
      />
      {/* 星轨 */}
      <path
        d="M9.5 28.2c4.6 0 5.4-4.3 10-4.3s5.4 4.3 10 4.3"
        stroke="#fff"
        strokeOpacity={mono ? 0.9 : 0.98}
        strokeWidth="2.3"
        strokeLinecap="round"
      />
      <path
        d="M9.5 22.6c4.6 0 5.4-4.3 10-4.3s5.4 4.3 10 4.3"
        stroke="#fff"
        strokeOpacity={0.5}
        strokeWidth="2.3"
        strokeLinecap="round"
      />
      {/* 星芒 */}
      <path
        d="M27.6 7.4l1.42 3.62 3.62 1.42-3.62 1.42-1.42 3.62-1.42-3.62-3.62-1.42 3.62-1.42z"
        fill="#fff"
        fillOpacity={0.95}
      />
    </svg>
  );
}

export function Wordmark({
  size = 26,
  showTagline = false,
  color,
}: {
  size?: number;
  showTagline?: boolean;
  color?: string;
}) {
  return (
    <span className="row" style={{ gap: size * 0.34, alignItems: "center" }}>
      <Logo size={size * 1.22} />
      <span style={{ display: "flex", flexDirection: "column", lineHeight: 1 }}>
        <span
          style={{
            fontSize: size * 0.78,
            fontWeight: 740,
            letterSpacing: "-0.035em",
            color: color ?? "var(--fg)",
          }}
        >
          {BRAND_NAME}
        </span>
        {showTagline && (
          <span
            style={{
              fontSize: size * 0.34,
              fontWeight: 540,
              letterSpacing: "0.14em",
              textTransform: "uppercase",
              color: "var(--muted2)",
              marginTop: 4,
            }}
          >
            {BRAND_TAGLINE}
          </span>
        )}
      </span>
    </span>
  );
}

/** 品牌插画：登录页左侧主视觉。星体 + 多层轨道 + 流动光点，纯矢量，随皮肤变色。 */
export function BrandArt({ height = 320 }: { height?: number }) {
  return (
    <svg viewBox="0 0 420 380" width="100%" height={height} fill="none" preserveAspectRatio="xMidYMid meet">
      <defs>
        <linearGradient id="art-a" x1="120" y1="60" x2="300" y2="300">
          <stop stopColor="#8ff5e4" />
          <stop offset="0.5" stopColor="#6ea8ff" />
          <stop offset="1" stopColor="#a78bfa" />
        </linearGradient>
        <linearGradient id="art-b" x1="80" y1="120" x2="320" y2="330">
          <stop stopColor="#ffb37b" />
          <stop offset="1" stopColor="#ff7ba8" />
        </linearGradient>
        <radialGradient id="art-glow" cx="0.5" cy="0.5" r="0.5">
          <stop stopColor="#5b9dff" stopOpacity="0.5" />
          <stop offset="0.55" stopColor="#5b9dff" stopOpacity="0.12" />
          <stop offset="1" stopColor="#5b9dff" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* 柔光 */}
      <circle cx="210" cy="186" r="196" fill="url(#art-glow)" />

      {/* 轨道 */}
      <ellipse cx="210" cy="190" rx="176" ry="66" stroke="#9dc0ff" strokeOpacity="0.42" strokeWidth="1.1" transform="rotate(-16 210 190)" />
      <ellipse cx="210" cy="190" rx="140" ry="50" stroke="#9dc0ff" strokeOpacity="0.28" strokeWidth="1.1" transform="rotate(12 210 190)" />
      <ellipse cx="210" cy="190" rx="108" ry="38" stroke="#9dc0ff" strokeOpacity="0.18" strokeWidth="1.1" transform="rotate(-42 210 190)" />

      {/* 主星体 */}
      <rect x="132" y="102" width="156" height="156" rx="44" fill="url(#art-a)" />
      <rect x="132" y="102" width="156" height="156" rx="44" fill="#fff" fillOpacity="0.09" />
      <rect x="132" y="102" width="156" height="156" rx="44" stroke="#fff" strokeOpacity="0.22" />
      {/* 星轨 */}
      <path
        d="M162 214c13.6 0 16.9-12.4 30-12.4s16.3 12.4 30 12.4 16.4-12.4 30-12.4"
        stroke="#fff"
        strokeOpacity="0.94"
        strokeWidth="4"
        strokeLinecap="round"
      />
      <path
        d="M162 191c13.6 0 16.9-12.4 30-12.4s16.3 12.4 30 12.4 16.4-12.4 30-12.4"
        stroke="#fff"
        strokeOpacity="0.42"
        strokeWidth="4"
        strokeLinecap="round"
      />
      {/* 星芒 */}
      <path
        d="M262 130l3.6 9.2 9.2 3.6-9.2 3.6-3.6 9.2-3.6-9.2-9.2-3.6 9.2-3.6z"
        fill="#fff"
        fillOpacity="0.9"
      />

      {/* 环绕星体 */}
      <circle cx="66" cy="132" r="20" fill="url(#art-b)" opacity="0.95" />
      <circle cx="66" cy="132" r="20" fill="#fff" fillOpacity="0.12" />
      <circle cx="348" cy="248" r="13" fill="#7ef0dd" opacity="0.85" />
      <circle cx="330" cy="92" r="7" fill="#fff" opacity="0.55" />
      <circle cx="58" cy="266" r="5" fill="#fff" opacity="0.42" />
      <circle cx="252" cy="48" r="4" fill="#fff" opacity="0.35" />
      <circle cx="382" cy="160" r="3" fill="#8ff5e4" opacity="0.6" />
      <circle cx="120" cy="330" r="3.5" fill="#fff" opacity="0.25" />
    </svg>
  );
}

/**
 * BrandCrew：登录页左侧主视觉 —— 四个几何小人（Starflow 四皮肤配色）。
 * 带动画：各自缓慢上下浮动、周期性眨眼、瞳孔跟随鼠标。
 */
export function BrandCrew({ height = 300 }: { height?: number }) {
  const w = (height / 264) * 336;
  const ref = useRef<SVGSVGElement>(null);
  const [look, setLook] = useState({ x: 0, y: 0 });
  const [run, setRun] = useState(false);

  useEffect(() => {
    // 尊重系统的“减少动态效果”偏好
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) return;
    setRun(true);

    let raf = 0;
    function onMove(e: MouseEvent) {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const el = ref.current;
        if (!el) return;
        const r = el.getBoundingClientRect();
        const cx = r.left + r.width / 2;
        const cy = r.top + r.height / 2;
        const dx = Math.max(-1, Math.min(1, (e.clientX - cx) / (r.width * 0.85)));
        const dy = Math.max(-1, Math.min(1, (e.clientY - cy) / (r.height * 0.85)));
        setLook({ x: dx * 3.4, y: dy * 2.6 });
      });
    }
    window.addEventListener("mousemove", onMove, { passive: true });
    return () => {
      window.removeEventListener("mousemove", onMove);
      cancelAnimationFrame(raf);
    };
  }, []);

  const lx = run ? look.x : 0;
  const ly = run ? look.y : 0;

  return (
    <>
      <style>{`
        @keyframes crewFloat {
          0%, 100% { transform: translateY(0); }
          50%      { transform: translateY(-8px); }
        }
        @keyframes crewBlink {
          0%, 90%, 100% { transform: scaleY(1); }
          94%           { transform: scaleY(.08); }
        }
        .crew-float {
          transform-box: fill-box;
          transform-origin: center bottom;
          animation: crewFloat 5.2s ease-in-out infinite;
        }
        .crew-eye {
          transform-box: fill-box;
          transform-origin: center;
          animation: crewBlink 6.4s ease-in-out infinite;
        }
        @media (prefers-reduced-motion: reduce) {
          .crew-float, .crew-eye { animation: none !important; }
        }
      `}</style>

      <svg
        ref={ref}
        viewBox="18 44 336 264"
        fill="none"
        aria-hidden
        style={{
          display: "block",
          width: "100%",
          maxWidth: w,
          height: "auto",
          filter: "drop-shadow(0 18px 40px rgba(3,12,42,.35))",
          overflow: "visible",
        }}
      >
        {/* 后排 · 紫 */}
        <g className="crew-float" style={{ animationDelay: "0s" }}>
          <path d="M120 92a38 38 0 0 1 76 0V302H120Z" fill="#7A5AF8" />
          <g className="crew-eye" style={{ animationDelay: "0.2s" }}>
            <circle cx="147" cy="96" r="11.5" fill="#fff" />
            <circle cx="177" cy="96" r="11.5" fill="#fff" />
            <circle cx={150 + lx} cy={99 + ly} r="5.6" fill="#171922" />
            <circle cx={180 + lx} cy={99 + ly} r="5.6" fill="#171922" />
          </g>
        </g>

        {/* 后排 · 墨黑 */}
        <g className="crew-float" style={{ animationDelay: "0.9s" }}>
          <path d="M198 132a34 34 0 0 1 68 0V302H198Z" fill="#24262B" />
          <g className="crew-eye" style={{ animationDelay: "1.4s" }}>
            <circle cx="221" cy="135" r="10.5" fill="#fff" />
            <circle cx="247" cy="135" r="10.5" fill="#fff" />
            <circle cx={224 + lx} cy={137 + ly} r="5.2" fill="#171922" />
            <circle cx={250 + lx} cy={137 + ly} r="5.2" fill="#171922" />
          </g>
        </g>

        {/* 前排 · 橙 */}
        <g className="crew-float" style={{ animationDelay: "0.45s" }}>
          <path d="M26 302V246a83 83 0 0 1 166 0v56Z" fill="#F9805F" />
          <g className="crew-eye" style={{ animationDelay: "2.6s" }}>
            <circle cx={88 + lx} cy={234 + ly} r="7.4" fill="#2B2118" />
            <circle cx={134 + lx} cy={234 + ly} r="7.4" fill="#2B2118" />
          </g>
        </g>

        {/* 前排 · 黄 */}
        <g className="crew-float" style={{ animationDelay: "1.3s" }}>
          <path d="M257 302V207a42 42 0 0 1 84 0v95Z" fill="#EFC33F" />
          <g className="crew-eye" style={{ animationDelay: "3.8s" }}>
            <circle cx={283 + lx} cy={216 + ly} r="6.4" fill="#2B2118" />
            <circle cx={314 + lx} cy={216 + ly} r="6.4" fill="#2B2118" />
          </g>
          <line x1="279" y1="243" x2="318" y2="243" stroke="#2B2118" strokeWidth="6.4" strokeLinecap="round" />
        </g>
      </svg>
    </>
  );
}
