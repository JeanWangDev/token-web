"use client";

import { useI18n } from "@/lib/i18n";

import { useMemo, useState } from "react";

export interface Point {
  date: string;
  requests: number;
  tokens: number;
  cost: number;
}

/** 纯 SVG 面积图：无第三方图表库，避免额外包体和运行时开销 */
export function TrendChart({
  data,
  metric = "cost",
  height = 170,
  format = (v: number) => v.toFixed(4),
}: {
  data: Point[];
  metric?: "cost" | "requests" | "tokens";
  height?: number;
  format?: (value: number) => string;
}) {
  const [active, setActive] = useState<number | null>(null);
  const { t } = useI18n();
  const width = 720;
  const padX = 8;
  const padTop = 14;
  const padBottom = 24;

  const { values, path, area, max, coords } = useMemo(() => {
    const raw = data.map((item) => Number(item[metric] ?? 0));
    const peak = Math.max(...raw);
    const maxValue = peak > 0 ? peak * 1.15 : 1;
    const innerW = width - padX * 2;
    const innerH = height - padTop - padBottom;
    const step = raw.length > 1 ? innerW / (raw.length - 1) : innerW;
    const points = raw.map((value, index) => ({
      x: padX + step * index,
      y: padTop + innerH - (value / maxValue) * innerH,
      value,
      label: data[index]?.date ?? "",
    }));
    const line = points
      .map((point, index) => `${index === 0 ? "M" : "L"}${point.x.toFixed(1)},${point.y.toFixed(1)}`)
      .join(" ");
    const areaPath = points.length
      ? `${line} L${points[points.length - 1].x.toFixed(1)},${padTop + innerH} L${points[0].x.toFixed(1)},${padTop + innerH} Z`
      : "";
    return { values: raw, path: line, area: areaPath, max: maxValue, coords: points };
  }, [data, metric, height]);

  if (!data.length) {
    return (
      <div
        style={{
          height,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          color: "var(--muted)",
          fontSize: 13,
        }}
      >
        暂无数据
      </div>
    );
  }

  const activePoint = active !== null ? coords[active] : null;

  return (
    <div style={{ position: "relative" }}>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        preserveAspectRatio="none"
        style={{ width: "100%", height, display: "block" }}
        onMouseLeave={() => setActive(null)}
      >
        <defs>
          <linearGradient id="trendFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--chart)" stopOpacity="0.28" />
            <stop offset="100%" stopColor="var(--chart)" stopOpacity="0" />
          </linearGradient>
        </defs>

        {[0, 0.25, 0.5, 0.75, 1].map((ratio) => {
          const y = padTop + (height - padTop - padBottom) * ratio;
          return (
            <line
              key={ratio}
              x1={padX}
              x2={width - padX}
              y1={y}
              y2={y}
              stroke="var(--border2)"
              strokeWidth="1"
            />
          );
        })}

        <path d={area} fill="url(#trendFill)" />
        <path d={path} fill="none" stroke="var(--chart)" strokeWidth="2" strokeLinejoin="round" />
        {coords.length === 1 ? (
          <circle cx={coords[0].x} cy={coords[0].y} r={4} fill="var(--chart)" />
        ) : null}

        {coords.map((point, index) => (
          <g key={index}>
            <rect
              x={point.x - 12}
              y={0}
              width={24}
              height={height}
              fill="transparent"
              onMouseEnter={() => setActive(index)}
            />
            {active === index ? (
              <circle cx={point.x} cy={point.y} r={4.5} fill="var(--card)" stroke="var(--chart)" strokeWidth="2.5" />
            ) : null}
          </g>
        ))}

        {coords.map((point, index) =>
          index % Math.ceil(coords.length / 7) === 0 || index === coords.length - 1 ? (
            <text
              key={`label-${index}`}
              x={point.x}
              y={height - 6}
              textAnchor={index === 0 ? "start" : index === coords.length - 1 ? "end" : "middle"}
              fontSize="10"
              fill="var(--muted)"
            >
              {point.label.slice(5)}
            </text>
          ) : null,
        )}
      </svg>

      <div className="between" style={{ marginTop: 2, fontSize: 11.5, color: "var(--muted)" }}>
        <span>
          {activePoint
            ? `${activePoint.label} · 请求 ${data[active!].requests} · 成本 $${format(data[active!].cost)}`
            : t("dash.peak", { v: format(max) })}
        </span>
        <span>{t("dash.days", { n: data.length })}</span>
      </div>
    </div>
  );
}
