"""Write model.json for a parted garment model: where each print area lies on the 3D model.

Usage: python areas3d.py <parts.glb> <out model.json> --mm-per-unit 968 --print-top-mm 132 --sleeve-top-mm 40 [--model polo.glb]

Each area is a plane laid on the garment: `top` is the top centre of the print area, `u` points right and
`v` down as the customer sees that side, and `dir` is the direction the print is pressed onto the cloth.
A print at (x, y, w, h) mm in an area of width W lands at  top + u*(x + w/2 - W/2)/mm + v*(y + h/2)/mm.
Front and back start `print_top_mm` below the highest point of the model (the collar). A sleeve area
starts `sleeve_top_mm` below the shoulder seam, found where the sleeve's straight outer line bends
into the shoulder.
"""
import argparse, json
import numpy as np, trimesh

ap = argparse.ArgumentParser()
ap.add_argument("parts")
ap.add_argument("out")
ap.add_argument("--mm-per-unit", type=float, required=True)
ap.add_argument("--print-top-mm", type=float, required=True)
ap.add_argument("--sleeve-top-mm", type=float, default=40)
ap.add_argument("--model", default=None, help="file name of the glb as served next to model.json")
a = ap.parse_args()
S = a.mm_per_unit

scene = trimesh.load(a.parts)
g = scene.geometry
allm = trimesh.util.concatenate(list(g.values()))
ymax = allm.bounds[1][1]
r = lambda v: [round(float(t), 4) for t in v]
areas = {
    "front": {"top": r([0, ymax - a.print_top_mm / S, 1.0]), "u": [1, 0, 0], "v": [0, -1, 0], "dir": [0, 0, -1], "depth": 0.24},
    "back": {"top": r([0, ymax - a.print_top_mm / S, -1.0]), "u": [-1, 0, 0], "v": [0, -1, 0], "dir": [0, 0, 1], "depth": 0.24},
}
for name, side, sgn in (("leftsleeve", "cuff_left", 1), ("rightsleeve", "cuff_right", -1)):
    if side not in g:
        continue
    P = g[side].triangles_center
    mu = P.mean(0)
    ax = np.linalg.eigh(np.cov((P - mu).T))[1][:, 0]  # the cuff band's thin direction = the sleeve axis
    if ax[0] * sgn < 0:
        ax = -ax  # toward the sleeve tip
    n = np.cross(ax, [0, 0, 1])
    n = n if n[0] * sgn > 0 else -n
    n /= np.linalg.norm(n)
    # walk up the sleeve's outer line; the seam is where it bends into the shoulder
    ts = np.arange(0, 0.6, 0.005)
    out = []
    for t in ts:
        loc, _, _ = allm.ray.intersects_location([mu - ax * t + n], [-n], multiple_hits=False)
        out.append((loc[0] - mu) @ n if len(loc) else np.nan)
    out = np.array(out)
    peak = int(np.nanargmax(out))
    seam = ts[peak + int(np.argmax(out[peak:] < out[peak] - 0.004))]
    u = np.cross(n, ax)  # right as seen from that side
    top = mu - ax * (seam - a.sleeve_top_mm / S) + n * 0.5
    areas[name] = {"top": r(top), "u": r(u), "v": r(ax), "dir": r(-n), "depth": 0.16}
    print(name, "seam", round(float(seam), 3), "sleeve length mm", round(float(seam * S)))

spec = {
    "note": "Made by prototypes/mockup-3d/hy3d/areas3d.py. Units are model units; mm_per_unit converts print mm.",
    "model": a.model or "model.glb",
    "mm_per_unit": S,
    "parts": {"collar": ["collar"], "cuffs": ["cuff_left", "cuff_right"]},
    "areas": areas,
}
json.dump(spec, open(a.out, "w"), indent=1)
print("wrote", a.out)
