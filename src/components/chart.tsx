"use client";

/**
 * ECharts 封装
 * - 只在客户端初始化，随容器尺寸自动 resize
 * - 监听 data-theme / data-accent 变化后重建，保证配色跟随主题与皮肤
 * - 统一字体、网格、提示框风格，各页面只管传 option
 */

import { useEffect, useRef } from "react";
import * as echarts from "echarts";

export type ChartOption = echarts.EChartsOption;

function readVar(name: string, fallback: string) {
  if (typeof window === "undefined") return fallback;
  const v = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  return v || fallback;
}

/** 读取当前主题色，供各页面拼 option 用 */
export function chartTokens() {
  return {
    primary: readVar("--primary", "#10b981"),
    primary2: readVar("--primary-2", "#0ea5a4"),
    fg: readVar("--fg", "#0e1420"),
    muted: readVar("--muted", "#7c8798"),
    muted2: readVar("--muted2", "#a4adbb"),
    border: readVar("--border", "#e6e9ef"),
    card: readVar("--card", "#ffffff"),
    card2: readVar("--card2", "#f7f8fa"),
    dark: typeof document !== "undefined" && document.documentElement.getAttribute("data-theme") === "dark",
  };
}

export function Chart({
  option,
  height = 240,
  onReady,
}: {
  option: ChartOption;
  height?: number | string;
  onReady?: (inst: echarts.ECharts) => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const instRef = useRef<echarts.ECharts | null>(null);

  useEffect(() => {
    if (!ref.current) return;
    const inst = echarts.init(ref.current, undefined, { renderer: "canvas" });
    instRef.current = inst;
    inst.setOption(option);
    onReady?.(inst);

    const ro = new ResizeObserver(() => inst.resize());
    ro.observe(ref.current);

    // 主题/皮肤切换后重绘（颜色从 CSS 变量读取，需要重新 setOption）
    let raf = 0;
    const mo = new MutationObserver(() => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const el = ref.current;
        if (!el) return;
        inst.dispose();
        const next = echarts.init(el, undefined, { renderer: "canvas" });
        instRef.current = next;
        next.setOption(option);
      });
    });
    mo.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme", "data-accent"],
    });

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      mo.disconnect();
      inst.dispose();
      instRef.current = null;
    };
    // option 由各页面 useMemo 生成，引用变化即重绘
  }, [option]);

  return <div ref={ref} style={{ width: "100%", height }} />;
}
