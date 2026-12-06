"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
} from "react";
import {
  ArrowUp,
  Check,
  ChevronDown,
  Copy,
  MessageSquarePlus,
  MoreHorizontal,
  Pencil,
  Square,
  Trash2,
} from "lucide-react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { AppShell } from "@/components/app-shell";
import { useToast } from "@/components/ui";
import { ChatApi, CatalogApi } from "@/services/api";
import type { ChatConversation, ChatMessage, Model } from "@/types/api";
import { useI18n } from "@/lib/i18n";
import { VENDOR_MARK } from "@/data/model-profiles";
import { getToken } from "@/utils/auth-cookie";

const COPY = {
  zh: {
    title: "AI 对话",
    desc: "选择一个模型开始对话，消息会保存在你的账号里，换设备也能接着聊。",
    newChat: "新建对话",
    empty: "还没有对话",
    emptyHint: "点「新建对话」，选模型后直接提问。",
    placeholder: "给模型发消息…（Enter 发送，Shift + Enter 换行）",
    sending: "生成中",
    stop: "停止",
    thinking: "正在思考…",
    copy: "复制",
    copied: "已复制",
    rename: "重命名",
    del: "删除",
    confirmDel: "删除后该会话及其消息不可恢复，确定删除？",
    needModel: "请先选择模型",
    balance: "余额",
    cost: "本次花费",
    tokens: "tokens",
    you: "你",
    loadFail: "加载失败",
    model: "模型",
    deleted: "已删除",
  },
  en: {
    title: "AI Chat",
    desc: "Pick a model and start. Messages are saved to your account and synced across devices.",
    newChat: "New chat",
    empty: "No conversations yet",
    emptyHint: "Hit “New chat”, choose a model and ask away.",
    placeholder: "Message the model… (Enter to send, Shift + Enter for a new line)",
    sending: "Generating",
    stop: "Stop",
    thinking: "Thinking…",
    copy: "Copy",
    copied: "Copied",
    rename: "Rename",
    del: "Delete",
    confirmDel: "This conversation and all its messages will be deleted. Continue?",
    needModel: "Select a model first",
    balance: "Balance",
    cost: "Cost",
    tokens: "tokens",
    you: "You",
    loadFail: "Failed to load",
    model: "Model",
    deleted: "Deleted",
  },
};

type Lang = keyof typeof COPY;

function price(v: number | undefined) {
  const n = Number(v ?? 0);
  if (!n) return "0";
  return n >= 1 ? n.toFixed(2).replace(/\.?0+$/, "") : n.toFixed(3).replace(/\.?0+$/, "");
}

