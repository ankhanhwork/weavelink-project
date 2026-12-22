# /// script
# requires-python = ">=3.11"
# dependencies = ["numpy", "trimesh", "embreex"]
# ///
"""Turn a real 3D garment (one-mesh .glb, front toward +z, y up) into the compact website mesh.

    uv run model_to_web.py <repo>/apps/storefront/public/design-templates/tee-spin-v1/model.glb \
        <repo>/apps/storefront/public/garments-3d/tee-model.bin --top 110 --bottom 620 --mm-per-unit 915.355

Same binary format as `write_web` in build_shirt.py. The shade byte holds soft shadow (ambient occlusion): how much
open sky each point of the cloth sees, so folds, armpits and the inside of the collar are darker.
--top/--bottom: where the garment starts and ends in the photo set's 720 px frame, so it keeps the photos' size.
"""
import argparse, gzip
from pathlib import Path
import numpy as np
import trimesh
from embreex.mesh_construction import TriangleMesh
from embreex.rtcore_scene import EmbreeScene

RAYS, REACH = 128, .35  # directions per point; how far (model units) other cloth still casts soft shadow


def occlusion(m, n):
    i = np.arange(RAYS) + .5  # an even spread over the half sphere, denser along the normal (cosine weighted)
    r, a = np.sqrt(i / RAYS), i * 2.399963
    local = np.c_[r * np.cos(a), r * np.sin(a), np.sqrt(1 - i / RAYS)]
    t = np.cross(n, np.where(np.abs(n[:, :1]) > .9, [[0, 1, 0]], [[1, 0, 0]])); t /= np.linalg.norm(t, axis=1)[:, None]
    b, open_ = np.cross(n, t), np.zeros(len(n))
    scene = EmbreeScene(); TriangleMesh(scene, m.triangles.astype(np.float32))
    start = (m.vertices + n * .002).astype(np.float32)
    for x, y, z in local:
        far = scene.run(start, (t * x + b * y + n * z).astype(np.float32), query="DISTANCE")  # 1e37 when nothing is hit
        open_ += np.clip(far / REACH, 0, 1) / RAYS
    return open_


def soften(m, x, times):
    """Averages a per-point value with its neighbours: single dark or bright points show as specks on plain cloth."""
    e = np.r_[m.edges_unique, m.edges_unique[:, ::-1]]
    count = np.bincount(e[:, 0], minlength=len(x)) + 1.
    for _ in range(times):
        x = np.stack([(np.bincount(e[:, 0], c[e[:, 1]], len(x)) + c) / count for c in x.T], 1)
    return x


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("glb", type=Path); ap.add_argument("out", type=Path)
    ap.add_argument("--top", type=float, required=True); ap.add_argument("--bottom", type=float, required=True)
    ap.add_argument("--mm-per-unit", type=float, required=True)
    o = ap.parse_args()
    m = trimesh.load(o.glb, force="mesh"); m.merge_vertices()
    v, f, n = np.asarray(m.vertices), np.asarray(m.faces), np.asarray(m.vertex_normals)
    n = np.where(np.linalg.norm(n, axis=1)[:, None] > .5, n, [0, 0, 1])  # a few stray points have no normal
    n = soften(m, n, 2); n /= np.maximum(np.linalg.norm(n, axis=1), 1e-6)[:, None]
    ao = np.clip(soften(m, occlusion(m, n)[:, None], 3)[:, 0], .3, 1) ** 1.4
    k = (o.bottom - o.top) / np.ptp(v[:, 1])
    p = np.c_[v[:, 0] * k, o.bottom - (v[:, 1] - v[:, 1].min()) * k, v[:, 2] * k]
    # First-use order for vertices makes the indices small steps, which gzip packs much better.
    order = np.lexsort((np.rint(p[:, 0] / 12), np.rint(p[:, 2] / 12), np.rint(p[:, 1] / 6)))
    new = np.empty_like(order); new[order] = np.arange(len(order))
    p, n, ao, f = p[order], n[order], ao[order], new[f]
    f = f[np.argsort(f.min(1))]
    idx = f.astype(np.uint16 if len(v) < 65536 else np.uint32)
    data = b"".join([np.array([len(v), f.size], np.uint32).tobytes(), np.array([o.mm_per_unit / k, 360, 360], np.float32).tobytes(),
                     np.rint(p * 16).astype(np.int16).tobytes(), np.rint(ao * 255).astype(np.uint8).tobytes(),
                     np.rint(n * [1, -1, 1] * 127).astype(np.int8).tobytes(), idx.tobytes()])
    o.out.write_bytes(gzip.compress(data, 9))
    print(f"{len(v)} vertices, {len(f)} faces, AO {ao.min():.2f}..{ao.max():.2f} (median {np.median(ao):.2f}), {o.out.stat().st_size / 1e6:.2f} MB -> {o.out}")
