#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
PYTHON="${PYTHON:-python3}"
FFMPEG="${FFMPEG:-ffmpeg}"
FPS="${FPS:-15}"
PERIOD="${PERIOD:-30}"
OUTPUT="${1:-../assets/koi-pond.gif}"
WORK=$(mktemp -d)
trap 'rm -rf "$WORK"' EXIT
mkdir -p "$(dirname "$OUTPUT")"
"$PYTHON" -m koi.render --output "$WORK/frames" --fps "$FPS" --period "$PERIOD"
"$FFMPEG" -nostdin -v error -y -framerate "$FPS" -i "$WORK/frames/%05d.png" -vf "palettegen=max_colors=112:stats_mode=full" -frames:v 1 -threads 1 "$WORK/palette.png"
"$FFMPEG" -nostdin -v error -y -framerate "$FPS" -i "$WORK/frames/%05d.png" -i "$WORK/palette.png" -lavfi "paletteuse=dither=bayer:bayer_scale=4:diff_mode=rectangle" -gifflags +offsetting+transdiff -loop 0 "$WORK/pond.gif"
mv "$WORK/pond.gif" "$OUTPUT"
printf 'Export: %s (%s bytes)\n' "$OUTPUT" "$(wc -c < "$OUTPUT")"
