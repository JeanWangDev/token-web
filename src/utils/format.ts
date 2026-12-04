export function money(value: number | null | undefined, digits = 4): string {
  const n = Number(value ?? 0);
  if (!Number.isFinite(n)) return "0.0000";
  if (n !== 0 && Math.abs(n) < 0.0001) return "<0.0001";
  return n.toFixed(digits);
}

export function usdCost(value: number | null | undefined): string {
  const n = Number(value ?? 0);
  if (!Number.isFinite(n) || n === 0) return "$0.0000";
  if (Math.abs(n) < 0.0001) return "<$0.0001";
  return `$${n.toFixed(4)}`;
}

export function usd(value: number | null | undefined, digits = 2): string {
  const n = Number(value ?? 0);
  return `$${n.toFixed(digits)}`;
}

export function compact(value: number | null | undefined): string {
  const n = Number(value ?? 0);
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(2)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`;
  return String(n);
}

export function pct(value: number, total: number): number {
  if (!total) return 0;
  return Math.round((value / total) * 100);
}

export function dateTime(value?: string | null): string {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(
    d.getHours(),
  )}:${pad(d.getMinutes())}`;
}

export function dateOnly(value?: string | null): string {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toISOString().slice(0, 10);
}

export function relative(value?: string | null): string {
  if (!value) return "—";
  const diff = Date.now() - new Date(value).getTime();
  const min = Math.floor(diff / 60000);
  if (min < 1) return "刚刚";
  if (min < 60) return `${min} 分钟前`;
  const hour = Math.floor(min / 60);
  if (hour < 24) return `${hour} 小时前`;
  return `${Math.floor(hour / 24)} 天前`;
}

export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

/** 补齐缺失日期，保证趋势图连续 */
export function fillDays(
  points: { date: string; requests: number; tokens: number; cost: number }[],
  days: number,
): { date: string; requests: number; tokens: number; cost: number }[] {
  const map = new Map(points.map((p) => [String(p.date).slice(0, 10), p]));
  const out: { date: string; requests: number; tokens: number; cost: number }[] = [];
  const today = new Date();
  for (let i = days - 1; i >= 0; i -= 1) {
    const d = new Date(today.getTime() - i * 86400000);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    out.push(map.get(key) ?? { date: key, requests: 0, tokens: 0, cost: 0 });
  }
  return out;
}

/** 毫秒展示：0 视为不足 1ms */
export function ms(value: number | null | undefined): string {
  const n = Math.round(Number(value ?? 0));
  if (!n) return "<1 ms";
  return `${n} ms`;
}
