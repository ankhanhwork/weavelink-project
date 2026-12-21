"""Four background-free views of a garment for Hy3D multi-view input, cut from its turntable photos.

Usage: python views4.py <spin colour folder, e.g. apps/storefront/public/design-templates/polo-spin-v1/white> <out dir>
Frames are 5° apart: 00 front, 36 back, 54 the wearer's left side, 18 the wearer's right side.
Each view keeps its matte (mNN.png) as transparency and is padded to 1024 × 1024 so the garment never touches the edge.
"""
import sys, os
from PIL import Image

src, out = sys.argv[1], sys.argv[2]
os.makedirs(out, exist_ok=True)
for name, i in (("1-front", 0), ("2-back", 36), ("3-left-side-of-shirt", 54), ("4-right-side-of-shirt", 18)):
    im = Image.open(os.path.join(src, f"{i:02d}.webp")).convert("RGB")
    im.putalpha(Image.open(os.path.join(src, f"m{i:02d}.png")).convert("L"))
    im = im.resize((860, 860), Image.LANCZOS)
    c = Image.new("RGBA", (1024, 1024), (0, 0, 0, 0))
    c.paste(im, (82, 82))
    c.save(os.path.join(out, f"{name}.png"))
    print("wrote", name)
