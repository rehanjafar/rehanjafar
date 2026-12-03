# After the rain

Moonlit ASCII pond drawn from code. No reel pixels, extracted artwork, sample source, or third-party renderer code are included. Visual reference: [Ercan (@lartechol), Six koi circling the moon’s reflection](https://www.instagram.com/reel/DgVHNMDBT8w/). This interpretation deliberately omits the original's coordinated orbit and keeps the reflection visible from the start.

## Run

Requires Python 3.10+, NumPy, Pillow, a monospace TrueType font (DejaVu Sans Mono by default), and FFmpeg for GIF export.

```bash
cd pond
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
python -m unittest -v
python -m koi.render --still 8 --output /tmp/pond.png
./export.sh
```

Pass `--font /path/to/mono.ttf` to the Python tools if you use a different system. For export, set the `KOI_FONT` environment variable. Set `PYTHON` or `FFMPEG` to override the executable, and `FPS` or `PERIOD` to change the GIF's timing. Optional desktop preview: `python -m koi.live` needs Tk and a display (WSLg or another desktop).

## Source map

| File | Owns |
| --- | --- |
| `koi/config.py` | Grid, timing, seed, reflection position |
| `koi/motion.py` | Independent seeded swimmers, look-ahead separation, cyclic interpolation, open-ended local steering |
| `koi/fish.py` | Spine and fin geometry, six distinct liveries, shading and scale glyphs |
| `koi/water.py` | Wave interference, persistent lunar reflection, expanding rain rings and lily silhouettes |
| `koi/render.py` | Layer compositing, glyph atlas and frame export |
| `koi/live.py` | Optional viewer with truly non-repeating swimming |
| `export.sh` | Global palette, frame deltas and looping README GIF |
| `test_scene.py` | Seam, six fish, clearance, heading continuity, no common orbit and open-ended motion checks |

The README serves a finite 30-second GIF because it cannot run the renderer. The encoded clip wraps without a reset frame; the local viewer does not repeat its steering paths. Fish avoid one another based on projected separation, not gravity toward the moon. The README artwork is tuned for landscape rather than a portrait viewport.

Good extensions: add wakes driven by each tail's passed position; use collision capsules along each animated spine instead of center clearance; give submerged fish a depth-dependent glyph density; or export the live viewer to a separate interactive page.
