import { NextRequest } from "next/server";
import { API_BASE, GATEWAY_BASE_URL } from "@/config/env";

/**
 * 对话流式代理。
 *
 * 直接走 /api/* 的 rewrite 时，Next dev 会把 SSE 攒完再吐给浏览器，
 * 前端只能看到"永远在思考"。这里用 Route Handler 把上游 body 逐块透传。
 *
 * 上游（Tomcat 分块响应）收尾时会直接关连接，undici 会抛 "other side closed"，
 * 若不接住就会变成 ERR_INCOMPLETE_CHUNKED_ENCODING。所以套一层 ReadableStream 兜住。
 */
export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const ORIGIN = (process.env.API_PROXY_TARGET || API_BASE || GATEWAY_BASE_URL).replace(/\/$/, "");

export async function POST(
  req: NextRequest,
  ctx: { params: Promise<{ id: string }> },
) {
  const { id } = await ctx.params;
  const auth = req.headers.get("authorization") ?? "";
  const body = await req.text();

  const upstream = await fetch(`${ORIGIN}/api/chat/conversations/${id}/messages`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "text/event-stream",
      ...(auth ? { Authorization: auth } : {}),
    },
    body,
    cache: "no-store",
  });

  if (!upstream.body) {
    return new Response(await upstream.text(), {
      status: upstream.status,
      headers: { "Content-Type": "application/json" },
    });
  }

  const reader = upstream.body.getReader();
  const stream = new ReadableStream<Uint8Array>({
    async pull(controller) {
      try {
        const { value, done } = await reader.read();
        if (done) {
          controller.close();
          return;
        }
        controller.enqueue(value);
      } catch {
        // 上游收尾直接断开：帧已全部到达，按正常结束处理
        controller.close();
      }
    },
    cancel() {
      void reader.cancel();
    },
  });

  return new Response(stream, {
    status: 200,
    headers: {
      "Content-Type": "text/event-stream;charset=UTF-8",
      "Cache-Control": "no-cache, no-transform",
      "X-Accel-Buffering": "no",
    },
  });
}
