#!/usr/bin/env bash
# ============================================================================
# token-web 启动脚本
#   ./start.sh dev      next dev（热更新，默认 3000）
#   ./start.sh build    生产构建
#   ./start.sh start    生产启动（需先 build）
#   PORT=3001 ./start.sh dev
# ============================================================================
set -euo pipefail
cd "$(dirname "$0")"

if [ -f "./.env.local" ]; then
  echo "已加载 ./.env.local"
else
  echo "提示: 未找到 .env.local，将使用默认值（cp .env.example .env.local）"
fi

MODE="${1:-dev}"
PORT="${PORT:-3000}"
BIN="$PWD/node_modules/.bin/next"

if [ ! -x "$BIN" ]; then
  echo "未找到本地 next，正在安装依赖…"
  npm install --no-audit --no-fund
fi
if [ ! -x "$BIN" ]; then
  echo "错误: next 安装失败，请手动执行 npm install"
  exit 1
fi

case "$MODE" in
  dev)
    if lsof -nP -iTCP:"$PORT" -sTCP:LISTEN >/dev/null 2>&1; then
      echo "错误: 端口 $PORT 已被占用"; lsof -nP -iTCP:"$PORT" -sTCP:LISTEN || true
      echo "  换端口: PORT=3001 ./start.sh dev"
      exit 1
    fi
    exec "$BIN" dev -p "$PORT"
    ;;
  build)
    exec "$BIN" build
    ;;
  start)
    if [ ! -d ".next" ]; then
      echo "错误: 未找到 .next，请先 ./start.sh build"
      exit 1
    fi
    if lsof -nP -iTCP:"$PORT" -sTCP:LISTEN >/dev/null 2>&1; then
      echo "错误: 端口 $PORT 已被占用"; lsof -nP -iTCP:"$PORT" -sTCP:LISTEN || true
      exit 1
    fi
    exec "$BIN" start -p "$PORT"
    ;;
  *)
    echo "用法: ./start.sh dev|build|start"
    exit 1
    ;;
esac
