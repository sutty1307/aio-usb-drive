#!/usr/bin/env bash
set -euo pipefail

USB="$(cd "$(dirname "$0")" && pwd)"
ENGINE="$USB/ai-engine"
export POCKETAI_DATA="$USB/ai-engine/data"

echo ""
echo "  ==========================================="
echo "   ⚡ PocketAI - Your Personal AI Engine"
echo "  ==========================================="
echo ""

# Check Node.js
if ! command -v node &>/dev/null; then
  echo "  [ERROR] Node.js is required but not installed."
  echo "  Install with: sudo apt install nodejs  OR  see https://nodejs.org/"
  exit 1
fi
echo "  Node.js: $(node --version)"

# Find Ollama (USB-local first, then system)
OLLAMA_BIN=""
for p in \
  "$USB/ollama/ollama" \
  "$USB/Shared/bin/ollama" \
  "$USB/bin/ollama-linux-x64" \
  "$USB/bin/ollama-linux-arm64" \
  "$USB/bin/ollama"; do
  if [[ -x "$p" ]]; then OLLAMA_BIN="$p"; break; fi
done
if [[ -z "$OLLAMA_BIN" ]] && command -v ollama &>/dev/null; then
  OLLAMA_BIN="ollama"
fi

# Start Ollama if not running
OLLAMA_PID=""
if ! curl -sf --max-time 1 http://127.0.0.1:11434/api/tags &>/dev/null; then
  if [[ -n "$OLLAMA_BIN" ]]; then
    echo "  Starting Ollama..."
    [[ -d "$USB/models" ]]         && export OLLAMA_MODELS="$USB/models"
    [[ -d "$USB/Shared/models" ]]  && export OLLAMA_MODELS="$USB/Shared/models"
    "$OLLAMA_BIN" serve &>/dev/null &
    OLLAMA_PID=$!
    sleep 2
  else
    echo "  [WARN] Ollama not found. Install from https://ollama.com/download"
  fi
else
  echo "  Ollama already running."
fi

# Start PocketAI server
echo "  Starting PocketAI server..."
node "$ENGINE/server.mjs" &
SERVER_PID=$!
sleep 1

# Open browser (try common Linux launchers)
for browser in xdg-open gnome-open sensible-browser; do
  if command -v "$browser" &>/dev/null; then
    "$browser" http://127.0.0.1:3737 &>/dev/null &
    break
  fi
done

echo ""
echo "  PocketAI is live at http://127.0.0.1:3737"
echo ""
echo "  Press Enter to stop PocketAI..."
read -r _

# Shutdown
echo "  Stopping..."
kill "$SERVER_PID" 2>/dev/null || true
[[ -n "$OLLAMA_PID" ]] && kill "$OLLAMA_PID" 2>/dev/null || true
echo "  Stopped. Goodbye!"
