# /// script
# requires-python = ">=3.11"
# dependencies = ["numpy", "scipy", "pillow", "scikit-image", "pyfqmr"]
# ///
"""Turn 72 turntable photos of a garment into one self-contained 3D HTML page.

    uv run build_shirt.py --frames <folder> --params params-tee.json --out out

<folder> holds 00.webp..71.webp (photos) and m00.png..m71.png (white garment on black), 720x720, 5 degrees apart.
Image axes are kept until the last step: x right, y DOWN, z toward the camera at frame 0. Units are photo pixels.
"""
import argparse, base64, gzip, hashlib, io, json, tarfile, urllib.request
from pathlib import Path
import numpy as np
from PIL import Image
from scipy import ndimage as nd
from scipy.sparse import coo_matrix, diags
from scipy.spatial import cKDTree
from skimage.measure import marching_cubes

N, SIZE, S = 72, 720, 2.0  # views, photo size, voxel size in pixels
ORDER = list(range(N))  # file number of view k; reversed for sets filmed turning the other way (frames.json direction -1)
ANGLE = [k * 360 / N for k in range(N)]  # turn angle of view k; frames.json "turn_deg" when the photos are not evenly spaced
THREE = "0.187.0"


def smin(a, b, k):
    e = np.clip(.5 + .5 * (b - a) / k, 0, 1)
    return b * (1 - e) + a * e - k * e * (1 - e)


def smax(a, b, k):
    return -smin(-a, -b, k)


def largest(mask):
    lab, n = nd.label(mask)
    return lab == 1 + np.argmax(nd.sum(mask, lab, range(1, n + 1)))


def rotate(p, k, deg=None):
    """Frame k (or any angle in degrees): horizontal photo offset from the axis, and depth toward the camera."""
    t = np.deg2rad(ANGLE[k] if deg is None else deg)
    return p[:, 0] * np.cos(t) + p[:, 2] * np.sin(t), -p[:, 0] * np.sin(t) + p[:, 2] * np.cos(t)


