# /// script
# dependencies = ["numpy", "pillow"]
# ///
"""Side by side: real photo vs model (photo shading) at the same angle, with the photo outline drawn red on the model."""
import sys, numpy as np
from pathlib import Path
from PIL import Image
frames, mesh, out = Path(sys.argv[1]), np.load(sys.argv[2]), sys.argv[3]
v, n, c, axis = mesh["v"], mesh["n"], mesh["c"], float(mesh["axis"])
tiles = []
for k in (0, 9, 18, 36):
    t = np.deg2rad(k * 5); u = v[:, 0] * np.cos(t) + v[:, 2] * np.sin(t) + axis; w = -v[:, 0] * np.sin(t) + v[:, 2] * np.cos(t)
    o = np.argsort(w); im = np.full((720, 720), .3)
    for a in range(3):
        for b in range(3):
            im[np.clip(v[o, 1].astype(int) + a, 0, 719), np.clip(u[o].astype(int) + b, 0, 719)] = c[o]
    m = np.asarray(Image.open(frames / f"m{k:02d}.png").convert("L")) > 127
    edge = m ^ np.roll(m, 1, 0) | m ^ np.roll(m, 1, 1)
    rgb = np.stack([im] * 3, -1); rgb[edge] = [1, 0, 0]
    ph = np.asarray(Image.open(frames / f"{k:02d}.webp").convert("RGB")) / 255
    tiles.append(np.vstack([ph[60:420], rgb[60:420]]))
Image.fromarray((np.hstack(tiles) * 255).astype(np.uint8)).save(out)
