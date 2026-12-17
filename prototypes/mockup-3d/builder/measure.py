# /// script
# dependencies = ["numpy", "pillow"]
# ///
"""Print silhouette widths from the front and side photos: use them to fill a params file. uv run measure.py <folder>"""
import sys, numpy as np
from pathlib import Path
from PIL import Image
d = Path(sys.argv[1])
m = [np.asarray(Image.open(d / f"m{k:02d}.png").convert("L")) > 127 for k in range(72)]
c = [np.where(a.any(0))[0] for a in m]; axis = np.mean([(q[0] + q[-1]) / 2 for q in c])
print(f"axis x={axis:.1f}. Offsets from the axis; several runs in one row mean sleeve | body | sleeve.")
runs = lambda r: [(int(a - axis), int(b - axis)) for a, b in zip(np.where(np.diff(np.r_[0, r, 0]) == 1)[0], np.where(np.diff(np.r_[0, r, 0]) == -1)[0] - 1)]
for y in range(0, 720, 12):
    if m[0][y].any() or m[18][y].any(): print(f"y={y:3d}  front {runs(m[0][y])}   side {runs(m[18][y])}")