def visual_hull(mattes, keep=.9):
    """Keep voxels that fall inside the silhouette in at least 90% of the views. Returns a signed distance, + inside."""
    cols = [np.where((m > 127).any(0))[0] for m in mattes]
    rows = [np.where((m > 127).any(1))[0] for m in mattes]
    axis = float(np.mean([(c[0] + c[-1]) / 2 for c in cols]))
    reach = max(max(axis - c[0], c[-1] - axis) for c in cols)
    top, bot = min(r[0] for r in rows), max(r[-1] for r in rows)
    print(f"axis x={axis:.1f}  reach={reach:.0f}  y={top}..{bot}")
    side = np.ceil((reach + 8) / S) * S
    x = np.arange(-side, side + 1, S, np.float32)
    depth = max((c[-1] - c[0]) / 2 for k, c in enumerate(cols) if k in (N // 4, 3 * N // 4))
    dz = np.ceil((depth + 40) / S) * S
    z = np.arange(-dz, dz + 1, S, np.float32)
    y = np.arange(top - 9, min(bot + 10, SIZE), S, np.float32)
    X, Z = np.meshgrid(x, z, indexing="ij")
    votes = np.zeros((len(x), len(y), len(z)), np.uint8)
    for k, m in enumerate(mattes):
        t = np.deg2rad(ANGLE[k])
        u = axis + X * np.cos(t) + Z * np.sin(t)
        m = nd.gaussian_filter(m.astype(np.float32) / 255, 1)
        for j, yy in enumerate(y):
            votes[:, j, :] += nd.map_coordinates(m[int(yy)], [u], order=1) > .5
    solid = largest(nd.gaussian_filter(votes.astype(np.float32) / N, 1.0) > keep)
    d = nd.distance_transform_edt(solid).astype(np.float32)
    d -= nd.distance_transform_edt(~solid).astype(np.float32)
    return (nd.gaussian_filter(d, 1.6) * S).astype(np.float32), x, y, z, axis


def cloth(hull, x, y, z, P):
    """Separate the sleeves from the body, then hollow the solid into cloth with open neck and hem."""
    X, Y, Z = x[:, None, None], y[None, :, None], z[None, None, :]
    solid = hull > 0
    cut = P["armpit_y"] + 14
    jp = int((cut - y[0]) / S)
    mid = solid[np.abs(x) < 60].any(0)
    half = np.abs(x[solid.any(2)[:, jp]]).max()
    zf = np.array([z[r].max() if r.any() else 0 for r in mid])
    zb = np.array([z[r].min() if r.any() else 0 for r in mid])
    zc, rz = (zf + zb) / 2, np.maximum((zf - zb) / 2, 4) + 3
    if P.get("torso_smooth"):  # per-row depth is voxel-noisy: carried upward it leaves horizontal ridges under real light
        k = P["torso_smooth"]; zc[:jp + 1] = nd.gaussian_filter1d(zc[:jp + 1], k, mode="nearest"); rz[:jp + 1] = nd.gaussian_filter1d(rz[:jp + 1], k, mode="nearest")
    # Horizontal photos cannot see above the armpit, so carry the real cross-section below it upward.
    wx = half - P["torso_taper"] * np.clip((cut - y) / (cut - P["shoulder_y"]), 0, 1)
    ref, torso = hull[:, jp, :], np.full_like(hull, 99)
    if P.get("body_half"):  # the armpit row of a long-sleeve garment still holds the sleeves: carry the body alone
        half = P["body_half"]; wx = half - P["torso_taper"] * np.clip((cut - y) / (cut - P["shoulder_y"]), 0, 1)
        ref = np.minimum(ref, (half - np.abs(x))[:, None])
    for j in range(jp):
        gx = (x * half / wx[j] - x[0]) / S
        gz = ((z - zc[j]) * rz[jp] / rz[j] + zc[jp] - z[0]) / S
        torso[:, j, :] = nd.map_coordinates(ref, np.meshgrid(gx, gz, indexing="ij"), order=1, mode="nearest")
    if P.get("body_half"):  # long sleeves hang beside the body, so the hull below the armpit wraps both: keep the body's own width
        torso[:, jp:, :] = np.minimum(hull[:, jp:, :], (P["body_half"] - np.abs(x))[:, None, None])
    sl = P["sleeve"]

    def sleeve(side):  # tapered elliptical tube
        a, b = np.array(sl["start"], float), np.array(sl["end"], float)
        a[0] *= side; b[0] *= side
        L = np.linalg.norm(b - a); u = (b - a) / L
        f = np.clip(((X - a[0]) * u[0] + (Y - a[1]) * u[1]) / L, 0, 1)
        across = -(X - a[0]) * u[1] + (Y - a[1]) * u[0]
        r = sl["radius_start"] + (sl["radius_end"] - sl["radius_start"]) * f
        rd = sl["depth_start"] + (sl["depth_end"] - sl["depth_start"]) * f
        z0 = float(zc[int((a[1] + 32 - y[0]) / S)]) * (1 - f)
        return ((1 - np.sqrt((across / r) ** 2 + ((Z - z0) / rd) ** 2)) * np.minimum(r, rd)).astype(np.float32)

    seam = None
    if sl:
        arms = smax(sleeve(-1), sleeve(1), 2.)
        seam = (torso - arms).astype(np.float32)  # zero where sleeve meets body: the armhole seam
        body = smax(torso, arms, P.get("sleeve_blend", 9.))
        out = smin(body, hull, P.get("hull_blend", 4.)).astype(np.float32)
        del body
        if P.get("torso_smooth"):  # ease the step where the carried section meets the real body, on the body only
            soft = nd.gaussian_filter(out, (0, 3, 0))
            w = np.exp(-((np.arange(len(y)) - jp) / 8.) ** 2)[None, :, None] * (np.abs(x) < half - 12)[:, None, None]
            out = (out * (1 - w) + soft * w).astype(np.float32)
        if not P.get("shell"):  # the solid build hides the armpit join; a shell keeps the sleeve apart from the body
            soft = nd.gaussian_filter(out, (1.5, 4, 1.5))
            w = np.exp(-((np.arange(len(y)) - jp) / 11.) ** 2)[None, :, None].astype(np.float32)
            out = out * (1 - w) + soft * w
    else:
        out = hull.copy()
    ext, jh = out.copy(), int((P["hem_open_y"] - y[0]) / S)
    ext[:, jh:, :] = out[:, jh:jh + 1, :]           # continue past the hem so the inside stays open
    n = P["neck"]; r = n["radius"]
    if "bottom_y" in n:  # upright collar: elliptic tube, cut down to a neckline that dips toward the front
        neck = np.minimum((1 - np.sqrt((X / r[0]) ** 2 + ((Z - n["center_z"]) / r[1]) ** 2)) * r[0],
                          n["bottom_y"] + n["tilt"] * Z - Y)
    else:
        neck = (1 - np.sqrt((X / r[0]) ** 2 + ((Y - n["center_y"]) / r[1]) ** 2 + ((Z - n["center_z"]) / r[2]) ** 2)) * r[0]
    if P.get("shell"):  # one thin cloth surface: solid outer volume minus clean cuts at neck, hem and cuffs
        cut = np.maximum(neck, Y - P["hem_open_y"]).astype(np.float32)
        q = P.get("cuff_cut")
        if q:
            a, b = q["normal"]
            cut = np.maximum(cut, np.where(np.abs(X) > q["min_x"], a * np.abs(X) + b * Y - q["plane"], -99)).astype(np.float32)
        out = nd.gaussian_filter(out, .6)
        keep = out > 0
        out[keep & ~largest(keep)] = -1
        return np.minimum(out, -cut), out, cut, seam
    out = smin(out, -np.maximum(ext - P["thickness"], neck), 1.5).astype(np.float32)
    inside = out > 0
    out[inside & ~largest(inside)] = -1
    return nd.gaussian_filter(out, .6)


def surface(field, x, y, z, hull=None, cut=None):
    """Mesh the field, remove voxel terraces, return vertices, faces, outward normals and the neighbour matrix."""
    v, f, g, _ = marching_cubes(field, 0, step_size=1)
    if cut is not None:  # remove the cap faces on the cut surfaces, then unused vertices and stray pieces
        m = v[f].mean(1).T
        on_cut = (np.abs(nd.map_coordinates(cut, m, order=1)) < 1.2) & (nd.map_coordinates(hull, m, order=1) > .8)
        f = f[~on_cut]
        lab = np.zeros(len(v), int); used = np.unique(f); lab[used] = np.arange(len(used))
        v, g, f = v[used], g[used], lab[f]
        from scipy.sparse.csgraph import connected_components
        e = np.vstack([f[:, [0, 1]], f[:, [1, 2]]])
        _, comp = connected_components(coo_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), shape=(len(v),) * 2), directed=False)
        big = np.bincount(comp).argmax(); kf = (comp[f] == big).all(1)
        f = f[kf]; used = np.unique(f); lab = np.zeros(len(v), int); lab[used] = np.arange(len(used))
        v, g, f = v[used], g[used], lab[f]
    at = lambda p: field[tuple(np.clip(np.rint(p).astype(int), 0, np.array(field.shape) - 1).T)]
    inward = np.mean(at(v[::50] + g[::50] * 2) > at(v[::50])) > .5
    out = (-g if inward else g).astype(np.float32)
    v = (v * S + [x[0], y[0], z[0]]).astype(np.float32)
    e = np.vstack([f[:, [0, 1]], f[:, [1, 2]], f[:, [2, 0]]])
    A = coo_matrix((np.ones(len(e), np.float32), (e[:, 0], e[:, 1])), shape=(len(v),) * 2).tocsr()
    A = A + A.T
    A.data[:] = 1
    A = diags(1 / np.maximum(np.asarray(A.sum(1)).ravel(), 1)).astype(np.float32) @ A
    for _ in range(12):  # Taubin smoothing: smooths without shrinking
        v = v + .5 * (A @ v - v)
        v = v - .52 * (A @ v - v)
    v = v.astype(np.float32)
    fn = np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]])
    n = np.zeros_like(v)
    for i in range(3):
        np.add.at(n, f[:, i], fn)
    n *= np.sign((n * out).sum())
    for _ in range(3):
        n = n * .5 + .5 * (A @ n)
    return v, f, (n / (np.linalg.norm(n, axis=1, keepdims=True) + 1e-9)).astype(np.float32), A


