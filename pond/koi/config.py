"""Scene dimensions and defaults. Positions are measured in square physical units."""
WIDTH, ROWS = 190, 60
CELL_W, CELL_H = 5, 8
ASPECT = CELL_H / CELL_W
HEIGHT = ROWS * ASPECT
PERIOD, FPS, SEED = 30.0, 15, 87
FONT = "/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf"
MOON = (.51, .42)  # Fractional position of the reflection, not a swimming target.
