"use client";

import Link from "next/link";
import { Fragment, useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  BookOpen,
  Code2,
  Coins,
  Layers,
  ListChecks,
  Plug,
  Rocket,
  Terminal,
} from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { Card, CardHead, CopyButton, PageHeader, Segmented } from "@/components/ui";
import { GATEWAY_BASE_URL } from "@/config/env";
import { buildGuides, UNSUPPORTED } from "./guides";

const BASE = `${GATEWAY_BASE_URL}/v1`;
const KEY_PLACEHOLDER = "sk-你的密钥";
const DEFAULT_MODEL = "gpt-4.1-mini";

const CURL = `curl ${BASE}/chat/completions \\
  -H "Authorization: Bearer ${KEY_PLACEHOLDER}" \\
  -H "Content-Type: application/json" \\
  -d '{
    "model": "${DEFAULT_MODEL}",
    "messages": [{ "role": "user", "content": "用一句话介绍你自己" }],
    "stream": false
  }'`;

const PYTHON = `from openai import OpenAI

client = OpenAI(
    api_key="${KEY_PLACEHOLDER}",
    base_url="${BASE}",
)

resp = client.chat.completions.create(
    model="${DEFAULT_MODEL}",
    messages=[{"role": "user", "content": "用一句话介绍你自己"}],
)
print(resp.choices[0].message.content)`;

const NODE = `import OpenAI from "openai";

const client = new OpenAI({
  apiKey: "${KEY_PLACEHOLDER}",
  baseURL: "${BASE}",
});

const stream = await client.chat.completions.create({
  model: "${DEFAULT_MODEL}",
  messages: [{ role: "user", content: "用一句话介绍你自己" }],
  stream: true,
});

for await (const chunk of stream) {
  process.stdout.write(chunk.choices[0]?.delta?.content ?? "");
}`;

const FETCH = `const res = await fetch("${BASE}/chat/completions", {
  method: "POST",
  headers: {
    Authorization: "Bearer ${KEY_PLACEHOLDER}",
    "Content-Type": "application/json",
  },
  body: JSON.stringify({
    model: "${DEFAULT_MODEL}",
    messages: [{ role: "user", content: "你好" }],
    stream: true,
  }),
});

// 逐行解析 SSE：以 "data: " 开头，遇 [DONE] 结束
const reader = res.body!.getReader();
const decoder = new TextDecoder();
while (true) {
  const { done, value } = await reader.read();
  if (done) break;
  for (const line of decoder.decode(value).split("\\n")) {
    if (!line.startsWith("data:")) continue;
    const payload = line.slice(5).trim();
    if (payload === "[DONE]") return;
    const delta = JSON.parse(payload).choices?.[0]?.delta?.content;
    if (delta) process.stdout.write(delta);
  }
}`;

const SECTIONS = [
  { id: "quickstart", label: "快速开始", icon: Rocket },
  { id: "models", label: "模型与选择", icon: Layers },
  { id: "clients", label: "客户端接入", icon: Plug },
  { id: "api", label: "API 参考", icon: Code2 },
  { id: "billing", label: "计费与额度", icon: Coins },
  { id: "errors", label: "错误码排查", icon: ListChecks },
  { id: "faq", label: "常见问题", icon: BookOpen },
  { id: "unsupported", label: "暂不支持", icon: AlertTriangle },
] as const;

const MODELS_TABLE: Array<[string, string, string]> = [
    ["gpt-4.1-mini", "日常对话、代码补全", "便宜，首选"],
    ["gpt-4.1", "复杂代码、长上下文", "128K 上下文"],
    ["gpt-4o", "多模态理解", "支持图片输入"],
    ["gpt-5.4", "高难度推理", "能力最强，单价较高"],
    ["o3", "数学、逻辑推演", "必须用 max_completion_tokens"],
    ["deepseek-chat", "中文对话，性价比高", "第三方渠道"],
    ["deepseek-reasoner", "中文推理", "会返回思维链"],
];