def shade(v, n, A, axis, frames, mattes, P):
    """One brightness per vertex, taken from the photos that face it most directly and are not blocked."""
    acc, wt = np.zeros(len(v), np.float32), np.full(len(v), 1e-6, np.float32)
    half = SIZE // 2 + 2
    for k in range(N):
        u, w = rotate(v, k)
        facing = rotate(n, k)[1]
        u = u + axis
        gu, gy = np.clip((u / 2).astype(int), 0, half - 1), np.clip((v[:, 1] / 2).astype(int), 0, half - 1)
        near = np.full((half, half), -1e3, np.float32)
        np.maximum.at(near, (gy, gu), w)
        near = nd.maximum_filter(near, 3)
        ok = (facing > .15) & (w > near[gy, gu] - 7)
        im = np.asarray(Image.open(frames / f"{ORDER[k]:02d}.webp").convert("L")).astype(np.float32) / 255
        # Spread cloth colour over the backdrop so the edges do not pick up the background.
        i = nd.distance_transform_edt(~nd.binary_erosion(mattes[k] > 127, iterations=3), return_distances=False, return_indices=True)
        W = np.where(ok, facing ** 8, 0)
        acc += W * nd.map_coordinates(im[i[0], i[1]], [v[:, 1], u], order=1, mode="nearest")
        wt += W
    c, bad = acc / wt, wt < 1e-4
    ref = np.percentile(c[~bad], 97)
    c[bad] = P.get("inside_shade", .62)  # inside of the garment
    # Shoulder tops face up, so no photo sees them: copy from the nearest visible cloth.
    top = bad & (n[:, 1] < -.25) & (v[:, 1] < P["shoulder_fill_max_y"])
    if top.any():
        seen = np.where(~bad & (n[:, 1] < .2))[0]
        c[top] = np.median(c[seen[cKDTree(v[seen]).query(v[top], k=12)[1]]], axis=1)
        for _ in range(10):
            c[top] = (.4 * c + .6 * (A @ c))[top]
    c = np.clip((.6 * c + .4 * (A @ c)) / ref, 0, 1)
    for _ in range(P.get("shade_smooth", 0)):  # evens out lighting differences between photos (grey blotches on white)
        c = .5 * c + .5 * (A @ c)
    q = P.get("cuff")
    if q:  # cuffs are closed geometry painted dark
        a, b = q["normal"]
        ax = np.abs(v[:, 0])
        cap = (ax > q["min_x"]) & (a * ax + b * v[:, 1] > q["min_plane"]) & (v[:, 1] < q["max_y"])
        t = np.clip((n[:, 0] * np.sign(v[:, 0]) * a + n[:, 1] * b - .75) / .15, 0, 1)
        c = np.where(cap, c * (1 - t) + .4 * t, c)
    print(f"vertices={len(v)}  unseen={bad.mean():.0%} (about half is the inside)  shoulder fill={top.sum()}")
    return c


def boundary_loops(f):
    """Ordered vertex loops along the open edges of a mesh."""
    e = np.sort(np.vstack([f[:, [0, 1]], f[:, [1, 2]], f[:, [2, 0]]]), 1)
    u, cnt = np.unique(e, axis=0, return_counts=True)
    nxt = {}
    for a_, b_ in u[cnt == 1]:
        nxt.setdefault(a_, []).append(b_); nxt.setdefault(b_, []).append(a_)
    seen, loops = set(), []
    for s in nxt:
        if s in seen: continue
        loop, prev, cur = [s], -1, s; seen.add(s)
        while True:
            cand = [q for q in nxt[cur] if q != prev and q not in seen]
            if not cand: break
            prev, cur = cur, cand[0]; loop.append(cur); seen.add(cur)
        if len(loop) > 20: loops.append(np.array(loop))
    return loops


