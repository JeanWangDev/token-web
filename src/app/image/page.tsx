"use client";

import { useState } from "react";
import { ImageIcon, Sparkles, Wand2 } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { Card, CardHead, Empty, Field, PageHeader, Segmented, useToast } from "@/components/ui";
import { useI18n } from "@/lib/i18n";

const STYLES = [
  { value: "photo", label: "写实照片" },
  { value: "anime", label: "二次元" },
  { value: "3d", label: "3D 渲染" },
  { value: "poster", label: "海报" },
];

export default function ImagePage() {
  const { t } = useI18n();
  const [prompt, setPrompt] = useState("");
  const [style, setStyle] = useState("photo");
  const [size, setSize] = useState("1024x1024");
  const [busy, setBusy] = useState(false);
  const [items, setItems] = useState<string[]>([]);
  const toast = useToast();

  const generate = () => {
    if (!prompt.trim()) return toast("请填写画面描述", "err");
    setBusy(true);
    setTimeout(() => {
      setBusy(false);
      toast("绘画任务已提交，出图后展示在下方（示例占位）", "info");
    }, 600);
  };

  return (
    <AppShell>
      <PageHeader title={t("AI 绘画")} desc={t("用同一份余额调用图像模型，按张计费。")} />

      <div className="grid grid-left">
        <Card>
          <CardHead title={t("创作设置")} icon={<Wand2 size={17} style={{ color: "var(--primary-text)" }} />} />
          <div style={{ padding: 20 }}>
            <Field label={t("画面描述")} hint={t("越具体越好：主体 + 场景 + 光线 + 风格")}>
              <textarea
                className="input"
                rows={5}
                placeholder={t("例如：黄昏下的海边公路，复古胶片质感，暖色逆光")}
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
              />
            </Field>
            <label className="label">{t("风格")}</label>
            <div style={{ marginBottom: 16 }}>
              <Segmented value={style} onChange={setStyle} options={STYLES.map((s0) => ({ ...s0, label: t(s0.label) }))} />
            </div>
            <Field label={t("尺寸")}>
              <select className="select" value={size} onChange={(e) => setSize(e.target.value)}>
                <option value="1024x1024">{t("1024 × 1024（方图）")}</option>
                <option value="768x1024">{t("768 × 1024（竖图）")}</option>
                <option value="1280x720">{t("1280 × 720（横图）")}</option>
              </select>
            </Field>
            <button className="btn btn-primary btn-block" onClick={generate} disabled={busy}>
              <Sparkles size={15} /> {busy ? t("生成中…") : t("开始生成")}
            </button>
          </div>
        </Card>

        <Card>
          <CardHead title={t("生成结果")} sub={t("历史作品保留 7 天")} />
          {items.length === 0 ? (
            <Empty text={t("还没有作品")} hint={t("填写描述后点击「开始生成」，结果会出现在这里")} action={<ImageIcon size={22} style={{ color: "var(--muted2)" }} />} />
          ) : (
            <div className="grid g2" style={{ padding: 16 }}>
              {items.map((src) => (
                // eslint-disable-next-line @next/next/no-img-element
                <img key={src} src={src} alt="" style={{ width: "100%", borderRadius: 12, border: "1px solid var(--border)" }} />
              ))}
            </div>
          )}
        </Card>
      </div>
    </AppShell>
  );
}
