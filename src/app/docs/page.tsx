"use client";

import { useState } from "react";
import { BookOpen, Code2, Terminal } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { Card, CardHead, CopyButton, PageHeader, Segmented } from "@/components/ui";
import { GATEWAY_BASE_URL } from "@/config/env";

const CURL = `curl ${GATEWAY_BASE_URL}/v1/chat/completions \\
  -H "Authorization: Bearer sk-你的密钥" \\
  -H "Content-Type: application/json" \\
  -d '{
    "model": "claude-sonnet-4-5",
    "stream": true,
    "messages": [{ "role": "user", "content": "你好" }]
  }'`;

const PYTHON = `from openai import OpenAI

client = OpenAI(
    base_url="${GATEWAY_BASE_URL}/v1",
    api_key="sk-你的密钥",
)

stream = client.chat.completions.create(
    model="claude-sonnet-4-5",
    messages=[{"role": "user", "content": "你好"}],
    stream=True,
)
for chunk in stream:
    print(chunk.choices[0].delta.content or "", end="")`;

const NODE = `import OpenAI from "openai";

const client = new OpenAI({
  baseURL: "${GATEWAY_BASE_URL}/v1",
  apiKey: "sk-你的密钥",
});

const stream = await client.chat.completions.create({
  model: "claude-sonnet-4-5",
  messages: [{ role: "user", content: "你好" }],
  stream: true,
});

for await (const chunk of stream) {
  process.stdout.write(chunk.choices[0]?.delta?.content ?? "");
}`;

const CLAUDE_CODE = `export ANTHROPIC_BASE_URL="${GATEWAY_BASE_URL}"
export ANTHROPIC_AUTH_TOKEN="sk-你的密钥"
claude`;

export default function DocsPage() {
  const [lang, setLang] = useState<"curl" | "python" | "node" | "claude">("curl");
  const code = { curl: CURL, python: PYTHON, node: NODE, claude: CLAUDE_CODE }[lang];

  return (
    <AppShell>
      <PageHeader title="接入文档" desc="三步完成接入：创建密钥 → 替换 base_url → 发起请求。" />

      <div className="grid grid-side" style={{ alignItems: "start" }}>
        <div className="stack">
          <Card>
            <CardHead title="快速开始" icon={<Terminal size={17} style={{ color: "var(--primary-text)" }} />} />
            <div style={{ padding: 20 }}>
              <ol style={{ margin: 0, paddingLeft: 20, fontSize: 13.5, color: "var(--fg2)", lineHeight: 2 }}>
                <li>在「API 密钥」页创建密钥，得到 <code className="mono">sk-...</code>。</li>
                <li>把客户端 <code className="mono">base_url</code> 指向 <code className="mono">{GATEWAY_BASE_URL}/v1</code>。</li>
                <li>用同一把密钥调用任意已启用模型，流式与非流式均支持。</li>
              </ol>
            </div>
          </Card>

          <Card>
            <CardHead
              title="请求示例"
              icon={<Code2 size={17} style={{ color: "var(--blue)" }} />}
              extra={
                <div className="row" style={{ gap: 8 }}>
                  <Segmented
                    size="sm"
                    value={lang}
                    onChange={setLang}
                    options={[
                      { value: "curl", label: "cURL" },
                      { value: "python", label: "Python" },
                      { value: "node", label: "Node" },
                      { value: "claude", label: "Claude Code" },
                    ]}
                  />
                  <CopyButton text={code} className="btn btn-sm btn-icon" />
                </div>
              }
            />
            <pre
              className="mono"
              style={{ margin: 0, padding: 18, fontSize: 12.5, lineHeight: 1.75, color: "var(--fg2)", overflowX: "auto", background: "var(--card2)" }}
            >
              {code}
            </pre>
          </Card>

          <Card>
            <CardHead title="接口清单" icon={<BookOpen size={17} style={{ color: "var(--purple)" }} />} />
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>方法</th>
                    <th>路径</th>
                    <th>说明</th>
                  </tr>
                </thead>
                <tbody>
                  {[
                    ["POST", "/v1/chat/completions", "OpenAI 协议，支持 stream / 非流式"],
                    ["POST", "/v1/messages", "Anthropic 协议，Claude 原生结构"],
                    ["GET", "/v1/models", "查询当前密钥可用模型"],
                    ["GET", "/health", "网关健康检查"],
                  ].map(([m, p, d]) => (
                    <tr key={p}>
                      <td><span className="chip chip-blue">{m}</span></td>
                      <td className="mono" style={{ fontSize: 12.5 }}>{p}</td>
                      <td style={{ fontSize: 13 }}>{d}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </div>

        <div className="stack">
          <Card>
            <CardHead title="鉴权与配额" />
            <div style={{ padding: "16px 20px", fontSize: 13, color: "var(--muted)", lineHeight: 1.9 }}>
              <p style={{ marginTop: 0 }}>请求头：<code className="mono">Authorization: Bearer sk-...</code></p>
              <p>密钥继承分组倍率、并发与额度上限，超额返回 429。</p>
              <p style={{ marginBottom: 0 }}>余额不足返回 402，请先充值或兑换。</p>
            </div>
          </Card>

          <Card>
            <CardHead title="错误码" />
            <div style={{ padding: "8px 0" }}>
              {[
                ["401", "密钥无效或已禁用"],
                ["402", "余额不足"],
                ["403", "分组无该模型权限"],
                ["429", "并发或限流触发"],
                ["502", "上游渠道异常"],
              ].map(([code, desc]) => (
                <div key={code} className="between" style={{ padding: "10px 20px", fontSize: 12.5 }}>
                  <span className="chip chip-red mono">{code}</span>
                  <span style={{ color: "var(--muted)" }}>{desc}</span>
                </div>
              ))}
            </div>
          </Card>

          <Card>
            <CardHead title="计费口径" />
            <div style={{ padding: "16px 20px", fontSize: 13, color: "var(--muted)", lineHeight: 1.9 }}>
              <p style={{ marginTop: 0 }}>按 <b style={{ color: "var(--fg2)" }}>输入 / 输出 / 缓存</b> 三类 token 分别计价。</p>
              <p>实际扣费 = 标准价 × 分组倍率。</p>
              <p style={{ marginBottom: 0 }}>流式中断按已产生 token 结算。</p>
            </div>
          </Card>
        </div>
      </div>
    </AppShell>
  );
}