def tube(p, r, closed, sides=8, up=None):
    """Vertices, faces (local indices) and normals of a round tube along polyline p."""
    p = np.asarray(p, np.float64)
    T = (np.roll(p, -1, 0) - np.roll(p, 1, 0)) if closed else np.gradient(p, axis=0)
    T /= np.linalg.norm(T, axis=1, keepdims=True) + 1e-9
    ref = np.tile([0., -1., 0.], (len(p), 1)) if up is None else up
    N0 = ref - (ref * T).sum(1, keepdims=True) * T
    bad = np.linalg.norm(N0, axis=1) < 1e-3; N0[bad] = [1, 0, 0]
    N0 /= np.linalg.norm(N0, axis=1, keepdims=True); B = np.cross(T, N0)
    th = np.linspace(0, 2 * np.pi, sides, endpoint=False)
    d = np.cos(th)[None, :, None] * N0[:, None] + np.sin(th)[None, :, None] * B[:, None]
    ring = (p[:, None] + r * d).reshape(-1, 3)
    m = len(p); i = np.arange(m if closed else m - 1)[:, None]; j = np.arange(sides)[None, :]
    a0 = i * sides + j; a1 = i * sides + (j + 1) % sides; b0 = ((i + 1) % m) * sides + j; b1 = ((i + 1) % m) * sides + (j + 1) % sides
    return ring.astype(np.float32), np.stack([a0, b0, a1, a1, b0, b1], -1).reshape(-1, 3), d.reshape(-1, 3).astype(np.float32)


def grid_faces(rows, cols, base):
    i = np.arange(rows - 1)[:, None]; j = np.arange(cols - 1)[None, :]
    a = base + i * cols + j
    return np.stack([a, a + cols, a + 1, a + 1, a + cols, a + cols + 1], -1).reshape(-1, 3)


def smooth_edges(v, f, iters=12):
    """Ease every open edge (neck, cuffs, hem) onto a smooth curve so cuts read clean, not stair-stepped."""
    v = v.copy()
    for L in boundary_loops(f):
        p = v[L].astype(np.float64)
        for _ in range(iters):
            p = .25 * np.roll(p, 1, 0) + .5 * p + .25 * np.roll(p, -1, 0)
        v[L] = p
    return v


def calm_colours(v, c, box, r=10.):
    """Blur the photo shading inside a front box so baked-in details from the 3D photos do not fight the flat-measured ones."""
    x0, x1, y0, y1, zmin = box
    m = (v[:, 0] > x0) & (v[:, 0] < x1) & (v[:, 1] > y0) & (v[:, 1] < y1) & (v[:, 2] > zmin)
    if not m.any(): return c
    tree = cKDTree(v); c = c.copy(); idx = np.where(m)[0]
    nb = tree.query_ball_point(v[idx], r)
    c[idx] = [c[j].mean() for j in nb]
    return c