function fmtCtx(n: number | undefined) {
  if (!n) return "—";
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(n % 1_000_000 === 0 ? 0 : 1)}M`;
  return `${Math.round(n / 1000)}K`;
}

/** 厂商标记：有 logo 用 logo，没有就退回字母徽标，避免所有模型都顶一个通用机器人图标 */
function ModelMark({ vendor, size = 16 }: { vendor?: string; size?: number }) {
  const m = vendor ? VENDOR_MARK[vendor] : undefined;
  const box = { width: size, height: size } as const;
  if (m?.logo) {
    return (
      <span className="chat-mark" data-tone={m.tone} style={box}>
        <img src={m.logo} alt={vendor} style={box} />
      </span>
    );
  }
  const glyph = m?.glyph ?? (vendor ? vendor.slice(0, 1).toUpperCase() : "?");
  return (
    <span
      className="chat-mark is-glyph"
      data-tone={m?.tone ?? "misc"}
      style={{ ...box, fontSize: Math.max(8, Math.round(size * 0.58)) }}
    >
      {glyph}
    </span>
  );
}

export default function ChatPage() {
  const { lang } = useI18n();
  const c = COPY[(lang as Lang) in COPY ? (lang as Lang) : "zh"];
  const toast = useToast();

  const [models, setModels] = useState<Model[]>([]);
  const [model, setModel] = useState("");
  const [conversations, setConversations] = useState<ChatConversation[]>([]);
  const [activeId, setActiveId] = useState<number | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [streaming, setStreaming] = useState(false);
  const [draft, setDraft] = useState("");
  const [reasoning, setReasoning] = useState("");
  const [balance, setBalance] = useState<number | null>(null);
  const [modelOpen, setModelOpen] = useState(false);
  const [menuId, setMenuId] = useState<number | null>(null);

  const abortRef = useRef<AbortController | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const taRef = useRef<HTMLTextAreaElement | null>(null);

  /* ── 模型列表：只取已启用模型 ── */
  useEffect(() => {
    CatalogApi.models()
      .then((res) => {
        const list = res.items ?? [];
        setModels(list);
        const saved = typeof window !== "undefined" ? localStorage.getItem("chat.model") : null;
        const prefer =
          list.find((m) => m.name === saved) ??
          list.find((m) => m.vendor?.toLowerCase().includes("deepseek")) ??
          list[0];
        if (prefer) setModel(prefer.name);
      })
      .catch(() => toast(c.loadFail, "err"));
  }, [c.loadFail, toast]);

  useEffect(() => {
    if (model) localStorage.setItem("chat.model", model);
  }, [model]);

  /* ── 会话列表 ── */
  const loadConversations = useCallback(async () => {
    try {
      const res = await ChatApi.conversations();
      setConversations(res.items ?? []);
      return res.items ?? [];
    } catch (err) {
      toast(err instanceof Error ? err.message : c.loadFail, "err");
      return [];
    }
  }, [c.loadFail, toast]);

  useEffect(() => {
    void loadConversations();
  }, [loadConversations]);

  const loadMessages = useCallback(
    async (id: number) => {
      try {
        const res = await ChatApi.messages(id);
        setMessages(res.items ?? []);
      } catch (err) {
        toast(err instanceof Error ? err.message : c.loadFail, "err");
      }
    },
    [c.loadFail, toast],
  );

  /* ── 会话 id 写进 URL，刷新 / 分享都能回到同一会话 ── */
  useEffect(() => {
    const id = Number(new URLSearchParams(window.location.search).get("c") || 0);
    if (id > 0) {
      setActiveId(id);
      void loadMessages(id);
    }
  }, [loadMessages]);

  /* 从 URL 直接进来时，选择器要跟着会话自己的模型走，而不是默认模型 */
  const modelSynced = useRef<number | null>(null);
  useEffect(() => {
    if (!activeId || modelSynced.current === activeId) return;
    const conv = conversations.find((x) => x.id === activeId);
    if (!conv?.model) return;
    modelSynced.current = activeId;
    setModel(conv.model);
  }, [activeId, conversations]);

  const selectConversation = useCallback(
    (id: number) => {
      setActiveId(id);
      setMenuId(null);
      const url = new URL(window.location.href);
      url.searchParams.set("c", String(id));
      window.history.replaceState(null, "", url.toString());
      void loadMessages(id);
      const conv = conversations.find((x) => x.id === id);
      if (conv?.model) setModel(conv.model);
    },
    [conversations, loadMessages],
  );

  const newConversation = useCallback(async () => {
    if (!model) {
      toast(c.needModel, "err");
      return;
    }
    try {
      const res = await ChatApi.create(model);
      setMessages([]);
      setActiveId(res.id);
      const url = new URL(window.location.href);
      url.searchParams.set("c", String(res.id));
      window.history.replaceState(null, "", url.toString());
      await loadConversations();
      taRef.current?.focus();
    } catch (err) {
      toast(err instanceof Error ? err.message : c.loadFail, "err");
    }
  }, [c.loadFail, c.needModel, loadConversations, model, toast]);

  const removeConversation = useCallback(
    async (id: number) => {
      if (!window.confirm(c.confirmDel)) return;
      try {
        await ChatApi.remove(id);
        setMenuId(null);
        const left = await loadConversations();
        if (activeId === id) {
          setActiveId(null);
          setMessages([]);
          const url = new URL(window.location.href);
          url.searchParams.delete("c");
          window.history.replaceState(null, "", url.toString());
          if (left.length > 0) selectConversation(left[0].id);
        }
        toast(c.deleted, "ok");
      } catch (err) {
        toast(err instanceof Error ? err.message : c.loadFail, "err");
      }
    },
    [activeId, c.confirmDel, c.deleted, c.loadFail, loadConversations, selectConversation, toast],
  );

  const renameConversation = useCallback(
    async (conv: ChatConversation) => {
      const next = window.prompt(c.rename, conv.title);
      if (next === null) return;
      const title = next.trim();
      if (!title || title === conv.title) return;
      try {
        await ChatApi.rename(conv.id, title);
        setMenuId(null);
        await loadConversations();
      } catch (err) {
        toast(err instanceof Error ? err.message : c.loadFail, "err");
      }
    },
    [c.loadFail, c.rename, loadConversations, toast],
  );

  /* ── 自动滚动到底部 ── */
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    el.scrollTop = el.scrollHeight;
  }, [messages, draft, reasoning]);

  const send = useCallback(async () => {
    const content = input.trim();
    if (!content || streaming) return;
    if (!model) {
      toast(c.needModel, "err");
      return;
    }
    let convId = activeId;
    if (!convId) {
      try {
        const res = await ChatApi.create(model);
        convId = res.id;
        setActiveId(convId);
        const url = new URL(window.location.href);
        url.searchParams.set("c", String(convId));
        window.history.replaceState(null, "", url.toString());
        setMessages([]);
      } catch (err) {
        toast(err instanceof Error ? err.message : c.loadFail, "err");
        return;
      }
    }

    setInput("");
    setMessages((prev) => [
      ...prev,
      {
        id: -Date.now(),
        role: "user",
        content,
        model: null,
        cost: 0,
        status: "ok",
        createdAt: new Date().toISOString(),
      },
    ]);
    setDraft("");
    setReasoning("");
    setStreaming(true);
    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const token = getToken();
      const resp = await fetch(`/chatstream/${convId}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ content, model }),
        signal: controller.signal,
      });
      if (!resp.ok || !resp.body) {
        let msg = `HTTP ${resp.status}`;
        try {
          const data = (await resp.json()) as { message?: string };
          msg = data?.message || msg;
        } catch {
          // 非 JSON 响应保持状态码
        }
        throw new Error(msg);
      }
      const reader = resp.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let answer = "";
      type DonePayload = {
        messageId?: number;
        cost?: number;
        inputTokens?: number;
        outputTokens?: number;
        balance?: number;
        status?: string;
      };
      let done: DonePayload | null = null;
      let failure = "";

      for (;;) {
        const { value, done: finished } = await reader.read();
        if (finished) break;
        buffer += decoder.decode(value, { stream: true });
        const frames = buffer.split("\n\n");
        buffer = frames.pop() ?? "";
        for (const frame of frames) {
          const line = frame.split("\n").find((l) => l.startsWith("data:"));
          if (!line) continue;
          let payload: Record<string, unknown>;
          try {
            payload = JSON.parse(line.slice(5).trim());
          } catch {
            continue;
          }
          if (typeof payload.delta === "string") {
            answer += payload.delta;
            setDraft(answer);
          } else if (typeof payload.reasoning === "string") {
            setReasoning((prev) => prev + payload.reasoning);
          } else if (typeof payload.error === "string") {
            failure = payload.error;
          } else if (payload.done) {
            done = payload as DonePayload;
          }
        }
      }

      if (failure && !answer) {
        // 上游不可达等错误：作为一条红字回复落进消息流，比一闪而过的 toast 更容易复盘
        setMessages((prev) => [
          ...prev,
          {
            id: -Date.now(),
            role: "assistant",
            content: failure,
            model,
            cost: 0,
            status: "error",
            createdAt: new Date().toISOString(),
          },
        ]);
        setDraft("");
        setReasoning("");
        void loadConversations();
        return;
      }
      setMessages((prev) => [
        ...prev,
        {
          id: done?.messageId ?? -Date.now(),
          role: "assistant",
          content: answer,
          model,
          cost: done?.cost ?? 0,
          status: done?.status ?? "success",
          createdAt: new Date().toISOString(),
          inputTokens: done?.inputTokens,
          outputTokens: done?.outputTokens,
        } as ChatMessage,
      ]);
      if (typeof done?.balance === "number") setBalance(done.balance);
      setDraft("");
      setReasoning("");
      void loadConversations();
    } catch (err) {
      if ((err as Error).name === "AbortError") {
        if (draft) {
          setMessages((prev) => [
            ...prev,
            {
              id: -Date.now(),
              role: "assistant",
              content: draft,
              model,
              cost: 0,
              status: "aborted",
              createdAt: new Date().toISOString(),
            },
          ]);
        }
      } else {
        toast(err instanceof Error ? err.message : c.loadFail, "err");
      }
      setDraft("");
      setReasoning("");
    } finally {
      setStreaming(false);
      abortRef.current = null;
      void loadConversations();
    }
  }, [activeId, c.loadFail, c.needModel, draft, input, loadConversations, model, streaming, toast]);

  const stop = useCallback(() => {
    abortRef.current?.abort();
  }, []);

  const onKeyDown = (e: ReactKeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      void send();
    }
  };

  const activeConv = useMemo(
    () => conversations.find((x) => x.id === activeId) ?? null,
    [activeId, conversations],
  );
  const currentModel = useMemo(
    () => models.find((m) => m.name === (model || activeConv?.model)) ?? null,
    [activeConv?.model, model, models],
  );

  const grouped = useMemo(() => {
    const map = new Map<string, Model[]>();
    for (const m of models) {
      const key = m.vendor || "other";
      map.set(key, [...(map.get(key) ?? []), m]);
    }
    const list = [...map.entries()];
    // 当前模型所属厂商置顶，省得在 40 个 OpenAI 模型下面翻
    const cur = currentModel?.vendor;
    if (!cur) return list;
    return list.sort((a, b) => (a[0] === cur ? -1 : b[0] === cur ? 1 : 0));
  }, [currentModel?.vendor, models]);

  const vendorByName = useMemo(() => {
    const map = new Map<string, string>();
    for (const m of models) map.set(m.name, m.vendor);
    return map;
  }, [models]);

  return (
    <AppShell>
      <div className="chat-app">
        {/* 左：会话列表 */}
        <aside className="chat-side">
          <button className="btn btn-primary chat-new" onClick={() => void newConversation()}>
            <MessageSquarePlus size={15} /> {c.newChat}
          </button>
          <div className="chat-side-list">
            {conversations.length === 0 && (
              <div className="chat-side-empty">
                <div>{c.empty}</div>
                <p>{c.emptyHint}</p>
              </div>
            )}
            {conversations.map((conv) => (
              <div
                key={conv.id}
                className={`chat-conv${conv.id === activeId ? " is-active" : ""}`}
                onClick={() => selectConversation(conv.id)}
              >
                <div className="chat-conv-main">
                  <div className="chat-conv-title">{conv.title}</div>
                  <div className="chat-conv-meta">
                    {conv.model} · {conv.messageCount} 条
                  </div>
                </div>
                <div className="chat-conv-actions">
                  <button
                    className="btn btn-icon btn-sm btn-ghost"
                    onClick={(e) => {
                      e.stopPropagation();
                      setMenuId(menuId === conv.id ? null : conv.id);
                    }}
                    aria-label="more"
                  >
                    <MoreHorizontal size={15} />
                  </button>
                  {menuId === conv.id && (
                    <div className="chat-menu" onClick={(e) => e.stopPropagation()}>
                      <button onClick={() => void renameConversation(conv)}>
                        <Pencil size={13} /> {c.rename}
                      </button>
                      <button className="danger" onClick={() => void removeConversation(conv.id)}>
                        <Trash2 size={13} /> {c.del}
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </aside>

        {/* 右：对话区 */}
        <section className="chat-main">
          <header className="chat-head">
            <div className="chat-model">
              <button className="chat-model-btn" onClick={() => setModelOpen((v) => !v)}>
                <ModelMark vendor={currentModel?.vendor} size={16} />
                <span>{model || activeConv?.model || c.model}</span>
                <ChevronDown size={14} />
              </button>
              {modelOpen && (
                <>
                  <div className="chat-model-mask" onClick={() => setModelOpen(false)} />
                  <div className="chat-model-menu">
                    {grouped.map(([vendor, list]) => (
                      <div key={vendor} className="chat-model-group">
                        <div className="chat-model-vendor">{vendor}</div>
                        {list.map((m) => (
                          <button
                            key={m.name}
                            className={`chat-model-item${m.name === model ? " is-active" : ""}`}
                            onClick={() => {
                              setModel(m.name);
                              setModelOpen(false);
                            }}
                          >
                            <ModelMark vendor={m.vendor} size={14} />
                            <span className="chat-model-name">{m.name}</span>
                            <em>
                              ${price(m.inputPrice)}/{price(m.outputPrice)}
                            </em>
                            {m.name === model && <Check size={14} />}
                          </button>
                        ))}
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>
            <div className="chat-head-right">
              {currentModel && (
                <span className="chat-ctx">{fmtCtx(currentModel.contextLimit)}</span>
              )}
              {balance !== null && (
                <span className="chat-ctx">
                  {c.balance} ${balance.toFixed(2)}
                </span>
              )}
            </div>
          </header>

          <div className="chat-scroll" ref={scrollRef}>
            {messages.length === 0 && !draft && !streaming && (
              <div className="chat-hero">
                <div className="chat-hero-icon">
                  <ModelMark vendor={currentModel?.vendor} size={24} />
                </div>
                <h2>{c.title}</h2>
                <p>{c.desc}</p>
              </div>
            )}

            {messages.map((m) => (
              <ChatRow
                key={m.id}
                message={m}
                lang={lang as string}
                copy={c}
                vendor={m.model ? vendorByName.get(m.model) : undefined}
              />
            ))}

            {streaming && (
              <div className="chat-row">
                <div className="chat-avatar bot">
                  <ModelMark vendor={currentModel?.vendor} size={16} />
                </div>
                <div className="chat-body">
                  {reasoning && !draft && (
                    <div className="chat-reasoning">{reasoning}</div>
                  )}
                  {draft ? (
                    <div className="chat-md">
                      <ReactMarkdown remarkPlugins={[remarkGfm]}>{draft}</ReactMarkdown>
                    </div>
                  ) : (
                    <div className="chat-typing">
                      <span />
                      <span />
                      <span />
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          <div className="chat-compose">
            <div className="chat-compose-box">
              <textarea
                ref={taRef}
                className="chat-ta"
                value={input}
                rows={1}
                placeholder={c.placeholder}
                onChange={(e) => {
                  setInput(e.target.value);
                  e.target.style.height = "auto";
                  e.target.style.height = `${Math.min(e.target.scrollHeight, 200)}px`;
                }}
                onKeyDown={onKeyDown}
                disabled={streaming}
              />
              {streaming ? (
                <button className="chat-send is-stop" onClick={stop} title={c.stop}>
                  <Square size={14} />
                </button>
              ) : (
                <button
                  className="chat-send"
                  onClick={() => void send()}
                  disabled={!input.trim()}
                  title={c.sending}
                >
                  <ArrowUp size={16} />
                </button>
              )}
            </div>
            <div className="chat-tip">
              {model || activeConv?.model} · Enter 发送 / Shift + Enter 换行
            </div>
          </div>
        </section>
      </div>
    </AppShell>
  );
}

function ChatRow({
  message,
  lang,
  copy,
  vendor,
}: {
  message: ChatMessage;
  lang: string;
  copy: typeof COPY.zh;
  vendor?: string;
}) {
  const [copied, setCopied] = useState(false);
  const isUser = message.role === "user";
  const doCopy = () => {
    void navigator.clipboard.writeText(message.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 1400);
  };
  return (
    <div className={`chat-row${isUser ? " is-user" : ""}`}>
      <div className={`chat-avatar${isUser ? " user" : " bot"}`}>
        {isUser ? (lang === "en" ? "U" : "我") : <ModelMark vendor={vendor} size={16} />}
      </div>
      <div className="chat-body">
        {isUser ? (
          <div className="chat-plain">{message.content}</div>
        ) : (
          <div className={`chat-md${message.status === "error" ? " is-error" : ""}`}>
            <ReactMarkdown remarkPlugins={[remarkGfm]}>{message.content}</ReactMarkdown>
          </div>
        )}
        {!isUser && (
          <div className="chat-foot">
            <button className="chat-foot-btn" onClick={doCopy}>
              {copied ? <Check size={12} /> : <Copy size={12} />}
              {copied ? copy.copied : copy.copy}
            </button>
            {message.model && <span>{message.model}</span>}
            {typeof message.cost === "number" && message.cost > 0 && (
              <span>
                {copy.cost} ${Number(message.cost).toFixed(6)}
              </span>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
