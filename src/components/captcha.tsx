"use client";

/**
 * 图形验证码：4 位字符，canvas 绘制，点击刷新。
 * 校验在前端完成（提交前比对），同时把 code 交给父组件。
 */

import { useCallback, useEffect, useRef } from "react";

const CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const LEN = 4;

function randomCode() {
  let s = "";
  for (let i = 0; i < LEN; i += 1) s += CHARS[Math.floor(Math.random() * CHARS.length)];
  return s;
}

function cssVar(name: string, fallback: string) {
  const v = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  return v || fallback;
}

export function Captcha({
  code,
  onChange,
  width = 108,
  height = 44,
}: {
  code: string;
  onChange: (code: string) => void;
  width?: number;
  height?: number;
}) {
  const ref = useRef<HTMLCanvasElement>(null);

  const refresh = useCallback(() => {
    onChange(randomCode());
  }, [onChange]);

  // 首次挂载（或父级清空）时生成一张
  useEffect(() => {
    if (!code) onChange(randomCode());
  }, [code, onChange]);

  useEffect(() => {
    const cv = ref.current;
    if (!cv || !code) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 3);
    cv.width = width * dpr;
    cv.height = height * dpr;
    const ctx = cv.getContext("2d");
    if (!ctx) return;
    ctx.scale(dpr, dpr);

    const fg = cssVar("--fg2", "#38414d");
    const accent = cssVar("--primary", "#0d9488");
    const soft = cssVar("--card2", "#f7f8fa");

    ctx.fillStyle = soft;
    ctx.fillRect(0, 0, width, height);

    // 干扰曲线
    ctx.lineWidth = 1;
    for (let i = 0; i < 2; i += 1) {
      ctx.strokeStyle = `${accent}55`;
      ctx.beginPath();
      const y0 = 8 + Math.random() * (height - 16);
      ctx.moveTo(0, y0);
      ctx.bezierCurveTo(width * 0.3, Math.random() * height, width * 0.7, Math.random() * height, width, 8 + Math.random() * (height - 16));
      ctx.stroke();
    }
    // 噪点
    for (let i = 0; i < 22; i += 1) {
      ctx.fillStyle = `${fg}${Math.random() > 0.6 ? "66" : "33"}`;
      ctx.beginPath();
      ctx.arc(Math.random() * width, Math.random() * height, Math.random() * 1.4 + 0.4, 0, Math.PI * 2);
      ctx.fill();
    }

    // 字符
    const step = (width - 16) / LEN;
    for (let i = 0; i < LEN; i += 1) {
      const ch = code[i] ?? "";
      const x = 8 + step * i + step / 2;
      const y = height / 2 + 1;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate((Math.random() - 0.5) * 0.5);
      ctx.font = `600 ${Math.round(height * 0.5)}px ui-sans-serif, system-ui, -apple-system, "PingFang SC", sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = i % 2 === 0 ? fg : accent;
      ctx.fillText(ch, 0, 0);
      ctx.restore();
    }
  }, [code, width, height]);

  return (
    <button
      type="button"
      onClick={refresh}
      title="换一张"
      aria-label="刷新验证码"
      style={{
        padding: 0,
        border: "1px solid var(--border)",
        borderRadius: 10,
        overflow: "hidden",
        background: "var(--card2)",
        cursor: "pointer",
        lineHeight: 0,
        flexShrink: 0,
      }}
    >
      <canvas ref={ref} style={{ width, height, display: "block" }} />
    </button>
  );
}