def add_polo(v, f, n, c, P):
    """Polo details as geometry: a turned-down collar (stand + fall) on the neck edge, a raised placket and buttons."""
    q = P["polo"]
    loops = boundary_loops(f)
    neck = min(loops, key=lambda L: v[L, 1].mean())
    p = v[neck].astype(np.float64)
    for _ in range(8):
        p = .25 * np.roll(p, 1, 0) + .5 * p + .25 * np.roll(p, -1, 0)
    cz = p[:, 2].mean()
    gap = (p[:, 2] > cz) & (np.abs(p[:, 0]) < q["placket_half"])  # the collar ends either side of the placket
    k = np.where(gap)[0]
    if len(k):  # start just after the gap so the kept points run from one front end round the back to the other
        start = (k[np.argmax(np.diff(np.r_[k, k[0] + len(p)]))] + 1) % len(p)
        p = np.roll(p, -start, 0); gap = np.roll(gap, -start)
    p = p[~gap]
    o = np.c_[p[:, 0], np.zeros(len(p)), p[:, 2] - cz]; o /= np.linalg.norm(o, axis=1, keepdims=True)
    t = np.abs(np.arctan2(p[:, 0], -(p[:, 2] - cz))) / np.pi  # 0 at the back, 1 at the front
    up = np.array([0., -1., 0.]); dn = -up
    hf = (q["fall_back"] + (q["fall_front"] - q["fall_back"]) * t ** 2)[:, None]
    wo = (q["out_back"] + (q["out_front"] - q["out_back"]) * t ** 2)[:, None]
    s = p + up * q["stand"]
    o = o + np.c_[np.sign(p[:, 0]), np.zeros((len(p), 2))] * (q["tip_spread"] * t ** 3)[:, None]  # collar points flare sideways
    o /= np.linalg.norm(o, axis=1, keepdims=True)
    rows = [p, p + up * q["stand"] * .55, s, s + o * (wo * .3 + 2.5) + dn * (hf * .18 - 1.5), s + o * (wo * .65) + dn * hf * .55, s + o * wo + dn * hf]
    G = np.stack(rows)                                     # rows x cols x 3
    if "tip" in q:  # collar points placed where the flat design has them; the fall eases from the stand to that edge
        u = np.linspace(0, 1, len(p)); wt = np.clip(1 - np.minimum(u, 1 - u) / q.get("tip_span", .2), 0, 1) ** 2; end = G[5].copy()
        end[:, 0] = (1 - wt) * end[:, 0] + wt * np.sign(p[:, 0]) * q["tip"][0]
        end[:, 1] = (1 - wt) * end[:, 1] + wt * q["tip"][1]
        G[5] = end; G[3] = G[2] + (end - G[2]) * .3 + o * 2; G[4] = G[2] + (end - G[2]) * .65 + o * 1.5
        for r_ in (3, 4, 5):  # ease the fall edge into the points: no kinks where the back fall meets the pinned tips
            for _ in range(6): G[r_][1:-1] = .25 * G[r_][:-2] + .5 * G[r_][1:-1] + .25 * G[r_][2:]
    tree = cKDTree(v)  # lay the fall on the cloth: any fall point inside the body moves to just outside its surface
    for r_ in range(3, len(rows)):
        for _ in range(3):
            d_, i_ = tree.query(G[r_], k=12)  # averaged local surface: single nearest points made spiky edges
            nn = n[i_].mean(1); nn /= np.linalg.norm(nn, axis=1, keepdims=True) + 1e-9
            gap_ = ((G[r_] - v[i_].mean(1)) * nn).sum(1)
            lift = np.clip(q["fall_gap"] - gap_, 0, 12)
            G[r_] += nn * lift[:, None]
        for _ in range(6):  # keep the fall edge smooth after snapping (open strip: ends stay put)
            G[r_][1:-1] = .25 * G[r_][:-2] + .5 * G[r_][1:-1] + .25 * G[r_][2:]
    R, Cn = G.shape[:2]
    c = c.copy()  # soft shadow cast on the body just below the collar's outer edge and front ends
    edge_pts = np.vstack([G[-1], G[:, 0], G[:, -1]])
    d_, j_ = cKDTree(edge_pts).query(v, k=1)
    below = v[:, 1] > edge_pts[j_, 1] - 1
    c = (c * (1 - q["collar_shadow"] * np.exp(-d_ / 3.5) * below * (d_ < 14))).astype(np.float32)
    gv = G.reshape(-1, 3).astype(np.float32); gf = grid_faces(R, Cn, 0)
    fn = np.cross(gv[gf[:, 1]] - gv[gf[:, 0]], gv[gf[:, 2]] - gv[gf[:, 0]]); gn = np.zeros_like(gv)
    for i in range(3): np.add.at(gn, gf[:, i], fn)
    gn /= np.linalg.norm(gn, axis=1, keepdims=True) + 1e-9
    want = np.tile(o, (R, 1)) + np.repeat(np.array([0, 0, 0, .6, .9, .9])[:, None], Cn, 0) * up  # stand: outward; fall: outward and up
    gn *= np.sign((gn * want).sum(1, keepdims=True) + 1e-9)  # outward on the stand, outward/up on the fall
    gc = np.repeat(np.array([.84, .88, .93, .97, .97, .96])[:, None], Cn, 1).ravel().astype(np.float32)
    parts = [(gv, gf, gn, gc)]
    hr = q["edge_radius"]
    for line in (G[-1], G[:, 0], G[:, -1]):  # rolled edge round the fall and down both front ends
        tv, tf, tn = tube(line, hr, False); parts.append((tv, tf, tn, np.full(len(tv), .95, np.float32)))
    # raised placket: lift the body inside the placket and press a stitched outline round it
    x0, x1, yt, yb = -q["placket_half"] + q["placket_dx"], q["placket_half"] + q["placket_dx"], p[:, 1].max() - 4, q["placket_bottom"]
    front = v[:, 2] > cz
    inside = front & (v[:, 0] > x0) & (v[:, 0] < x1) & (v[:, 1] > yt) & (v[:, 1] < yb)
    v = v.copy()
    c = calm_colours(v, c, (x0 - 14, x1 + 14, yt - 6, yb + 30, cz))
    v[inside] += n[inside] * q["placket_lift"]
    dx_ = np.minimum(np.abs(v[:, 0] - x0), np.abs(v[:, 0] - x1)); dy_ = np.abs(v[:, 1] - yb)
    side_w = np.exp(-(dx_ / 1.4) ** 2) * ((v[:, 1] > yt) & (v[:, 1] < yb + 1)); bot_w = np.exp(-(dy_ / 1.4) ** 2) * ((v[:, 0] > x0 - 1) & (v[:, 0] < x1 + 1))
    c = np.where(front, c * (1 - .2 * np.maximum(side_w, bot_w)), c).astype(np.float32)
    # buttons: small domed discs sitting on the placket, along its centre line
    for by in q["buttons"]:
        cand = np.where(front & (np.abs(v[:, 0] - q["placket_dx"]) < 4) & (np.abs(v[:, 1] - by) < 3))[0]
        if not len(cand): continue
        i0 = cand[np.argmax(v[cand, 2])]; ctr, nz = v[i0].astype(np.float64), n[i0].astype(np.float64)
        a1 = np.cross(nz, [0, 1, 0]); a1 /= np.linalg.norm(a1); a2 = np.cross(nz, a1)
        th = np.linspace(0, 2 * np.pi, 16, endpoint=False); rr = q["button_radius"]
        ringb = ctr + np.cos(th)[:, None] * a1 * rr + np.sin(th)[:, None] * a2 * rr
        ringt = ringb + nz * 1.6; top = ctr + nz * 2.4
        bv = np.vstack([ringb, ringt, top[None]]).astype(np.float32)
        j = np.arange(16); jn = (j + 1) % 16
        bf = np.vstack([np.stack([j, 16 + j, jn], 1), np.stack([jn, 16 + j, 16 + jn], 1), np.stack([16 + j, 32 + 0 * j, 16 + jn], 1)])
        side = np.cos(th)[:, None] * a1 + np.sin(th)[:, None] * a2
        bn = np.vstack([side, (side * .5 + nz * .85), nz[None]]).astype(np.float32)
        bc = np.r_[np.full(16, .62), np.full(16, .78), .86].astype(np.float32)
        parts.append((bv, bf, bn, bc))
    V, F, N_, C = [v], [f], [n], [c]; base = len(v)
    for pv, pf, pn, pc in parts:
        V.append(pv); F.append(pf + base); N_.append(pn); C.append(pc); base += len(pv)
    print(f"polo: collar {Cn} cols, tips {G[-1][0].round()} {G[-1][-1].round()}, neck ends {G[0][0].round()} {G[0][-1].round()}, buttons {len(q['buttons'])}")
    return np.vstack(V).astype(np.float32), np.vstack(F), np.vstack(N_).astype(np.float32), np.concatenate(C).astype(np.float32)


