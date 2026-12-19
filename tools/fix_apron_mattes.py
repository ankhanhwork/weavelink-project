"""Repairs the apron's 360° mattes, where the studio backdrop was left inside the neck strap.

The three colours share one set of photos, so one matte fits all. The white apron's own mattes are the worst, so it takes the
navy ones; five of those have a filled neck opening, which is cut here from the white photo, where the backdrop is one even shade.
Run from the repo root, then rebuild the cut-outs: python tools/fix_apron_mattes.py && node tools/build_showroom_cutouts.mjs
"""
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ROOT = Path("apps/storefront/public/design-templates/apron-spin-v1")
FILLED = {4: 350, 5: 350, 6: 350, 7: 350, 64: 370}  # frame: a column inside its neck opening
BIB_TOP = 165  # rows above this hold only the neck strap and the opening

for frame in range(72):
    name = f"m{frame:02d}.png"
    matte = Image.open(ROOT / "navy" / name).convert("L")
    if frame in FILLED:
        photo = np.array(Image.open(ROOT / "white" / f"{frame:02d}.webp").convert("RGB")).astype(float)
        seed = (FILLED[frame], 100)
        backdrop = np.median(photo[80:120, seed[0] - 10:seed[0] + 10], axis=(0, 1))
        near = np.abs(photo - backdrop).max(axis=2) < 7
        # A copy, as floodfill cannot write to an array. Only the area joined to the seed is the opening, not shaded cloth.
        opening = Image.fromarray(np.where(near, 255, 0).astype(np.uint8)).copy()
        ImageDraw.floodfill(opening, seed, 128)
        hole = Image.fromarray(np.where(np.array(opening) == 128, 255, 0).astype(np.uint8))
        hole = hole.filter(ImageFilter.MedianFilter(9)).filter(ImageFilter.MaxFilter(3)).filter(ImageFilter.GaussianBlur(0.8))
        fixed = np.array(matte).astype(float)
        fixed[:BIB_TOP] = np.minimum(fixed, 255 - np.array(hole).astype(float))[:BIB_TOP]
        matte = Image.fromarray(fixed.round().astype(np.uint8))
        assert matte.getpixel(seed) == 0, f"frame {frame}: the neck opening is still filled"
    for colour in ("white", "navy", "black") if frame in FILLED else ("white",):
        matte.save(ROOT / colour / name, optimize=True)
