"""Split the Hy3D polo mesh into body / collar / cuff_left / cuff_right.

Random-walker segmentation on the face graph: seams on the garment are concave
creases, so edges across creases get low weight and labels stop there.
Usage: python segment.py <in.glb> <out.glb> [faces]
"""
import sys, json
import numpy as np, trimesh, scipy.sparse as sp, scipy.sparse.linalg as sla
import fast_simplification as fs

src, out = sys.argv[1], sys.argv[2]
target = int(sys.argv[3]) if len(sys.argv) > 3 else 100000
m = trimesh.load(src, force="mesh")
if len(m.faces) > target:
    v, f = fs.simplify(m.vertices.astype(np.float32), m.faces, target_count=target)
    m = trimesh.Trimesh(v, f, process=True)
lo, hi = m.bounds
c = m.triangles_center
n = m.face_normals
F = len(m.faces)

# face adjacency weights: low across concave creases
a, b = m.face_adjacency.T
d = c[b] - c[a]
concave = (np.einsum("ij,ij->i", n[a], d) > 1e-7)
ang = m.face_adjacency_angles
w = np.exp(-np.where(concave, 40.0, 4.0) * ang ** 2 / 0.05)
W = sp.coo_matrix((np.r_[w, w], (np.r_[a, b], np.r_[b, a])), shape=(F, F)).tocsr()
L = sp.diags(np.asarray(W.sum(1)).ravel()) - W

H = hi[1] - lo[1]
x, y, z = c.T
seeds = {"body": None}
seeds["collar"] = y > hi[1] - 0.025 * H
seeds["cuff"] = np.abs(x) > max(hi[0], -lo[0]) - 0.008
body = (y < lo[1] + 0.12 * H) | ((np.abs(x) < 0.06) & (y > lo[1] + 0.3 * H) & (y < lo[1] + 0.7 * H))
seeds["body"] = body & ~seeds["collar"] & ~seeds["cuff"]
names = list(seeds)


def walk(seeds):
    lab = np.full(F, -1)
    for k, nm in enumerate(names):
        lab[seeds[nm] & (lab < 0)] = k
    S = lab >= 0
    U = ~S
    print({nm: int(seeds[nm].sum()) for nm in names}, "faces", F)
    Luu = (L[U][:, U] + sp.identity(int(U.sum())) * 1e-9).tocsc()  # isolated bits default to body
    Lub = L[U][:, S]
    solve = sla.factorized(Luu)
    P = np.zeros((F, len(names)))
    for k in range(len(names)):
        bk = (lab[S] == k).astype(float)
        P[U, k] = solve(-(Lub @ bk))
        P[S, k] = bk
    return P.argmax(1)


res = walk(seeds)
# Pass 2: the garment is near-symmetric. Take the side with the tighter cuff as the
# reference and seed body on the other sleeve wherever the mirrored reference is
# body and clearly away from its cuff, so a weak crease cannot let the cuff leak.
from scipy.spatial import cKDTree
cuff = res == names.index("cuff")
ref = -1 if (cuff & (x < 0)).sum() <= (cuff & (x >= 0)).sum() else 1
def outer(mask):
    """Faces whose outward ray escapes: drops the sleeve lining inside the shell."""
    idx = np.where(mask)[0]
    hit = m.ray.intersects_any(c[idx] + n[idx] * 1e-4, n[idx])
    out = np.zeros(F, bool)
    out[idx[~hit]] = True
    return out


refcuff = cuff & (np.sign(x) == ref)
refcuff &= outer(refcuff)
print("reference cuff faces on the outside", int(refcuff.sum()))
refbody = (res == names.index("body")) & (np.sign(x) == ref)
dist = cKDTree(c[refbody] * [-1, 1, 1]).query(c)[0]
clear = cKDTree(c[refcuff] * [-1, 1, 1]).query(c)[0] > 0.03 * H  # keep seeds off the cuff band
mirror_body = (np.sign(x) == -ref) & (np.abs(x) > 0.25) & (dist < 0.004 * H) & clear
print("ref", ref, "mirror body seeds", int(mirror_body.sum()), "on sleeves", int((mirror_body & (np.abs(x) > 0.36)).sum()))
seeds["body"] = seeds["body"] | mirror_body
seeds["cuff"] = seeds["cuff"] & ~seeds["body"]
res = walk(seeds)

# Clean-up: a cuff is a band at the sleeve end with a straight inner edge. Fit the
# band's plane to the reference cuff (its thin direction is the sleeve axis), mirror it
# to the other sleeve, and label everything past the inner edge as cuff. This replaces
# the ragged random-walk edge with a clean one; the lining inside stays body colour.
ci = names.index("cuff")
res[res == ci] = names.index("body")
P = c[refcuff]
for _ in range(4):  # robust fit: the random-walk band has spurs running up the sleeve
    mu = P.mean(0)
    axis = np.linalg.eigh(np.cov((P - mu).T))[1][:, 0]  # smallest-variance direction
    tp = (P - mu) @ axis
    P = P[np.abs(tp - np.median(tp)) < 0.035 * H]
if axis[0] * ref < 0:
    axis = -axis  # point toward the sleeve tip
t0 = np.percentile((P - mu) @ axis, 3)
rad = lambda q, o, ax: np.linalg.norm((q - o) - np.outer((q - o) @ ax, ax), axis=1)
rmax = np.percentile(rad(P, mu, axis), 99) * 1.15
tp = (P - mu) @ axis
print("axis", axis.round(3), "band t percentiles (xH)", (np.percentile(tp, [0, 2, 10, 50, 90, 100]) / H).round(3), "rmax/H", round(rmax / H, 3))
cand = np.zeros(F, bool)
for side in (ref, -ref):
    o, ax = (mu, axis) if side == ref else (mu * [-1, 1, 1], axis * [-1, 1, 1])
    r = (c - o) - np.outer((c - o) @ ax, ax)
    facing_out = np.einsum("ij,ij->i", n, r) > -0.2 * np.linalg.norm(r, axis=1)  # lining faces point at the axis
    cand |= (np.sign(x) == side) & ((c - o) @ ax > t0) & (rad(c, o, ax) < rmax) & (res != names.index("collar")) & facing_out
print("candidates", int(cand.sum()))
res[cand] = ci
# drop specks: small islands of a trim label become body
for k in (ci, names.index("collar")):
    keep = (res[a] == k) & (res[b] == k)
    for comp in trimesh.graph.connected_components(np.c_[a[keep], b[keep]], nodes=np.where(res == k)[0]):
        if len(comp) < 200:
            res[comp] = names.index("body")

parts = {}
for k, nm in enumerate(names):
    sel = res == k
    if nm == "cuff":
        parts["cuff_right"] = sel & (x < 0)   # wearer's right is -x (front faces +z)
        parts["cuff_left"] = sel & (x >= 0)
    else:
        parts[nm] = sel
print({k: int(v.sum()) for k, v in parts.items()})

scene = trimesh.Scene()
for nm, sel in parts.items():
    sub = m.submesh([np.where(sel)[0]], append=True)
    scene.add_geometry(sub, node_name=nm, geom_name=nm)
scene.export(out)
print("wrote", out)