def add_hems(v, f, n, c, r, sides=8, skip_top=False):
    """Sweep a small tube along each open edge (neck, cuffs, hem) so edges read as folded, stitched cloth."""
    e = np.sort(np.vstack([f[:, [0, 1]], f[:, [1, 2]], f[:, [2, 0]]]), 1)
    u, cnt = np.unique(e, axis=0, return_counts=True)
    b = u[cnt == 1]
    nxt = {}
    for a_, b_ in b:
        nxt.setdefault(a_, []).append(b_); nxt.setdefault(b_, []).append(a_)
    seen, loops = set(), []
    for s in nxt:
        if s in seen: continue
        loop, prev, cur = [s], -1, s; seen.add(s)
        while True:
            cand = [q for q in nxt[cur] if q != prev and q not in seen]
            if not cand: break
            prev, cur = cur, cand[0]; loop.append(cur); seen.add(cur)
        if len(loop) > 20: loops.append(np.array(loop))
    if skip_top: loops.pop(int(np.argmin([v[L, 1].mean() for L in loops])))
    V, F, Nn, C = [v], [f], [n], [c]
    base = len(v)
    for L in loops:
        p = v[L].astype(np.float64)
        for _ in range(6):  # smooth the edge line so the hem runs clean
            p = .25 * np.roll(p, 1, 0) + .5 * p + .25 * np.roll(p, -1, 0)
        T = np.roll(p, -1, 0) - np.roll(p, 1, 0); T /= np.linalg.norm(T, axis=1, keepdims=True) + 1e-9
        N0 = n[L] - (n[L] * T).sum(1, keepdims=True) * T; N0 /= np.linalg.norm(N0, axis=1, keepdims=True) + 1e-9
        B = np.cross(T, N0)
        th = np.linspace(0, 2 * np.pi, sides, endpoint=False)
        d = np.cos(th)[None, :, None] * N0[:, None] + np.sin(th)[None, :, None] * B[:, None]
        ring = (p[:, None] + N0[:, None] * r * .4 + r * d).reshape(-1, 3)
        m = len(L); i = np.arange(m)[:, None]; j = np.arange(sides)[None, :]
        a0 = base + i * sides + j; a1 = base + i * sides + (j + 1) % sides
        b0 = base + ((i + 1) % m) * sides + j; b1 = base + ((i + 1) % m) * sides + (j + 1) % sides
        F.append(np.stack([a0, b0, a1, a1, b0, b1], -1).reshape(-1, 3))
        V.append(ring.astype(np.float32)); Nn.append(d.reshape(-1, 3).astype(np.float32))
        C.append(np.repeat(c[L] * .97, sides).astype(np.float32))
        base += len(ring)
    print(f"hems={len(loops)} edges")
    return np.vstack(V).astype(np.float32), np.vstack(F), np.vstack(Nn), np.concatenate(C)


def contact_sheet(v, n, c, axis, path):
    """Top row: shape only. Bottom row: photo shading. Views 0, 45, 90, 180, 315 degrees."""
    rows = []
    for photo in (False, True):
        row = []
        for deg in (0, 45, 90, 180, 315):
            u, w = rotate(v, None, deg)
            o = np.argsort(w)
            val = (c if photo else .2 + .8 * np.clip(rotate(n, None, deg)[1] * .8 - n[:, 1] * .4, 0, 1))[o]
            im = np.full((SIZE, SIZE), .3)
            for a in range(3):
                for b in range(3):
                    im[np.clip(v[o, 1].astype(int) + a, 0, SIZE - 1), np.clip((u + axis)[o].astype(int) + b, 0, SIZE - 1)] = val
            row.append(im)
        rows.append(np.hstack(row))
    Image.fromarray((np.vstack(rows) * 255).clip(0, 255).astype(np.uint8)).resize((2000, 800)).save(path)


def three_files(cache):
    """Three.js from npm, checked against the registry's published hash."""
    names = {"three.module.js": "build/three.module.js", "three.core.js": "build/three.core.js",
             "OrbitControls.js": "examples/jsm/controls/OrbitControls.js", "LICENSE": "LICENSE"}
    if not all((cache / n).exists() for n in names):
        cache.mkdir(parents=True, exist_ok=True)
        dist = json.load(urllib.request.urlopen(f"https://registry.npmjs.org/three/{THREE}"))["dist"]
        raw = urllib.request.urlopen(dist["tarball"]).read()
        if "sha512-" + base64.b64encode(hashlib.sha512(raw).digest()).decode() != dist["integrity"]:
            raise SystemExit("Three.js download does not match its published hash")
        tar = tarfile.open(fileobj=io.BytesIO(raw))
        for n, member in names.items():
            (cache / n).write_bytes(tar.extractfile("package/" + member).read())
    return {n: (cache / n).read_text(encoding="utf-8") for n in names}


