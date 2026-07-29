#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"

PORT="${1:-8000}"

python3 -m http.server "$PORT" &
SERVER_PID=$!
trap 'kill "$SERVER_PID" 2>/dev/null' EXIT

sleep 0.5

if ! kill -0 "$SERVER_PID" 2>/dev/null; then
  echo "Server failed to start on port $PORT (see error above)." >&2
  echo "If it's already in use, try: ./launch.sh <other-port>" >&2
  exit 1
fi

open "http://localhost:$PORT/print.html" 2>/dev/null || xdg-open "http://localhost:$PORT/print.html" 2>/dev/null || true

echo "Serving at http://localhost:$PORT/print.html — press Ctrl+C to stop."
wait "$SERVER_PID"
