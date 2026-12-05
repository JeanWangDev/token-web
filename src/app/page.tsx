"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  Copy,
  Gauge,
  KeyRound,
  Layers,
  LineChart,
  Lock,
  Plug,
  Shuffle,
  Sparkles,
  Terminal,
  Wallet,
} from "lucide-react";
import { Logo, BRAND_NAME } from "@/components/brand";
import { useI18n } from "@/lib/i18n";
import { getToken } from "@/utils/auth-cookie";
import { LANDING_FACTS, LANDING_MODELS, LANDING_PRICING, LANDING_SCENES } from "@/data/landing";

const money = (v: number) => (v >= 1 ? v.toFixed(2) : v >= 0.1 ? v.toFixed(3) : v.toFixed(4));

const ctx = (n: number) =>
  n >= 1_000_000 ? `${Math.round(n / 1_048_576)}M` : `${Math.round(n / 1024)}K`;

const BASE = "https://token.aipassly.com/v1";

const SNIPPETS = {
  curl: `curl ${BASE}/chat/completions \\
  -H "Authorization: Bearer $STARFLOW_KEY" \\
  -H "Content-Type: application/json" \\
  -d '{
    "model": "deepseek-v4-pro",
    "messages": [{ "role": "user", "content": "把这份合同的风险点摘出来" }],
    "stream": true
  }'`,
  python: `from openai import OpenAI
import os

client = OpenAI(
    base_url="${BASE}",
    api_key=os.environ["STARFLOW_KEY"],
)

stream = client.chat.completions.create(
    model="qwen4-max",          # 换模型只改这一行
    messages=[{"role": "user", "content": "写一个网关限流方案"}],
    stream=True,
)`,
  node: `import OpenAI from "openai";

const client = new OpenAI({
  baseURL: "${BASE}",
  apiKey: process.env.STARFLOW_KEY,
});

const res = await client.chat.completions.create({
  model: "deepseek-flash",
  messages: [{ role: "user", content: "把这段日志归类" }],
});`,
};