def write_page(v, f, n, c, P, template, out):
    ring = v[np.abs(v[:, 1] - P["measure_y"]) < 3][:, [0, 2]]
    a = np.arctan2(ring[:, 1], ring[:, 0])
    pts = [ring[(a >= t) & (a < t + .1)] for t in np.arange(-np.pi, np.pi, .1)]
    pts = np.array([p[np.argmax((p ** 2).sum(1))] for p in pts if len(p)])
    mm = P["flat_chest_mm"] * 2 / np.linalg.norm(pts - np.roll(pts, 1, 0), axis=1).sum()
    centre = (v[:, 1].min() + v[:, 1].max()) / 2
    flip = np.array([1, -1, 1], np.float32)  # y up for WebGL
    p = (v - [0, centre, 0]) * flip
    data = b"".join([np.array([len(v), f.size], np.uint32).tobytes(), f.astype(np.uint32).tobytes(),
                     np.rint(p * 64).astype(np.int16).tobytes(), np.rint(n * flip * 127).astype(np.int8).tobytes(),
                     np.rint(c * 255).astype(np.uint8).tobytes()])
    js = three_files(out / "three")
    uri = lambda s: "data:text/javascript;base64," + base64.b64encode(s.encode()).decode()
    html = template.read_text(encoding="utf-8")
    for key, val in {"@@THREE@@": uri(js["three.module.js"].replace("'./three.core.js'", "'three-core'")),
                     "@@CORE@@": uri(js["three.core.js"]), "@@ORBIT@@": uri(js["OrbitControls.js"]),
                     "@@MESH@@": base64.b64encode(gzip.compress(data, 9)).decode(), "@@MM@@": f"{mm:.4f}", "@@NAME@@": P["name"]}.items():
        html = html.replace(key, val)
    (out / "shirt-3d.html").write_text(html, encoding="utf-8")
    print(f"scale={mm:.3f} mm/px  page={len(html) / 1e6:.1f} MB")


