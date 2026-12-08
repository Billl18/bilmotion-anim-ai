#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

if [ ! -d "$ROOT/node_modules/@napi-rs/canvas" ]; then
  echo "[setup] Installing @napi-rs/canvas and @ffmpeg-installer/ffmpeg..."
  npm install --no-audit --no-fund
else
  echo "[ok] Node dependencies already installed."
fi
