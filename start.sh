#!/usr/bin/env bash
set -e
cd "$(dirname "$0")"
PORT="${PORT:-8080}"

echo "[CVcraft] Starting local server on port $PORT"
echo "[CVcraft] Open http://localhost:$PORT in your browser"

if command -v python3 >/dev/null 2>&1; then
    exec python3 -m http.server "$PORT"
elif command -v python >/dev/null 2>&1; then
    exec python -m http.server "$PORT"
elif command -v npx >/dev/null 2>&1; then
    exec npx --yes serve -l "$PORT" .
else
    echo "Install Python 3 or Node.js to run a local server."
    exit 1
fi