def write_web(v, f, n, c, P, axis, path, tris=110000):
    """Compact mesh for the website: decimated, with the photo shading split into fold detail (kept) and the studio's
    broad light (mostly dropped), so live 3D lights do the broad shading. Binary, gzipped:
    u32 nv, u32 nf, f32 mm_per_px, f32 axis_x, f32 centre_y, i16 xyz*16 (photo px, x from the axis, y down), u8 shade, i8 normal xyz*127, u16|u32 faces."""
    import pyfqmr
    e = np.vstack([f[:, [0, 1]], f[:, [1, 2]], f[:, [2, 0]]])
    A = coo_matrix((np.ones(len(e), np.float32), (e[:, 0], e[:, 1])), shape=(len(v),) * 2).tocsr(); A = A + A.T; A.data[:] = 1
    A = diags(1 / np.maximum(np.asarray(A.sum(1)).ravel(), 1)).astype(np.float32) @ A
    low = c.astype(np.float32).copy()
    for _ in range(80):  # about 3 cm of blur: the studio's light, not the folds
        low = .5 * low + .5 * (A @ low)
    ref = np.percentile(low, 95)
    detail = np.clip(c / np.maximum(low, .05), .4, 1.25) * (.72 + .28 * np.clip(low / ref, 0, 1))
    ring = v[np.abs(v[:, 1] - P["measure_y"]) < 3][:, [0, 2]]
    a = np.arctan2(ring[:, 1], ring[:, 0])
    pts = [ring[(a >= t) & (a < t + .1)] for t in np.arange(-np.pi, np.pi, .1)]
    pts = np.array([q[np.argmax((q ** 2).sum(1))] for q in pts if len(q)])
    mm = P["flat_chest_mm"] * 2 / np.linalg.norm(pts - np.roll(pts, 1, 0), axis=1).sum() if P.get("flat_chest_mm") else P.get("mm_per_px", 1.3)
    s = pyfqmr.Simplify(); s.setMesh(v.astype(np.float64), f.astype(np.int32))
    s.simplify_mesh(target_count=tris, aggressiveness=6, preserve_border=True, verbose=False)
    v2, f2, _ = s.getMesh()
    # Shade from the full mesh, before the smoothing below moves the points. The cloth is a 6px shell: only take
    # points facing the same way, or the outside picks up the dark inside and shows blotches.
    g = np.cross(v2[f2[:, 1]] - v2[f2[:, 0]], v2[f2[:, 2]] - v2[f2[:, 0]])
    n2 = np.zeros_like(v2); [np.add.at(n2, f2[:, k], g) for k in range(3)]
    n2 /= np.maximum(np.linalg.norm(n2, axis=1, keepdims=True), 1e-9)
    d, i = cKDTree(v).query(v2, k=16)
    agree = np.einsum("ijk,ik->ij", n[i], n2)
    if np.median(agree[:, 0]) < 0: agree = -agree  # the mesh and the decimated copy may wind opposite ways
    # The hull is carved from 2px voxels: under live lights its stair steps show as stripes. The photo shading hid
    # them in the prototype; here a Taubin pass (shrink, then grow back) irons them out and keeps the volume.
    e2 = np.vstack([f2[:, [0, 1]], f2[:, [1, 2]], f2[:, [2, 0]]])
    B = coo_matrix((np.ones(len(e2)), (e2[:, 0], e2[:, 1])), shape=(len(v2),) * 2).tocsr(); B = B + B.T; B.data[:] = 1
    B = diags(1 / np.maximum(np.asarray(B.sum(1)).ravel(), 1)) @ B
    def taubin(p, k):
        for _ in range(k):
            for lam in (.5, -.53):
                p = p + lam * (B @ p - p)
        return p
    v2 = taubin(v2, 25)
    # Normals come from a much smoother copy: the light then reads the garment's real volume, not the leftover voxel
    # facets and the flat panels where the sleeves were added. The photo shading still gives the fine folds.
    vs = taubin(v2, 120)
    fn = np.cross(vs[f2[:, 1]] - vs[f2[:, 0]], vs[f2[:, 2]] - vs[f2[:, 0]])
    nrm = np.zeros_like(vs); [np.add.at(nrm, f2[:, k], fn) for k in range(3)]
    nrm /= np.maximum(np.linalg.norm(nrm, axis=1, keepdims=True), 1e-9)
    w = np.maximum(agree, 0) ** 4 / (d + .5) + 1e-6; sh = (detail[i] * w).sum(1) / w.sum(1)
    centre = (v2[:, 1].min() + v2[:, 1].max()) / 2
    idx = f2.astype(np.uint16 if len(v2) < 65536 else np.uint32)
    data = b"".join([np.array([len(v2), f2.size], np.uint32).tobytes(), np.array([mm, axis, centre], np.float32).tobytes(),
                     np.rint(v2 * 16).astype(np.int16).tobytes(), np.rint(np.clip(sh / 1.25, 0, 1) * 255).astype(np.uint8).tobytes(),
                     np.rint(nrm * 127).astype(np.int8).tobytes(), idx.tobytes()])
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_bytes(gzip.compress(data, 9))
    print(f"web mesh: {len(v2)} vertices, {len(f2)} faces, {mm:.3f} mm/px, {path.stat().st_size / 1e6:.2f} MB -> {path}")


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--frames", type=Path, required=True)
    ap.add_argument("--params", type=Path, required=True)
    ap.add_argument("--out", type=Path, default=Path("out"))
    ap.add_argument("--web", type=Path, help="also write the compact website mesh here (e.g. .../public/garments-3d/tee.bin)")
    ap.add_argument("--solid", action="store_true", help="no cloth step: mesh the visual hull as is (caps)")
    o = ap.parse_args()
    P = json.loads(o.params.read_text(encoding="utf-8"))
    o.out.mkdir(parents=True, exist_ok=True)
    meta = o.frames / "frames.json"
    J = json.loads(meta.read_text(encoding="utf-8")) if meta.exists() else {}
    if J.get("direction") == -1:
        ORDER[:] = [(N - k) % N for k in range(N)]; print("reversed set: reading views backwards")
    if "turn_deg" in J:  # per photo file; view 0 is at 0, and the views keep increasing round the turn
        ANGLE[:] = [J["turn_deg"][ORDER[k]] % 360 if k else 0. for k in range(N)]
        print("photo angles from frames.json turn_deg, largest shift from even", round(max(abs(a - k * 360 / N) for k, a in enumerate(ANGLE)), 1))
    mattes = [np.asarray(Image.open(o.frames / f"m{ORDER[k]:02d}.png").convert("L")) for k in range(N)]
    hull, x, y, z, axis = visual_hull(mattes, P.get("hull_keep", .9))
    if o.solid:
        v, f, n, A = surface(hull, x, y, z)
    elif P.get("shell"):
        solid, body, cut, seam = cloth(hull, x, y, z, P)
        v, f, n, A = surface(solid, x, y, z, body, cut)
        if seam is not None:  # set-in sleeve: a shallow groove along the armhole
            g = nd.map_coordinates(seam, [(v[:, 0] - x[0]) / S, (v[:, 1] - y[0]) / S, (v[:, 2] - z[0]) / S], order=1)
            w = np.exp(-(g / P.get("seam_width", 2.5)) ** 2) * np.clip((np.abs(v[:, 0]) - P.get("seam_min_x", 60)) / 12, 0, 1) * (v[:, 1] < P["armpit_y"] + 10)
            v = (v - n * P.get("seam_depth", 1.8) * w[:, None]).astype(np.float32)
            seam_w = w
            arm_w = np.clip(-g / P.get("lift_blend", 10), 0, 1) * np.clip((np.abs(v[:, 0]) - 105) / 30, 0, 1)  # 1 on the sleeve, 0 on the body
    else:
        v, f, n, A = surface(cloth(hull, x, y, z, P), x, y, z)
    c = shade(v, n, A, axis, o.frames, mattes, P)
    if P.get("shell") and "seam_w" in dir():
        c = c * (1 - .22 * seam_w)
    if P.get("sleeve_lift") and "arm_w" in dir():  # swing the sleeves away from the body about the shoulder point
        px, py = P["lift_pivot"]
        for side in (-1, 1):
            s = (np.sign(v[:, 0]) == side) & (arm_w > 0)
            phi = -side * np.deg2rad(P["sleeve_lift"]) * arm_w[s]
            co, si = np.cos(phi), np.sin(phi)
            dx, dy = v[s, 0] - side * px, v[s, 1] - py
            v[s, 0], v[s, 1] = side * px + dx * co - dy * si, py + dx * si + dy * co
            nx, ny = n[s, 0].copy(), n[s, 1].copy()
            n[s, 0], n[s, 1] = nx * co - ny * si, nx * si + ny * co
    if P.get("shell"):
        v = smooth_edges(v, f, P.get("edge_smooth", 12))
        cb = P.get("cuff_band")
        if cb:  # ribbed cuff band (from the flat design): a pressed line a band-width above each cuff edge
            a_, b_ = P["cuff_cut"]["normal"]; d_ = P["cuff_cut"]["plane"] - (a_ * np.abs(v[:, 0]) + b_ * v[:, 1])
            w = np.exp(-((d_ - cb["width"]) / 1.6) ** 2) * (np.abs(v[:, 0]) > P["cuff_cut"]["min_x"] - 10)
            v = (v - n * cb["depth"] * w[:, None]).astype(np.float32); c = (c * (1 - .18 * w)).astype(np.float32)
        v, f, n, c = add_hems(v, f, n, c, P.get("hem_radius", 2.4), skip_top="polo" in P)
        if "polo" in P:
            v, f, n, c = add_polo(v, f, n, c, P)
    contact_sheet(v, n, c, axis, o.out / "contact-sheet.png")
    np.savez(o.out / "mesh.npz", v=v, f=f, n=n, c=c, axis=axis)
    if o.web:
        write_web(v, f, n, c, P, axis, o.web)
    else:
        write_page(v, f, n, c, P, Path(__file__).with_name("viewer_template.html"), o.out)
