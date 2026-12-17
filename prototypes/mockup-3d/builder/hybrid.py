# /// script
# requires-python = ">=3.11"
# dependencies = ["numpy", "scipy", "pillow", "scikit-image"]
# ///
"""Hybrid 360 view: the real turntable photos stay on screen; the print is placed on the 3D mesh built from them.

    uv run hybrid.py --mesh out/mesh.npz --params params-tee.json --photos /design-templates/tee-spin-v1 --out tee-hybrid.html

The mesh keeps photo axes (x right from the turn axis, y down, z toward frame 0), so frame k is an
orthographic view of the mesh turned by k*5 degrees: the print lands exactly where the cloth is in that photo.
"""
import argparse, base64, gzip, json
from pathlib import Path
import numpy as np
from build_shirt import three_files

ap = argparse.ArgumentParser()
ap.add_argument("--mesh", type=Path, required=True); ap.add_argument("--params", type=Path, required=True)
ap.add_argument("--photos", required=True); ap.add_argument("--frames", type=Path, required=True); ap.add_argument("--out", type=Path, required=True)
ap.add_argument("--section-out", type=Path, help="also write the carved section for the storefront 360° view (section.json)")
o = ap.parse_args()
m = np.load(o.mesh); v, f, n, c, axis = m["v"], m["f"], m["n"], m["c"], float(m["axis"])
P = json.loads(o.params.read_text(encoding="utf-8"))
ring = v[np.abs(v[:, 1] - P["measure_y"]) < 3][:, [0, 2]]  # same chest-girth scale as the 3D page
a = np.arctan2(ring[:, 1], ring[:, 0])
pts = np.array([p[np.argmax((p ** 2).sum(1))] for p in (ring[(a >= t) & (a < t + .1)] for t in np.arange(-np.pi, np.pi, .1)) if len(p)])
mm = P["flat_chest_mm"] * 2 / np.linalg.norm(pts - np.roll(pts, 1, 0), axis=1).sum()
# Body section per photo row, carved from all 72 outlines with a perspective camera at distance D (photo px).
# The mesh hull assumed a far (orthographic) camera, which leaves it a few cm wide at oblique angles; with the
# best-fitting D the carved section fills every outline to about 2 px a side. Sleeves are excluded by using the
# torso row 15 px below the armpit for the rows above it.
from PIL import Image
TH = np.deg2rad(np.arange(72) * 5); PH = np.linspace(-np.pi, np.pi, 180, endpoint=False); R = np.arange(0, 340, .5)
edges = np.full((72, 720, 2), -1.0)
for k in range(72):
    mk = np.asarray(Image.open(o.frames / f"m{k:02d}.png").convert("L")) > 127
    for y in range(720):
        cc = np.where(mk[y])[0]
        if len(cc) > 4: edges[k, y] = [cc.min(), cc.max() + 1]
def carve(y, D):
    if (edges[:, y, 0] < 0).any(): return None
    x = np.outer(R, np.sin(PH)); z = np.outer(R, np.cos(PH)); ok = np.ones_like(x, bool)
    for k in range(72):
        C, N = np.cos(TH[k]), np.sin(TH[k]); u = axis + (x * C + z * N) * D / (D - (-x * N + z * C))
        ok &= (u >= edges[k, y, 0]) & (u <= edges[k, y, 1])
    return R[np.cumprod(ok, 0).astype(bool).sum(0) - 1]
def underfill(y, D):
    r = carve(y, D); x = r * np.sin(PH); z = r * np.cos(PH); s = 0
    for k in range(72):
        C, N = np.cos(TH[k]), np.sin(TH[k]); u = axis + (x * C + z * N) * D / (D - (-x * N + z * C)); s += edges[k, y, 1] - edges[k, y, 0] - (u.max() - u.min())
    return s / 72
ref = int(P["armpit_y"]) + 15
probe = range(ref, ref + 120, 20)
Dbest = min((1200, 1600, 2000, 2500, 3000, 4000, 1e6), key=lambda D: np.mean([underfill(y, D) for y in probe]))
sec = np.zeros((720, 180), np.uint16)
base = carve(ref, Dbest)
for y in range(720):
    r = carve(y, Dbest)  # this row's own outlines (sleeves only loosen the width, never the depth)
    if r is None: continue
    if y < ref: r = np.minimum(r, base)  # above the armpit: no wider than the torso, no deeper than the row itself
    sec[y] = np.rint(r * 4)
print(f"camera distance {Dbest:.0f} px, outline gap {np.mean([underfill(y, Dbest) for y in probe]):.1f} px")
data = b"".join([np.array([len(v), f.size], np.uint32).tobytes(), f.astype(np.uint32).tobytes(),
                 np.rint(v * 32).astype(np.int16).tobytes(), np.rint(n * 127).astype(np.int8).tobytes(), np.rint(c * 255).astype(np.uint8).tobytes()])
uri = lambda s: "data:text/javascript;base64," + base64.b64encode(s.encode()).decode()
html = Path(__file__).with_name("hybrid_template.html").read_text(encoding="utf-8")
for k, val in {"@@SEC@@": base64.b64encode(sec.tobytes()).decode(), "@@D@@": f"{Dbest:.0f}", "@@MM@@": f"{mm:.4f}", "@@AXIS@@": f"{axis:.2f}",
               "@@PHOTOS@@": o.photos, "@@CHEST@@": str(P.get("print_y", (P["shoulder_y"] + P["armpit_y"]) / 2))}.items():
    html = html.replace(k, val)
o.out.write_text(html, encoding="utf-8")
if o.section_out:  # rows: 720 photo rows x 180 angles (front = +z, angle -180..178), radius in quarter pixels
    o.section_out.write_text(json.dumps({"camera_distance": round(float(Dbest)), "axis": round(axis, 2), "angles": 180,
        "rows": base64.b64encode(sec.tobytes()).decode()}), encoding="utf-8")
print(f"scale={mm:.3f} mm/px  page={len(html) / 1e6:.1f} MB")