export default function LandingPage() {
  const { lang } = useI18n();
  const zh = lang === "zh";
  const [scrolled, setScrolled] = useState(false);
  const [tab, setTab] = useState<keyof typeof SNIPPETS>("curl");
  const [copied, setCopied] = useState(false);
  const [signed, setSigned] = useState(false);

  useEffect(() => {
    setSigned(!!getToken());
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const copy = async () => {
    await navigator.clipboard.writeText(SNIPPETS[tab]);
    setCopied(true);
    setTimeout(() => setCopied(false), 1400);
  };

  const rows = useMemo(
    () =>
      LANDING_MODELS.filter((m) => m.hot)
        .concat(LANDING_MODELS.filter((m) => !m.hot))
        .slice(0, 5),
    [],
  );

  const why = [
    {
      icon: Plug,
      zh: {
        title: "一次接入，覆盖全部模型",
        body: "同一套 OpenAI / Anthropic 协议打到同一个域名，SDK 不用换，新增模型当天就能用。",
      },
      en: {
        title: "One integration, every model",
        body: "The same OpenAI / Anthropic protocol hits one hostname. New models arrive without a code change.",
      },
    },
    {
      icon: Wallet,
      zh: {
        title: "按 token 结算，没有套餐套路",
        body: "输入、输出、缓存分别计价，命中缓存按缓存价算。账单能复盘到每一次调用。",
      },
      en: {
        title: "Billed per token, no bundles",
        body: "Input, output and cache are priced apart. Every line of the bill traces back to a request.",
      },
    },
    {
      icon: Shuffle,
      zh: {
        title: "上游抖动时自动兜底",
        body: "同一模型的多条上游按健康度排序，失败重试不计费，5xx 与超时由网关吃掉。",
      },
      en: {
        title: "Fails over before you notice",
        body: "Upstreams are ranked by health; retries are never billed, and 5xx/timeouts stop at the gateway.",
      },
    },
  ];

  const faq = [
    {
      zh: {
        q: "请求会经过你们留存吗？",
        a: "默认只记录计费所需的元数据：模型、token 数、耗时、状态码。对话内容不落库，排查时能看到的只有脱敏后的错误信息。",
      },
      en: {
        q: "Do you store my prompts?",
        a: "Only billing metadata: model, token counts, latency, status. Message bodies are not persisted; debugging only sees redacted error text.",
      },
    },
    {
      zh: {
        q: "支持哪些协议？",
        a: "OpenAI Chat Completions、OpenAI Responses、Anthropic Messages 三种端点，同一个 Key 通用，流式与工具调用都支持。",
      },
      en: {
        q: "Which protocols work?",
        a: "OpenAI Chat Completions, OpenAI Responses and Anthropic Messages — one key, streaming and tool calls included.",
      },
    },
    {
      zh: {
        q: "失败和重试怎么计费？",
        a: "我方原因造成的 5xx、超时不计费；上游失败自动重试，重试部分不重复计费；流式中断按已生成并回传的 token 计。",
      },
      en: {
        q: "How are failures billed?",
        a: "Our 5xx and timeouts are free. Upstream retries are not double-charged; a broken stream bills only tokens already delivered.",
      },
    },
    {
      zh: {
        q: "能开发票、能退款吗？",
        a: "控制台支持余额充值、订单查询、开票申请与退款申请，企业客户可走对公转账与合同流程。",
      },
      en: {
        q: "Invoices and refunds?",
        a: "Recharge, orders, invoices and refunds all live in the console; enterprise accounts can use contracts and bank transfer.",
      },
    },
  ];

  return (
    <div className="lp">
      <header className="lp-nav" data-solid={scrolled}>
        <div className="lp-wrap lp-nav-in">
          <Link href="/" className="lp-brand">
            <Logo size={26} radius={0.28} />
            <b>{BRAND_NAME}</b>
            <i>GATEWAY</i>
          </Link>
          <nav>
            <a href="#why">{zh ? "为什么" : "Why"}</a>
            <a href="#models">{zh ? "模型与价格" : "Models"}</a>
            <a href="#pricing">{zh ? "计价规则" : "Pricing"}</a>
            <a href="#start">{zh ? "接入" : "Get started"}</a>
            <Link href="/docs">{zh ? "文档" : "Docs"}</Link>
          </nav>
          <div className="lp-nav-act">
            <Link href={signed ? "/dashboard" : "/login"} className="lp-ghost">
              {signed ? (zh ? "控制台" : "Console") : zh ? "登录" : "Sign in"}
            </Link>
            <Link href={signed ? "/keys" : "/register"} className="lp-cta-sm">
              {signed ? (zh ? "创建密钥" : "Create key") : zh ? "免费注册" : "Start free"}
            </Link>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="lp-hero">
        <div className="lp-hero-grid" aria-hidden />
        <div className="lp-hero-glow" aria-hidden />
        <div className="lp-wrap lp-hero-in">
          <div className="lp-hero-copy">
            <span className="lp-eyebrow">
              <i /> {zh ? "统一推理入口 · 按量计费" : "Unified inference · metered per token"}
            </span>
            <h1>
              {zh ? (
                <>
                  一个密钥，
                  <br />
                  接住每一条
                  <em>推理请求</em>。
                </>
              ) : (
                <>
                  One key that
                  <br />
                  catches every
                  <em> inference call</em>.
                </>
              )}
            </h1>
            <p>
              {zh
                ? "DeepSeek 与通义全系收在同一个 OpenAI 兼容端点上。价格按 token 结算，换模型只改一个字段，账单精确到每一次调用。"
                : "DeepSeek and the full Qwen line behind one OpenAI-compatible endpoint. Priced per token, switched with a single field, billed down to each call."}
            </p>
            <div className="lp-hero-act">
              <Link href="/register" className="lp-cta">
                {zh ? "免费注册，立刻试用" : "Create an account"} <ArrowRight size={15} />
              </Link>
              <Link href="/models" className="lp-ghost-dark">
                {zh ? "先看模型与价格" : "See models & pricing"}
              </Link>
            </div>
            <ul className="lp-hero-notes">
              {(zh
                ? ["无需预付，充值即用", "5 分钟完成接入", "失败重试不计费"]
                : ["No prepaid commitment", "Live in five minutes", "Failed retries are free"]
              ).map((x) => (
                <li key={x}>
                  <Check size={12} /> {x}
                </li>
              ))}
            </ul>
          </div>

          <div className="lp-term">
            <div className="lp-term-head">
              <span className="dots">
                <i />
                <i />
                <i />
              </span>
              <div className="lp-term-tabs">
                {(Object.keys(SNIPPETS) as (keyof typeof SNIPPETS)[]).map((k) => (
                  <button key={k} data-on={tab === k} onClick={() => setTab(k)}>
                    {k}
                  </button>
                ))}
              </div>
              <button className="lp-term-copy" onClick={copy}>
                {copied ? <Check size={12} /> : <Copy size={12} />}
                {copied ? (zh ? "已复制" : "Copied") : zh ? "复制" : "Copy"}
              </button>
            </div>
            <pre className="lp-term-body">{SNIPPETS[tab]}</pre>
            <div className="lp-term-foot">
              <span>
                <i className="ok" /> 200 · stream
              </span>
              <span>ttft 0.42s</span>
              <span>1.9k tokens</span>
              <span>$0.0041</span>
            </div>
          </div>
        </div>
      </section>

      {/* 数据带 */}
      <section className="lp-facts">
        <div className="lp-wrap lp-facts-in">
          {[
            { k: String(LANDING_FACTS.models).padStart(2, "0"), v: zh ? "在架模型" : "models live" },
            { k: String(LANDING_FACTS.vendors).padStart(2, "0"), v: zh ? "上游厂商" : "upstream vendors" },
            { k: ctx(LANDING_FACTS.maxCtx), v: zh ? "最长上下文" : "max context" },
            { k: `$${money(LANDING_FACTS.cheapest)}`, v: zh ? "最低输入价 / 1M" : "lowest input / 1M" },
            { k: "03", v: zh ? "协议端点" : "endpoints" },
          ].map((f) => (
            <div key={f.v}>
              <b>{f.k}</b>
              <span>{f.v}</span>
            </div>
          ))}
        </div>
      </section>

      {/* 为什么 */}
      <section className="lp-sec" id="why">
        <div className="lp-wrap">
          <div className="lp-sec-head">
            <span className="lp-kicker">{zh ? "为什么还要一层网关" : "Why a gateway"}</span>
            <h2>{zh ? "模型会换，接入层不该跟着重写。" : "Models change. Your integration shouldn't."}</h2>
            <p>
              {zh
                ? "把厂商差异收在网关里：协议、计费口径、重试策略、健康探测。业务侧只需要一个 base_url。"
                : "Vendor quirks live in the gateway: protocol shape, billing units, retries, health probes. Your app only needs a base_url."}
            </p>
          </div>
          <div className="lp-cards3">
            {why.map((w) => (
              <article key={w.zh.title}>
                <span className="ic">
                  <w.icon size={17} />
                </span>
                <h3>{zh ? w.zh.title : w.en.title}</h3>
                <p>{zh ? w.zh.body : w.en.body}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* 模型速览 */}
      <section className="lp-sec lp-sec-alt" id="models">
        <div className="lp-wrap">
          <div className="lp-sec-head lp-split">
            <div>
              <span className="lp-kicker">{zh ? "模型矩阵" : "Model matrix"}</span>
              <h2>{zh ? "先把价格摊开看。" : "Prices, out in the open."}</h2>
              <p>
                {zh
                  ? "美元 / 每百万 tokens。缓存命中另有低价，谷时（00:00–08:00）整体再打 8 折。"
                  : "USD per million tokens. Cache hits bill lower, and 00:00–08:00 carries a further 20% off."}
              </p>
            </div>
            <Link href="/models" className="lp-link">
              {zh ? "完整矩阵 · 延迟与能力画像" : "Full matrix"} <ArrowUpRight size={14} />
            </Link>
          </div>

          <div className="lp-table">
            <div className="lp-tr lp-th">
              <span>{zh ? "模型" : "Model"}</span>
              <span>{zh ? "定位" : "Role"}</span>
              <span>{zh ? "上下文" : "Context"}</span>
              <span>{zh ? "输入" : "Input"}</span>
              <span>{zh ? "输出" : "Output"}</span>
              <span>{zh ? "缓存" : "Cache"}</span>
            </div>
            {rows.map((m) => (
              <Link key={m.name} href="/models" className="lp-tr">
                <span className="lp-mname">
                  <b>{m.name}</b>
                  <i data-v={m.vendor}>{m.vendor}</i>
                </span>
                <span className="lp-role">{zh ? m.zh.for : m.en.for}</span>
                <span className="mono">{ctx(m.ctx)}</span>
                <span className="mono strong">${money(m.input)}</span>
                <span className="mono">${money(m.output)}</span>
                <span className="mono dim">${money(m.cache)}</span>
              </Link>
            ))}
          </div>
          <p className="lp-foot-note">
            {zh
              ? "共 7 个模型（含 2 个命名兼容别名），全部共享同一把密钥。"
              : "Seven models, two of them name-compatible aliases. All share one key."}
          </p>
        </div>
      </section>

      {/* 计价 */}
      <section className="lp-sec" id="pricing">
        <div className="lp-wrap">
          <div className="lp-sec-head">
            <span className="lp-kicker">{zh ? "计价规则" : "How billing works"}</span>
            <h2>{zh ? "三层折扣，规则写在明面上。" : "Three discount layers, all documented."}</h2>
          </div>
          <div className="lp-price-grid">
            <article>
              <span className="ic">
                <LineChart size={17} />
              </span>
              <h3>{zh ? "分时价格" : "Time-of-day"}</h3>
              <p className="big">
                00:00–08:00 <em>×0.8</em>
              </p>
              <p>
                {zh
                  ? "按调用开始时刻判定时段，UTC+8；节假日按谷时计。夜间批处理、离线标注放到谷时跑，直接省两成。"
                  : "Decided at request start, UTC+8; holidays bill off-peak. Nightly batches and offline labeling cost 20% less."}
              </p>
            </article>
            <article>
              <span className="ic">
                <Gauge size={17} />
              </span>
              <h3>{zh ? "月累计阶梯" : "Monthly tiers"}</h3>
              <div className="lp-tiers">
                {LANDING_PRICING.tiers.map((t) => (
                  <div key={t.from}>
                    <span>{t.from === 0 ? "< $500" : `≥ $${t.from.toLocaleString()}`}</span>
                    <b>{t.factor === 1 ? (zh ? "标准价" : "list") : `${+(t.factor * 10).toFixed(1)}${zh ? " 折" : "×"}`}</b>
                  </div>
                ))}
              </div>
              <p>{zh ? "当月累计消费越高，下一档自动生效，不需要申请。" : "Tiers apply automatically as monthly spend grows."}</p>
            </article>
            <article>
              <span className="ic">
                <Layers size={17} />
              </span>
              <h3>{zh ? "缓存与长上下文" : "Cache & long context"}</h3>
              <p className="big">{zh ? "缓存读 ≈ 输入价 1/10" : "cache read ≈ 1/10 input"}</p>
              <p>
                {zh
                  ? "同一前缀 5 分钟内的重复上下文按缓存价计；上下文窗口最大到 1M，长文档不必切段硬塞。"
                  : "Repeated prefixes inside 5 minutes bill at cache rate. Context up to 1M tokens, so long docs don't need chunking."}
              </p>
            </article>
          </div>

          <div className="lp-example">
            <div className="lp-example-l">
              <h4>{zh ? "算一笔账" : "Worked example"}</h4>
              <p>
                {zh
                  ? "每天 1,000 次调用，平均输入 2,000 / 输出 600 tokens，跑 deepseek-flash，30% 落在谷时。"
                  : "1,000 calls a day, 2,000 input / 600 output tokens on deepseek-flash, 30% off-peak."}
              </p>
            </div>
            <div className="lp-example-r">
              <div>
                <span>{zh ? "单次" : "per call"}</span>
                <b>$0.0013</b>
              </div>
              <div>
                <span>{zh ? "每天" : "per day"}</span>
                <b>$1.32</b>
              </div>
              <div data-accent="true">
                <span>{zh ? "每月（折后）" : "per month"}</span>
                <b>$37.2</b>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 接入 */}
      <section className="lp-sec lp-sec-dark" id="start">
        <div className="lp-wrap">
          <div className="lp-sec-head">
            <span className="lp-kicker">{zh ? "接入" : "Get started"}</span>
            <h2>{zh ? "三步，十分钟以内。" : "Three steps, under ten minutes."}</h2>
          </div>
          <div className="lp-steps">
            {[
              {
                n: "01",
                t: zh ? "注册账号" : "Sign up",
                d: zh ? "邮箱即可，不需要企业资质。" : "Email only, no paperwork.",
                icon: KeyRound,
              },
              {
                n: "02",
                t: zh ? "创建密钥" : "Create a key",
                d: zh ? "按团队分配额度与并发，可随时吊销。" : "Set quota and concurrency per team, revoke anytime.",
                icon: Lock,
              },
              {
                n: "03",
                t: zh ? "改 base_url" : "Point base_url",
                d: zh ? "模型名换成目录里的名字，其余代码不动。" : "Swap the model name; leave the rest alone.",
                icon: Terminal,
              },
            ].map((s) => (
              <div key={s.n} className="lp-step">
                <span className="n">{s.n}</span>
                <s.icon size={16} />
                <h3>{s.t}</h3>
                <p>{s.d}</p>
              </div>
            ))}
          </div>

          <div className="lp-code">
            <div className="lp-code-head">
              <span>base_url · {BASE}</span>
              <Link href="/register" className="lp-link light">
                {zh ? "拿一把密钥" : "Get a key"} <ArrowRight size={13} />
              </Link>
            </div>
            <pre>{SNIPPETS.python}</pre>
          </div>
        </div>
      </section>

      {/* 场景 */}
      <section className="lp-sec">
        <div className="lp-wrap">
          <div className="lp-sec-head">
            <span className="lp-kicker">{zh ? "为谁做的" : "Who it's for"}</span>
            <h2>{zh ? "三种人，三种用法。" : "Three kinds of teams, three ways to use it."}</h2>
          </div>
          <div className="lp-scenes">
            {LANDING_SCENES.map((s) => (
              <article key={s.tag}>
                <span className="tag">{s.tag}</span>
                <h3>{zh ? s.zh.title : s.en.title}</h3>
                <p>{zh ? s.zh.line : s.en.line}</p>
                <ul>
                  {s.points.map((p) => (
                    <li key={p.zh}>
                      <Check size={12} /> {zh ? p.zh : p.en}
                    </li>
                  ))}
                </ul>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* 企业 */}
      <section className="lp-ent">
        <div className="lp-wrap lp-ent-in">
          <div>
            <span className="lp-kicker">ENTERPRISE</span>
            <h2>{zh ? "要合同、要专线、要私有化？" : "Contracts, dedicated lines, private deployment?"}</h2>
            <p>
              {zh
                ? "对公转账、增值税专票、SLA 与专线接入都可以谈；也可以只买这一层网关，模型继续走你们自己的账号。"
                : "Bank transfer, VAT invoices, SLA and dedicated links are on the table. Or take the gateway only and keep your own vendor accounts."}
            </p>
          </div>
          <div className="lp-ent-act">
            <Link href="/enterprise" className="lp-cta">
              {zh ? "查看企业合作" : "Enterprise options"} <ArrowRight size={15} />
            </Link>
            <Link href="/docs" className="lp-ghost-dark">
              {zh ? "读接入文档" : "Read the docs"}
            </Link>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="lp-sec">
        <div className="lp-wrap lp-faq-wrap">
          <div className="lp-sec-head">
            <span className="lp-kicker">FAQ</span>
            <h2>{zh ? "常被问到的四件事。" : "Four things people ask first."}</h2>
          </div>
          <div className="lp-faq">
            {faq.map((f) => (
              <details key={f.zh.q}>
                <summary>
                  {zh ? f.zh.q : f.en.q}
                  <i>+</i>
                </summary>
                <p>{zh ? f.zh.a : f.en.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* 收尾 */}
      <section className="lp-final">
        <div className="lp-wrap lp-final-in">
          <span className="ic">
            <Sparkles size={18} />
          </span>
          <h2>{zh ? "先把第一个请求跑通。" : "Get the first request through."}</h2>
          <p>
            {zh
              ? "注册后发一条请求，账单、日志、延迟当场就能看到；不用先谈套餐。"
              : "Sign up, fire one request, and watch the bill, log and latency land. No plans to negotiate."}
          </p>
          <div className="lp-hero-act">
            <Link href="/register" className="lp-cta">
              {zh ? "免费注册" : "Create account"} <ArrowRight size={15} />
            </Link>
            <Link href="/models" className="lp-ghost">
              {zh ? "浏览模型矩阵" : "Browse models"}
            </Link>
          </div>
        </div>
      </section>

      <footer className="lp-footer">
        <div className="lp-wrap lp-footer-in">
          <div className="lp-footer-brand">
            <Link href="/" className="lp-brand">
              <Logo size={24} radius={0.28} />
              <b>{BRAND_NAME}</b>
            </Link>
            <p>{zh ? "统一大模型网关 · 按量计费" : "Unified LLM gateway · metered billing"}</p>
          </div>
          <div className="lp-footer-cols">
            <div>
              <span>{zh ? "产品" : "Product"}</span>
              <Link href="/models">{zh ? "模型矩阵" : "Models"}</Link>
              <Link href="/keys">{zh ? "接入密钥" : "API keys"}</Link>
              <Link href="/usage">{zh ? "调用日志" : "Usage"}</Link>
              <Link href="/image">{zh ? "AI 绘画" : "Image"}</Link>
            </div>
            <div>
              <span>{zh ? "资源" : "Resources"}</span>
              <Link href="/docs">{zh ? "接入文档" : "Docs"}</Link>
              <Link href="/enterprise">{zh ? "企业合作" : "Enterprise"}</Link>
              <Link href="/billing">{zh ? "余额与账单" : "Billing"}</Link>
            </div>
            <div>
              <span>{zh ? "合规" : "Legal"}</span>
              <Link href="/docs">{zh ? "服务条款" : "Terms"}</Link>
              <Link href="/docs">{zh ? "隐私说明" : "Privacy"}</Link>
              <Link href="/invoices">{zh ? "发票" : "Invoices"}</Link>
            </div>
          </div>
        </div>
        <div className="lp-wrap lp-footer-base">
          <span>© 2026 {BRAND_NAME}</span>
          <span>{zh ? "价格单位 USD / 1M tokens · 时区 UTC+8" : "USD per 1M tokens · UTC+8"}</span>
        </div>
      </footer>

      <style>{`
        .lp { --ink: #0a0f0d; background: var(--card); color: var(--fg); }
        .lp-wrap { width: min(1180px, calc(100% - 48px)); margin: 0 auto; }
        .mono { font-family: var(--font-mono); }

        .lp-nav { position: fixed; inset: 0 0 auto; z-index: 60; border-bottom: 1px solid transparent; transition: background .25s var(--ease), border-color .25s; }
        .lp-nav[data-solid="true"] { background: rgba(255,255,255,.86); backdrop-filter: saturate(180%) blur(14px); border-bottom-color: var(--border); }
        .lp-nav-in { display: flex; align-items: center; gap: 30px; height: 64px; }
        .lp-brand { display: inline-flex; align-items: center; gap: 9px; text-decoration: none; color: #eaf2ef; }
        .lp-brand b { font-size: 15px; letter-spacing: -.02em; }
        .lp-brand i { font-style: normal; font-family: var(--font-mono); font-size: 8.5px; letter-spacing: .16em; color: rgba(234,242,239,.5); border: 1px solid rgba(234,242,239,.22); padding: 2px 5px; border-radius: 4px; }
        .lp-nav[data-solid="true"] .lp-brand { color: var(--fg); }
        .lp-nav[data-solid="true"] .lp-brand i { color: var(--muted2); border-color: var(--border); }
        .lp-nav[data-solid="true"] .lp-ghost { color: var(--fg2); }
        .lp-nav[data-solid="true"] .lp-ghost:hover { color: var(--fg); }
        .lp-nav nav { display: flex; gap: 22px; margin-left: 8px; }
        .lp-nav nav a { font-size: 12.5px; color: rgba(234,242,239,.66); text-decoration: none; padding: 4px 0; border-bottom: 1px solid transparent; }
        .lp-nav nav a:hover { color: #fff; border-bottom-color: #fff; }
        .lp-nav[data-solid="true"] nav a { color: var(--fg2); }
        .lp-nav[data-solid="true"] nav a:hover { color: var(--fg); border-bottom-color: var(--fg); }
        .lp-nav-act { margin-left: auto; display: flex; align-items: center; gap: 16px; }
        .lp-ghost { font-size: 12.5px; color: rgba(234,242,239,.72); text-decoration: none; }
        .lp-ghost:hover { color: #fff; }
        .lp-cta-sm { font-size: 12.5px; font-weight: 600; text-decoration: none; color: #04231d; background: #37e0bf; padding: 8px 14px; border-radius: 8px; }
        .lp-cta-sm:hover { background: #5aecd0; }

        .lp-hero { position: relative; overflow: hidden; background: var(--ink); color: #eaf2ef; padding: 148px 0 96px; }
        .lp-hero-grid { position: absolute; inset: 0; background-image: linear-gradient(rgba(255,255,255,.045) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.045) 1px, transparent 1px); background-size: 64px 64px; -webkit-mask-image: radial-gradient(120% 90% at 50% 0%, #000 30%, transparent 78%); mask-image: radial-gradient(120% 90% at 50% 0%, #000 30%, transparent 78%); }
        .lp-hero-glow { position: absolute; width: 900px; height: 620px; right: -180px; top: -220px; background: radial-gradient(closest-side, rgba(15,185,160,.32), transparent 70%); }
        .lp-hero-in { position: relative; display: grid; grid-template-columns: minmax(0, 1.02fr) minmax(0, .98fr); gap: 56px; align-items: center; }
        .lp-eyebrow { display: inline-flex; align-items: center; gap: 8px; font-family: var(--font-mono); font-size: 10.5px; letter-spacing: .14em; text-transform: uppercase; color: #7fd6c4; }
        .lp-eyebrow i { width: 5px; height: 5px; border-radius: 50%; background: #37e0bf; box-shadow: 0 0 0 4px rgba(55,224,191,.16); }
        .lp-hero h1 { margin: 20px 0 22px; font-size: clamp(34px, 4.4vw, 60px); line-height: 1.08; letter-spacing: -.045em; font-weight: 650; color: #f4faf8; }
        .lp-hero h1 em { font-style: normal; color: #4fe0c0; }
        .lp-hero p { max-width: 470px; font-size: 14px; line-height: 1.85; color: rgba(234,242,239,.72); }
        .lp-hero-act { display: flex; align-items: center; gap: 16px; margin-top: 30px; flex-wrap: wrap; }
        .lp-cta { display: inline-flex; align-items: center; gap: 8px; background: #37e0bf; color: #04231d; font-size: 13.5px; font-weight: 650; padding: 12px 18px; border-radius: 10px; text-decoration: none; transition: transform .2s var(--ease), background .2s; }
        .lp-cta:hover { background: #5aecd0; transform: translateY(-1px); }
        .lp-ghost-dark { font-size: 13px; color: rgba(234,242,239,.8); text-decoration: none; border-bottom: 1px solid rgba(234,242,239,.28); padding-bottom: 2px; }
        .lp-ghost-dark:hover { color: #fff; border-bottom-color: #fff; }
        .lp-hero-notes { display: flex; flex-wrap: wrap; gap: 16px; margin: 26px 0 0; padding: 0; list-style: none; }
        .lp-hero-notes li { display: inline-flex; align-items: center; gap: 6px; font-size: 11.5px; color: rgba(234,242,239,.58); }
        .lp-hero-notes svg { color: #37e0bf; }

        .lp-term { background: rgba(9,16,14,.86); border: 1px solid rgba(255,255,255,.1); border-radius: 14px; box-shadow: 0 40px 80px -40px rgba(0,0,0,.9), inset 0 1px 0 rgba(255,255,255,.06); overflow: hidden; }
        .lp-term-head { display: flex; align-items: center; gap: 12px; padding: 10px 12px; border-bottom: 1px solid rgba(255,255,255,.07); }
        .lp-term-head .dots { display: inline-flex; gap: 5px; }
        .lp-term-head .dots i { width: 7px; height: 7px; border-radius: 50%; background: rgba(255,255,255,.18); }
        .lp-term-tabs { display: flex; gap: 2px; margin-left: 4px; }
        .lp-term-tabs button { background: none; border: 0; color: rgba(234,242,239,.5); font-family: var(--font-mono); font-size: 10.5px; padding: 4px 8px; border-radius: 5px; cursor: pointer; }
        .lp-term-tabs button[data-on="true"] { color: #37e0bf; background: rgba(55,224,191,.1); }
        .lp-term-copy { margin-left: auto; display: inline-flex; align-items: center; gap: 5px; background: none; border: 1px solid rgba(255,255,255,.12); color: rgba(234,242,239,.68); font-size: 10.5px; padding: 4px 8px; border-radius: 6px; cursor: pointer; }
        .lp-term-body { margin: 0; padding: 16px 16px 18px; font-family: var(--font-mono); font-size: 11.5px; line-height: 1.85; color: #b9d6cf; white-space: pre-wrap; word-break: break-word; min-height: 226px; }
        .lp-term-foot { display: flex; gap: 16px; padding: 9px 14px; border-top: 1px solid rgba(255,255,255,.07); font-family: var(--font-mono); font-size: 10px; color: rgba(234,242,239,.45); }
        .lp-term-foot .ok { display: inline-block; width: 5px; height: 5px; border-radius: 50%; background: #37e0bf; margin-right: 5px; }

        .lp-facts { background: var(--ink); border-top: 1px solid rgba(255,255,255,.08); }
        .lp-facts-in { display: grid; grid-template-columns: repeat(5, 1fr); border-left: 1px solid rgba(255,255,255,.08); }
        .lp-facts-in > div { padding: 22px 20px 26px; border-right: 1px solid rgba(255,255,255,.08); }
        .lp-facts-in b { display: block; font-family: var(--font-mono); font-size: 24px; font-weight: 600; letter-spacing: -.03em; color: #f2faf7; }
        .lp-facts-in span { display: block; margin-top: 5px; font-size: 10.5px; letter-spacing: .04em; color: rgba(234,242,239,.5); }

        .lp-sec { padding: 92px 0; }
        .lp-sec-alt { background: var(--card2); border-block: 1px solid var(--border); }
        .lp-sec-dark { background: var(--ink); color: #eaf2ef; }
        .lp-sec-head { max-width: 660px; }
        .lp-sec-head.lp-split { display: flex; align-items: flex-end; justify-content: space-between; gap: 24px; max-width: none; }
        .lp-kicker { display: inline-block; font-family: var(--font-mono); font-size: 10px; letter-spacing: .18em; text-transform: uppercase; color: var(--primary-text); }
        .lp-sec-dark .lp-kicker { color: #37e0bf; }
        .lp-sec h2 { margin: 14px 0 12px; font-size: clamp(24px, 2.6vw, 34px); line-height: 1.18; letter-spacing: -.035em; font-weight: 640; }
        .lp-sec-head p { font-size: 13.5px; line-height: 1.85; color: var(--muted); }
        .lp-sec-dark .lp-sec-head p { color: rgba(234,242,239,.62); }
        .lp-link { display: inline-flex; align-items: center; gap: 6px; font-size: 12.5px; color: var(--primary-text); text-decoration: none; white-space: nowrap; padding-bottom: 2px; border-bottom: 1px solid transparent; }
        .lp-link:hover { border-bottom-color: var(--primary-text); }
        .lp-link.light { color: #37e0bf; }

        .lp-cards3 { display: grid; grid-template-columns: repeat(3, 1fr); gap: 16px; margin-top: 38px; }
        .lp-cards3 article { padding: 24px 22px 26px; border: 1px solid var(--border); border-radius: 14px; background: var(--card); box-shadow: var(--shadow-xs); }
        .lp-cards3 .ic, .lp-price-grid .ic, .lp-final .ic { display: inline-flex; align-items: center; justify-content: center; width: 34px; height: 34px; border-radius: 9px; background: var(--primary-soft); color: var(--primary-text); }
        .lp-cards3 h3 { margin: 16px 0 8px; font-size: 15px; font-weight: 620; letter-spacing: -.01em; }
        .lp-cards3 p { font-size: 12.5px; line-height: 1.8; color: var(--muted); }

        .lp-table { margin-top: 34px; border: 1px solid var(--border); border-radius: 14px; background: var(--card); overflow: hidden; }
        .lp-tr { display: grid; grid-template-columns: 1.5fr 2.2fr .7fr .7fr .7fr .7fr; align-items: center; gap: 12px; padding: 15px 20px; border-top: 1px solid var(--border-soft); text-decoration: none; color: inherit; font-size: 12.5px; }
        .lp-tr:first-child { border-top: 0; }
        a.lp-tr:hover { background: var(--card2); }
        .lp-th { background: var(--card2); font-size: 10.5px; letter-spacing: .06em; text-transform: uppercase; color: var(--muted2); font-family: var(--font-mono); }
        .lp-mname { display: flex; align-items: center; gap: 8px; }
        .lp-mname b { font-size: 13px; font-weight: 620; }
        .lp-mname i { font-style: normal; font-size: 9px; letter-spacing: .04em; padding: 1px 5px; border-radius: 4px; background: var(--card2); border: 1px solid var(--border); color: var(--muted2); }
        .lp-mname i[data-v="Alibaba"] { color: #b45309; background: #fff7ed; border-color: #fed7aa; }
        .lp-mname i[data-v="DeepSeek"] { color: #1d4ed8; background: #eff4ff; border-color: #c7d7fe; }
        .lp-role { color: var(--muted); }
        .lp-tr .strong { font-weight: 600; color: var(--fg); }
        .lp-tr .dim { color: var(--muted2); }
        .lp-foot-note { margin-top: 14px; font-size: 11.5px; color: var(--muted2); }

        .lp-price-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 16px; margin-top: 36px; }
        .lp-price-grid article { padding: 22px; border: 1px solid var(--border); border-radius: 14px; background: var(--card); }
        .lp-price-grid h3 { margin: 14px 0 10px; font-size: 14px; font-weight: 620; }
        .lp-price-grid p { font-size: 12.5px; line-height: 1.8; color: var(--muted); }
        .lp-price-grid p.big { font-family: var(--font-mono); font-size: 16px; color: var(--fg); letter-spacing: -.02em; }
        .lp-price-grid p.big em { font-style: normal; color: var(--primary-text); }
        .lp-tiers { display: grid; gap: 6px; margin: 2px 0 12px; }
        .lp-tiers > div { display: flex; align-items: baseline; justify-content: space-between; padding: 6px 0; border-bottom: 1px dashed var(--border-soft); font-size: 12px; }
        .lp-tiers span { color: var(--muted); font-family: var(--font-mono); }
        .lp-tiers b { font-weight: 620; color: var(--fg); }
        .lp-example { display: grid; grid-template-columns: 1fr 1.1fr; gap: 22px; align-items: center; margin-top: 18px; padding: 22px 24px; border: 1px solid var(--border); border-radius: 14px; background: var(--card2); }
        .lp-example h4 { margin: 0 0 6px; font-size: 13.5px; font-weight: 620; }
        .lp-example p { font-size: 12px; line-height: 1.8; color: var(--muted); }
        .lp-example-r { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; }
        .lp-example-r > div { padding: 12px 14px; border-radius: 10px; background: var(--card); border: 1px solid var(--border); }
        .lp-example-r > div[data-accent="true"] { background: var(--primary-soft); border-color: var(--ring); }
        .lp-example-r span { display: block; font-size: 10px; color: var(--muted2); }
        .lp-example-r b { font-family: var(--font-mono); font-size: 16px; letter-spacing: -.02em; }
        .lp-example-r > div[data-accent="true"] b { color: var(--primary-text); }

        .lp-steps { display: grid; grid-template-columns: repeat(3, 1fr); gap: 16px; margin: 36px 0 22px; }
        .lp-step { padding: 22px; border: 1px solid rgba(255,255,255,.1); border-radius: 14px; background: rgba(255,255,255,.03); }
        .lp-step .n { font-family: var(--font-mono); font-size: 10.5px; color: #37e0bf; letter-spacing: .1em; }
        .lp-step svg { display: block; margin: 14px 0 10px; color: #9fd8cd; }
        .lp-step h3 { margin: 0 0 6px; font-size: 14px; font-weight: 620; }
        .lp-step p { font-size: 12px; line-height: 1.75; color: rgba(234,242,239,.6); }
        .lp-code { border: 1px solid rgba(255,255,255,.1); border-radius: 14px; background: rgba(255,255,255,.03); overflow: hidden; }
        .lp-code-head { display: flex; align-items: center; justify-content: space-between; gap: 14px; padding: 11px 16px; border-bottom: 1px solid rgba(255,255,255,.08); font-family: var(--font-mono); font-size: 10.5px; color: rgba(234,242,239,.55); }
        .lp-code pre { margin: 0; padding: 18px 16px; font-family: var(--font-mono); font-size: 11.5px; line-height: 1.85; color: #b9d6cf; white-space: pre-wrap; }

        .lp-scenes { display: grid; grid-template-columns: repeat(3, 1fr); gap: 16px; margin-top: 36px; }
        .lp-scenes article { position: relative; padding: 26px 22px; border: 1px solid var(--border); border-radius: 14px; background: var(--card); }
        .lp-scenes .tag { position: absolute; top: 20px; right: 20px; font-family: var(--font-mono); font-size: 10px; color: var(--muted2); letter-spacing: .1em; }
        .lp-scenes h3 { margin: 0 0 8px; font-size: 15px; font-weight: 620; }
        .lp-scenes p { font-size: 12.5px; line-height: 1.8; color: var(--muted); min-height: 44px; }
        .lp-scenes ul { margin: 14px 0 0; padding: 14px 0 0; border-top: 1px solid var(--border-soft); list-style: none; display: grid; gap: 8px; }
        .lp-scenes li { display: flex; gap: 7px; font-size: 12px; color: var(--fg2); }
        .lp-scenes li svg { color: var(--primary-text); flex-shrink: 0; margin-top: 2px; }

        .lp-ent { background: var(--ink); color: #eaf2ef; padding: 64px 0; }
        .lp-ent-in { display: flex; align-items: center; justify-content: space-between; gap: 40px; }
        .lp-ent h2 { margin: 12px 0 10px; font-size: clamp(22px, 2.2vw, 30px); letter-spacing: -.03em; font-weight: 640; }
        .lp-ent p { max-width: 620px; font-size: 13px; line-height: 1.85; color: rgba(234,242,239,.62); }
        .lp-ent-act { display: flex; align-items: center; gap: 16px; flex-shrink: 0; }

        .lp-faq-wrap { width: min(880px, calc(100% - 48px)); margin-left: max(24px, calc((100% - 1180px) / 2)); }
        .lp-faq { margin-top: 30px; border-top: 1px solid var(--border); }
        .lp-faq details { border-bottom: 1px solid var(--border); }
        .lp-faq summary { display: flex; align-items: center; justify-content: space-between; gap: 16px; padding: 18px 2px; font-size: 14px; font-weight: 560; cursor: pointer; list-style: none; }
        .lp-faq summary::-webkit-details-marker { display: none; }
        .lp-faq summary i { font-style: normal; font-family: var(--font-mono); color: var(--muted2); transition: transform .2s; }
        .lp-faq details[open] summary i { transform: rotate(45deg); }
        .lp-faq p { margin: 0 0 18px; font-size: 12.5px; line-height: 1.9; color: var(--muted); max-width: 760px; }

        .lp-final { padding: 76px 0; background: var(--card2); border-top: 1px solid var(--border); }
        .lp-final-in { text-align: center; display: flex; flex-direction: column; align-items: center; }
        .lp-final h2 { margin: 16px 0 10px; font-size: clamp(24px, 2.6vw, 32px); letter-spacing: -.035em; font-weight: 640; }
        .lp-final p { max-width: 520px; font-size: 13px; line-height: 1.85; color: var(--muted); }
        .lp-final .lp-hero-act { justify-content: center; }
        .lp-final .lp-ghost { color: var(--fg2); border-bottom: 1px solid var(--border-strong); padding-bottom: 2px; }

        .lp-footer { background: var(--ink); color: #eaf2ef; padding: 56px 0 26px; }
        .lp-footer-in { display: flex; justify-content: space-between; gap: 40px; flex-wrap: wrap; }
        .lp-footer-brand p { margin: 10px 0 0; font-size: 11.5px; color: rgba(234,242,239,.45); }
        .lp-footer-cols { display: flex; gap: 64px; flex-wrap: wrap; }
        .lp-footer-cols > div { display: flex; flex-direction: column; gap: 9px; }
        .lp-footer-cols span { font-family: var(--font-mono); font-size: 9.5px; letter-spacing: .14em; text-transform: uppercase; color: rgba(234,242,239,.38); margin-bottom: 2px; }
        .lp-footer-cols a { font-size: 12px; color: rgba(234,242,239,.7); text-decoration: none; }
        .lp-footer-cols a:hover { color: #fff; }
        .lp-footer-base { display: flex; justify-content: space-between; gap: 16px; margin-top: 40px; padding-top: 18px; border-top: 1px solid rgba(255,255,255,.08); font-family: var(--font-mono); font-size: 10.5px; color: rgba(234,242,239,.38); }

        @media (max-width: 1024px) {
          .lp-hero-in { grid-template-columns: 1fr; gap: 40px; }
          .lp-nav nav { display: none; }
          .lp-facts-in { grid-template-columns: repeat(3, 1fr); }
          .lp-cards3, .lp-price-grid, .lp-scenes, .lp-steps { grid-template-columns: 1fr; }
          .lp-example { grid-template-columns: 1fr; }
          .lp-ent-in { flex-direction: column; align-items: flex-start; }
          .lp-sec-head.lp-split { flex-direction: column; align-items: flex-start; }
        }
        @media (max-width: 720px) {
          .lp-wrap { width: calc(100% - 32px); }
          .lp-hero { padding: 120px 0 64px; }
          .lp-sec { padding: 64px 0; }
          .lp-facts-in { grid-template-columns: repeat(2, 1fr); }
          .lp-tr { grid-template-columns: 1.4fr 1fr .6fr; }
          .lp-tr > span:nth-child(2), .lp-tr > span:nth-child(6) { display: none; }
          .lp-example-r { grid-template-columns: 1fr; }
          .lp-footer-cols { gap: 32px; }
        }
      `}</style>
    </div>
  );
}
