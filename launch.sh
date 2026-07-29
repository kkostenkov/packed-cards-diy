#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"

PORT="${1:-8000}"

python3 -m http.server "$PORT" &
SERVER_PID=$!
trap 'kill "$SERVER_PID" 2>/dev/null' EXIT

sleep 0.5
open "http://localhost:$PORT/print.html" 2>/dev/null || xdg-open "http://localhost:$PORT/print.html" 2>/dev/null || true

echo "Serving at http://localhost:$PORT/print.html — press Ctrl+C to stop."
wait "$SERVER_PID"
