#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "$0")" && pwd)"
WORK="$(mktemp -d)"
trap 'rm -rf "$WORK"' EXIT
PYTHON="${PYTHON:-python3}"

(
  cd "$WORK"
  PYTHON="$PYTHON" PERIOD=3 FPS=5 bash "$ROOT/export.sh" nested/pond.gif
  "$PYTHON" - <<'PY'
from PIL import Image

with Image.open("nested/pond.gif") as gif:
    assert gif.size == (950, 480), gif.size
    assert gif.info.get("loop") == 0, gif.info
    assert gif.n_frames == 15, gif.n_frames
    first = gif.convert("RGB").tobytes()
    gif.seek(7)
    assert gif.convert("RGB").tobytes() != first, "the GIF contains no visible motion"
PY
)
