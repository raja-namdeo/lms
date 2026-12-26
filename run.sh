#!/bin/sh
# Toppercompass — Portable Run Script with Active Fallbacks
# Usage:
#   ./run.sh          # Local desktop (http://127.0.0.1:3000)
#   ./run.sh --lan    # Expose to iPad / Wi-Fi devices (HOST=0.0.0.0)
#   PORT=3050 ./run.sh

set -eu

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
cd "$SCRIPT_DIR"

HOST="${HOST:-127.0.0.1}"
PORT="${PORT:-3000}"

for arg in "$@"; do
  case "$arg" in
    --lan|-l)
      HOST="0.0.0.0"
      ;;
    --help|-h)
      echo "Usage: ./run.sh [--lan]"
      echo "  --lan   Bind to 0.0.0.0 so iPad/phone on same Wi-Fi can open it."
      echo "  PORT=N  Preferred starting port (default: 3000; auto-increments if busy)."
      exit 0
      ;;
  esac
done

# 1. Check Node.js
if ! command -v node >/dev/null 2>&1; then
  echo "Error: Node.js is not installed. Please install Node.js 22+ from https://nodejs.org/"
  exit 1
fi

# 2. Install dependencies if missing (fallback if cloned/copied without node_modules)
if [ ! -d "node_modules" ]; then
  if command -v npm >/dev/null 2>&1; then
    echo "Installing dependencies..."
    npm install --no-audit --no-fund
  else
    echo "Warning: node_modules missing and npm not found. Continuing with pre-built dist/ if present."
  fi
fi

# 3. Build frontend if dist/ is missing
if [ ! -f "dist/index.html" ]; then
  if command -v npm >/dev/null 2>&1 && [ -d "node_modules" ]; then
    echo "Building Toppercompass frontend..."
    npm run build
  else
    echo "Error: dist/index.html is missing and cannot be built automatically."
    exit 1
  fi
fi

# 4. Seed SQLite DB if missing
if [ ! -f "data/toppercompass.db" ]; then
  echo "Initializing SQLite database..."
  node db/seed.js --force
fi

# 5. Active port fallback (find first free port starting from PORT)
is_port_busy() {
  node -e "
    const net = require('node:net');
    const s = net.createServer();
    s.once('error', () => process.exit(1));
    s.once('listening', () => { s.close(() => process.exit(0)); });
    s.listen($1, '$HOST');
  " >/dev/null 2>&1
  if [ $? -eq 0 ]; then
    return 1
  else
    return 0
  fi
}

ORIG_PORT="$PORT"
TRIES=0
while is_port_busy "$PORT"; do
  PORT=$((PORT + 1))
  TRIES=$((TRIES + 1))
  if [ "$TRIES" -ge 20 ]; then
    echo "Error: Could not find a free port in range $ORIG_PORT-$PORT."
    exit 1
  fi
done

if [ "$PORT" != "$ORIG_PORT" ]; then
  echo "Port $ORIG_PORT is busy — falling back to port $PORT."
fi

URL="http://localhost:$PORT"
echo "Starting Toppercompass at $URL (HOST=$HOST)"

# 6. Open browser in background (non-blocking fallback across Linux/macOS/Windows-GitBash)
(
  sleep 1
  if command -v xdg-open >/dev/null 2>&1; then
    xdg-open "$URL" >/dev/null 2>&1 || true
  elif command -v open >/dev/null 2>&1; then
    open "$URL" >/dev/null 2>&1 || true
  elif command -v start >/dev/null 2>&1; then
    start "$URL" >/dev/null 2>&1 || true
  fi
) &

export HOST PORT
exec node server.js