export default function DocsPage() {
  const [codeLang, setCodeLang] = useState<"curl" | "python" | "node" | "fetch">("curl");
  const [clientId, setClientId] = useState("cline");
  const [active, setActive] = useState("quickstart");

  const guides = useMemo(() => buildGuides(GATEWAY_BASE_URL), []);
  const guide = guides.find((g) => g.id === clientId) ?? guides[0];
  const code = { curl: CURL, python: PYTHON, node: NODE, fetch: FETCH }[codeLang];

  /* 滚动联动左侧目录高亮 */
  useEffect(() => {
    const obs = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
        if (visible) setActive(visible.target.id);
      },
      { rootMargin: "-10% 0px -70% 0px", threshold: [0, 1] },
    );
    SECTIONS.forEach((s) => {
      const el = document.getElementById(s.id);
      if (el) obs.observe(el);
    });
    return () => obs.disconnect();
  }, []);

  const jump = (id: string) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
    setActive(id);
  };

  return (
    <AppShell>
      <PageHeader
        title="接入文档"
        desc="只走一条路：把 base_url 指向网关，用 OpenAI 兼容协议调用。下面 8 个客户端任选一个，照抄即可跑通。"
        actions={
          <>
            <CopyButton text={BASE} label="复制地址" className="btn btn-sm" />
            <Link href="/keys" className="btn btn-sm btn-primary">
              去创建密钥
            </Link>
          </>
        }
      />

      <div className="doc-layout">
        {/* 左侧固定目录 */}
        <nav className="doc-nav">
          {SECTIONS.map((s, i) => (
            <button
              key={s.id}
              className={`doc-nav-item${active === s.id ? " is-on" : ""}`}
              onClick={() => jump(s.id)}
            >
              <s.icon size={14} />
              <span style={{ flex: 1 }}>{s.label}</span>
              <span className="n">{String(i + 1).padStart(2, "0")}</span>
            </button>
          ))}
        </nav>

        {/* 右侧正文 */}
        <div className="stack">
          {/* 01 快速开始 */}
          <section id="quickstart" className="doc-sec">
            <Card>
              <CardHead
                title="快速开始"
                sub="四步，五分钟内可以拿到第一个回复"
                icon={<Rocket size={17} style={{ color: "var(--primary-text)" }} />}
              />
              <div className="doc-sec-body">
                <ol className="doc-steps">
                  <li>
                    <b>注册并确认余额</b>：登录控制台，先看「用量/账单」里的余额是否大于 0。新账号可先兑换或充值一笔。
                  </li>
                  <li>
                    <b>创建密钥</b>：进入{" "}
                    <Link href="/keys" style={{ color: "var(--primary-text)", fontWeight: 600 }}>
                      API 密钥
                    </Link>{" "}
                    页，点「新建密钥」，绑定一个分组。密钥形如 <code>sk-xxxxxxxx</code>，只在创建时完整显示一次，请立刻保存。
                  </li>
                  <li>
                    <b>记下 base_url</b>：所有客户端里都填这一个地址，注意末尾带 <code>/v1</code>。
                  </li>
                  <li>
                    <b>选一个客户端填进去</b>：不想装软件就直接用 cURL 测（见「API 参考」），装客户端就看下一节，照着界面对应字段填。
                  </li>
                </ol>
              </div>
              <div className="doc-code">
                <CopyButton text={BASE} className="btn btn-sm btn-icon doc-code-copy" />
                <pre>{BASE}</pre>
              </div>
              <div style={{ padding: "0 20px 20px" }}>
                <div className="doc-callout ok">
                  <span>✅</span>
                  <span>
                    跑通判定标准：模型回字、请求记录里能看到这条调用（在控制台「用量」页），两个都满足才算接入成功。
                  </span>
                </div>
              </div>
            </Card>
          </section>

          {/* 02 模型 */}
          <section id="models" className="doc-sec">
            <Card>
              <CardHead
                title="模型与选择"
                sub="模型名必须和网关上架的一致，写错就是 400 / 404"
                icon={<Layers size={17} style={{ color: "var(--blue)" }} />}
                extra={
                  <Link href="/models" className="btn btn-sm">
                    查看全部模型
                  </Link>
                }
              />
              <div className="doc-sec-body">
                <p className="doc-p">
                  网关当前上架 47 个模型，下拉列表里能拉到就是可用的。常用推荐如下，完整清单和实时价格在「模型广场」页：
                </p>
              </div>
              <div className="table-wrap">
                <table className="table wide">
                  <thead>
                    <tr>
                      <th>模型名</th>
                      <th>适合场景</th>
                      <th>备注</th>
                    </tr>
                  </thead>
                  <tbody>
                    {MODELS_TABLE.map(([name, scene, memo]) => (
                      <tr key={name}>
                        <td className="mono" style={{ fontSize: 12.5 }}>{name}</td>
                        <td style={{ fontSize: 13 }}>{scene}</td>
                        <td style={{ fontSize: 12.5, color: "var(--muted)" }}>{memo}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="doc-code">
                <CopyButton text={`curl ${BASE}/models -H "Authorization: Bearer ${KEY_PLACEHOLDER}"`} className="btn btn-sm btn-icon doc-code-copy" />
                <pre>{`curl ${BASE}/models -H "Authorization: Bearer ${KEY_PLACEHOLDER}"`}</pre>
              </div>
              <div style={{ padding: "16px 20px 20px" }}>
                <div className="doc-callout warn">
                  <span>⚠️</span>
                  <span>
                    <b>推理模型（o3、gpt-5 系列）</b>上限参数要用{" "}
                    <code>max_completion_tokens</code>，传 <code>max_tokens</code> 会被上游拒绝；普通模型（gpt-4.1 / gpt-4o /
                    deepseek）两者都接受。
                  </span>
                </div>
              </div>
            </Card>
          </section>

          {/* 03 客户端 */}
          <section id="clients" className="doc-sec">
            <Card>
              <CardHead
                title="客户端接入"
                sub="选一个客户端，按界面字段对照填写；所有客户端只需要三项：地址、密钥、模型名"
                icon={<Plug size={17} style={{ color: "var(--purple)" }} />}
              />
              <div style={{ padding: "16px 20px 0" }}>
                <div className="doc-client-tabs">
                  {guides.map((g) => (
                    <button
                      key={g.id}
                      className={`doc-client-tab${clientId === g.id ? " is-on" : ""}`}
                      onClick={() => setClientId(g.id)}
                    >
                      {g.name}
                      <i>{g.status === "limited" ? "受限" : g.status === "recommend" ? "推荐" : "支持"}</i>
                    </button>
                  ))}
                </div>
              </div>

              <div style={{ padding: "18px 20px 6px" }}>
                <div className="between" style={{ alignItems: "flex-start", marginBottom: 4 }}>
                  <div style={{ minWidth: 0 }}>
                    <h3 style={{ margin: 0, fontSize: 16, fontWeight: 650, color: "var(--fg)" }}>{guide.name}</h3>
                    <p style={{ margin: "5px 0 0", fontSize: 12.5, color: "var(--muted)", lineHeight: 1.7 }}>{guide.desc}</p>
                  </div>
                  <div className="row" style={{ gap: 8, flexShrink: 0 }}>
                    <span className={`chip ${guide.status === "limited" ? "chip-orange" : "chip-green"}`}>{guide.badge}</span>
                    <span className="chip">{guide.platform}</span>
                  </div>
                </div>
              </div>

              <div className="doc-sec-body" style={{ paddingTop: 8 }}>
                <p className="doc-p" style={{ fontWeight: 600, color: "var(--fg)", marginBottom: 10 }}>
                  配置步骤
                </p>
                <ol className="doc-steps">
                  {guide.steps.map((s, i) => (
                    <li key={i}>{s}</li>
                  ))}
                </ol>

                <p className="doc-p" style={{ fontWeight: 600, color: "var(--fg)", margin: "18px 0 10px" }}>
                  界面字段对照
                </p>
              </div>
              <div className="doc-field-grid">
                {guide.fields.map(([label, value]) => (
                  <Fragment key={label}>
                    <div>{label}</div>
                    <div>{value}</div>
                  </Fragment>
                ))}
              </div>

              {guide.warn || guide.note ? (
                <div style={{ padding: "16px 20px 20px" }}>
                  {guide.warn ? (
                    <div className="doc-callout bad">
                      <span>⛔</span>
                      <span>{guide.warn}</span>
                    </div>
                  ) : null}
                  {guide.note ? (
                    <div className="doc-callout" style={{ marginTop: guide.warn ? 10 : 0 }}>
                      <span>💡</span>
                      <span>{guide.note}</span>
                    </div>
                  ) : null}
                </div>
              ) : null}
            </Card>
          </section>

          {/* 04 API 参考 */}
          <section id="api" className="doc-sec">
            <Card>
              <CardHead
                title="API 参考"
                sub="OpenAI 兼容协议，SDK 直接换 base_url 即可，无需改代码"
                icon={<Code2 size={17} style={{ color: "var(--primary-text)" }} />}
                extra={
                  <div className="row" style={{ gap: 8 }}>
                    <Segmented
                      size="sm"
                      value={codeLang}
                      onChange={setCodeLang}
                      options={[
                        { value: "curl", label: "cURL" },
                        { value: "python", label: "Python" },
                        { value: "node", label: "Node" },
                        { value: "fetch", label: "fetch" },
                      ]}
                    />
                    <CopyButton text={code} className="btn btn-sm btn-icon" />
                  </div>
                }
              />
              <div className="table-wrap">
                <table className="table wide">
                  <thead>
                    <tr>
                      <th>方法</th>
                      <th>路径</th>
                      <th>说明</th>
                    </tr>
                  </thead>
                  <tbody>
                    {[
                      ["POST", "/v1/chat/completions", "对话主接口，支持流式与非流式，兼容 tools / function calling"],
                      ["POST", "/v1/messages", "Anthropic 原生协议（当前无可用 Claude 模型）"],
                      ["GET", "/v1/models", "列出当前密钥可用的模型"],
                      ["GET", "/v1/health", "健康检查，无需鉴权"],
                    ].map(([m, p, d]) => (
                      <tr key={p}>
                        <td>
                          <span className={`chip ${m === "GET" ? "chip-green" : "chip-blue"}`}>{m}</span>
                        </td>
                        <td className="mono" style={{ fontSize: 12.5 }}>{p}</td>
                        <td style={{ fontSize: 13, whiteSpace: "normal" }}>{d}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="doc-code">
                <CopyButton text={code} className="btn btn-sm btn-icon doc-code-copy" />
                <pre>{code}</pre>
              </div>
              <div className="doc-sec-body">
                <p className="doc-p" style={{ fontWeight: 600, color: "var(--fg)", marginBottom: 10 }}>
                  请求头
                </p>
                <div className="doc-field-grid">
                  <div>Authorization</div>
                  <div>Bearer sk-你的密钥（必填）</div>
                  <div>Content-Type</div>
                  <div>application/json</div>
                </div>
                <p className="doc-p" style={{ fontWeight: 600, color: "var(--fg)", margin: "18px 0 10px" }}>
                  常用参数
                </p>
                <div className="doc-field-grid">
                  <div>model</div>
                  <div>模型名，必须与上架列表一致</div>
                  <div>messages</div>
                  <div>[{`{ role, content }`}]，支持 system / user / assistant</div>
                  <div>stream</div>
                  <div>true 返回 SSE 流，false 一次性返回 JSON</div>
                  <div>temperature</div>
                  <div>0–2，默认 1；推理模型不支持</div>
                  <div>max_tokens</div>
                  <div>普通模型的输出上限</div>
                  <div>max_completion_tokens</div>
                  <div>推理模型（o3 / gpt-5.x）的输出上限</div>
                </div>
                <p className="doc-p" style={{ marginTop: 14 }}>
                  流式返回是标准 SSE：每行以 <code>data: </code> 开头，delta 在{" "}
                  <code>choices[0].delta.content</code>，最后一行是 <code>data: [DONE]</code>。
                </p>
              </div>
            </Card>
          </section>

          {/* 05 计费 */}
          <section id="billing" className="doc-sec">
            <Card>
              <CardHead
                title="计费与额度"
                sub="按 token 实际用量结算，请求结束才扣费"
                icon={<Coins size={17} style={{ color: "var(--orange)" }} />}
              />
              <div className="doc-sec-body">
                <p className="doc-p">
                  输入、输出、缓存命中三类 token 分别计价，实际扣费 = 标准价 × 分组倍率。每次请求结束后按上游返回的 usage 结算，流式中断按已产生的 token 结算。
                </p>
                <p className="doc-p">
                  时段优惠：北京时间 00:00–08:00 与周末整单 8 折；月度累计消费达到档位后再叠加 0.98 / 0.95 / 0.9 折扣。所有明细可在「用量」页按请求查看，含 token 数与单笔花费。
                </p>
                <p className="doc-p">
                  余额不足直接返回 402，不会静默降级。并发上限由密钥所在分组决定，超过返回 429。
                </p>
              </div>
            </Card>
          </section>

          {/* 06 错误码 */}
          <section id="errors" className="doc-sec">
            <Card>
              <CardHead
                title="错误码排查"
                sub="按状态码对号入座，前三项占了实际问题的九成"
                icon={<ListChecks size={17} style={{ color: "var(--red)" }} />}
              />
              <div className="table-wrap">
                <table className="table wide">
                  <thead>
                    <tr>
                      <th>状态码</th>
                      <th>含义</th>
                      <th>处理方式</th>
                    </tr>
                  </thead>
                  <tbody>
                    {[
                      ["401", "密钥无效 / 已删除", "重新在「API 密钥」页创建，确认没多空格、没漏 sk- 前缀"],
                      ["402", "余额不足", "充值或兑换码充值后重试"],
                      ["403", "分组无该模型权限", "换一个该分组可用的模型，或新建密钥绑定其他分组"],
                      ["404", "模型名不存在", "模型名拼错或已下架，用 /v1/models 拉一次真实列表"],
                      ["429", "并发超限或上游限流", "降低并发，或换分组；Cline 这类工具建议串行执行"],
                      ["500", "网关内部错误", "重试一次；持续出现请带 request_id 反馈"],
                      ["502", "上游渠道异常", "渠道临时不可用，网关会自动切下一条渠道"],
                      ["200 但空内容", "推理模型参数不兼容", "把 max_tokens 换成 max_completion_tokens 再试"],
                    ].map(([code, mean, fix]) => (
                      <tr key={code}>
                        <td>
                          <span className="chip chip-red mono">{code}</span>
                        </td>
                        <td style={{ fontSize: 13 }}>{mean}</td>
                        <td style={{ fontSize: 12.5, color: "var(--muted)", whiteSpace: "normal" }}>{fix}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          </section>

          {/* 07 FAQ */}
          <section id="faq" className="doc-sec">
            <Card>
              <CardHead
                title="常见问题"
                sub="接入过程中最高频的几类"
                icon={<BookOpen size={17} style={{ color: "var(--purple)" }} />}
              />
              <div style={{ padding: "4px 0" }}>
                {[
                  [
                    "客户端里模型列表拉得到，但一发消息就报错",
                    "多半是模型名对不上，或客户端偷偷把模型名加了后缀。把模型名手填成 gpt-4.1-mini 再试；还不行就看请求记录里的报错原文。",
                  ],
                  [
                    "一直转圈不出字",
                    "先确认 base_url 带 /v1；再用同一条命令 cURL 测一次。cURL 通、客户端不通，就是客户端字段填错（最常见是少了 /v1 或多了一个斜杠）。",
                  ],
                  [
                    "接入后请求记录里一条都没有",
                    "说明请求根本没打到我们这里。典型是客户端在用自家免费额度（Cursor 的 Composer / 带后缀模型就是这样），或者覆盖地址的开关没打开。",
                  ],
                  [
                    "Cursor 提示需要订阅",
                    "免费账号 + 自备 key 时 Cursor 会禁用 Agent / Composer / ⌘K，只保留 Chat，这是它的商业策略，绕不过去。换 Cline 或订阅 Pro。",
                  ],
                  [
                    "扣费比预期高",
                    "工具类客户端（Cline、Dify 工作流）每轮会带上文件内容或历史，输入 token 天然偏大。先看「用量」页的输入 token 占比，必要时换更便宜的分组或限制上下文。",
                  ],
                  [
                    "能同时用多个客户端吗",
                    "可以。密钥不绑定设备，一个密钥给多端用是允许的；只是并发上限按密钥共享，多端同时跑大任务容易撞 429。",
                  ],
                ].map(([q, a]) => (
                  <div key={q} style={{ padding: "14px 20px", borderBottom: "1px solid var(--border-soft)" }}>
                    <p style={{ margin: "0 0 6px", fontSize: 13.5, fontWeight: 600, color: "var(--fg)" }}>{q}</p>
                    <p style={{ margin: 0, fontSize: 13, color: "var(--muted)", lineHeight: 1.85 }}>{a}</p>
                  </div>
                ))}
              </div>
            </Card>
          </section>

          {/* 08 暂不支持 */}
          <section id="unsupported" className="doc-sec">
            <Card>
              <CardHead
                title="暂不支持的工具"
                sub="不是配置问题，是网关还没这些协议，别浪费时间调试"
                icon={<AlertTriangle size={17} style={{ color: "var(--orange)" }} />}
              />
              <div style={{ padding: "4px 0" }}>
                {UNSUPPORTED.map((u) => (
                  <div key={u.name} style={{ padding: "14px 20px", borderBottom: "1px solid var(--border-soft)" }}>
                    <div className="between" style={{ marginBottom: 6 }}>
                      <p style={{ margin: 0, fontSize: 13.5, fontWeight: 600, color: "var(--fg)" }}>{u.name}</p>
                      <span className="chip chip-orange">{u.reason}</span>
                    </div>
                    <p style={{ margin: 0, fontSize: 12.5, color: "var(--muted)", lineHeight: 1.85 }}>{u.detail}</p>
                  </div>
                ))}
              </div>
              <div style={{ padding: "16px 20px 20px" }}>
                <div className="doc-callout">
                  <span>📌</span>
                  <span>
                    当前稳定可用的是 OpenAI 兼容协议这一条线：Cline、Cherry Studio、Chatbox、NextChat、Open WebUI、Dify、LobeChat、Cursor（仅 Chat）。其余 CLI 工具等协议补齐后再开放。
                  </span>
                </div>
              </div>
            </Card>
          </section>
        </div>
      </div>
    </AppShell>
  );
}
