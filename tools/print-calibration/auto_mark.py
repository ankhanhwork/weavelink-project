"""First guess of the 4 marks for every photo (the review page corrects them). Needs server.mjs running.
usage: python auto_mark.py <hf_cache_dir>   (torch + transformers; model photos use segformer_b2_clothes)"""
import sys, io, json, os, urllib.request, numpy as np, cv2
from PIL import Image
BASE = os.environ.get("BASE", "http://localhost:4321")
get = lambda p: urllib.request.urlopen(BASE + p).read()
data = json.loads(get("/api/items"))
seg = None
def segment(a, labels):
    global seg
    if seg is None:
        import torch
        from transformers import AutoImageProcessor, SegformerForSemanticSegmentation
        mid = "mattmdjaga/segformer_b2_clothes"
        seg = (torch, AutoImageProcessor.from_pretrained(mid, cache_dir=sys.argv[1], local_files_only=True),
               SegformerForSemanticSegmentation.from_pretrained(mid, cache_dir=sys.argv[1], local_files_only=True).eval())
    torch, proc, net = seg
    with torch.no_grad():
        lg = net(**proc(images=Image.fromarray(a), return_tensors="pt")).logits
    lab = torch.nn.functional.interpolate(lg, size=a.shape[:2], mode="bilinear").argmax(1)[0].numpy()
    return np.isin(lab, labels)
def backdrop(a):  # flat photos: GrabCut from a rectangle just inside the frame (white cloth on the light backdrop too)
    s = cv2.resize(a, (400, 400 * a.shape[0] // a.shape[1]), interpolation=cv2.INTER_AREA)
    m = np.zeros(s.shape[:2], np.uint8); bg = np.zeros((1, 65)); fg = np.zeros((1, 65))
    cv2.grabCut(s, m, (12, 12, s.shape[1] - 24, s.shape[0] - 24), bg, fg, 6, cv2.GC_INIT_WITH_RECT)
    return cv2.resize(np.isin(m, [1, 3]).astype(np.uint8), (a.shape[1], a.shape[0]), interpolation=cv2.INTER_NEAREST) > 0
def biggest(m):
    m = cv2.morphologyEx(m.astype(np.uint8), cv2.MORPH_OPEN, np.ones((5, 5), np.uint8))
    n, l, s, _ = cv2.connectedComponentsWithStats(m)
    return l == 1 + np.argmax(s[1:, 4]) if n > 1 else m.astype(bool)
def run(row, c):  # left/right ends of the mask run through column c
    if not row[c]: return None
    l = c
    while l > 0 and row[l - 1]: l -= 1
    r = c
    while r < len(row) - 1 and row[r + 1]: r += 1
    return l, r
def marks(m, style):
    H, W = m.shape; ys, xs = np.where(m); cx = int(np.median(xs))
    col = lambda h: np.where(m[:, max(0, int(cx - h)):int(cx + h) + 1].any(1))[0]
    top, bot = col(W * .02).min(), col(W * .04).max(); h = bot - top
    if style == "cap_baseball":
        y = int(top + .55 * h); l, r = run(m[y], cx) or (cx - W * .1, cx + W * .1)
        return dict(top=[cx / W, top / H], bottom=[cx / W, (top + .8 * h) / H], left=[l / W, y / H], right=[r / W, y / H])
    if style == "apron":  # bib top: first row wider than 40% of the skirt; width across the body at 45% below it
        w = lambda y: (lambda e: e[1] - e[0] if e else 0)(run(m[y], cx))
        skirt = w(int(top + .7 * h)); bib = next(y for y in range(top, bot) if w(y) > .4 * skirt)
        y = int(bib + .45 * (bot - bib)); l, r = run(m[y], cx)
        return dict(top=[cx / W, bib / H], bottom=[cx / W, bot / H], left=[l / W, y / H], right=[r / W, y / H])
    # chest: narrowest run through the centre between 30% and 55% down the garment (below the sleeves)
    best = None
    for y in range(int(top + .30 * h), int(top + .55 * h), 2):
        e = run(m[y], cx)
        if e and (best is None or e[1] - e[0] < best[2][1] - best[2][0]): best = (y, None, e)
    y, _, (l, r) = best
    # top mark: shoulder line where it meets the collar, sampled a quarter of the chest out from the centre
    tops = lambda f: float(np.mean([np.where(m[:, int(np.clip(x, 0, W - 1))])[0].min() for x in (cx - (r - l) * f, cx + (r - l) * f)]))
    # a hood rises well above the shoulders there: use the shoulder tips instead, lifted by the usual shoulder slope
    sh = tops(.25) if tops(.25) > tops(.42) - .12 * h else tops(.42) - .065 * h
    return dict(top=[cx / W, sh / H], bottom=[cx / W, bot / H], left=[l / W, y / H], right=[r / W, y / H])
def outline(m, mk, st, back):  # printable body: between the chest marks, 15 mm inside the cloth edge, in mm from the print area top centre
    H, W = m.shape; s = (mk["right"][0] - mk["left"][0]) * W / st["C"]; cx = (mk["left"][0] + mk["right"][0]) / 2 * W
    ty, by = mk["top"][1] * H, mk["bottom"][1] * H; o = ty + st["T"] / st["L"] * (by - ty); ins = 15 * s
    lo = o if not back else ty + 25 * s  # the back may be printed up to just under the collar
    top, bot = [], []
    for x in np.linspace(mk["left"][0] * W + ins, mk["right"][0] * W - ins, 17):
        ys = np.where(m[:, int(x)])[0]
        if not len(ys): continue
        top.append([round((x - cx) / s), round((max(ys.min() + ins, lo) - o) / s)]); bot.append([round((x - cx) / s), round((min(ys.max(), by) - ins - o) / s)])
    return top + bot[::-1]
if "--shapes" in sys.argv:  # one white flat photo per style and side -> packages/domain/design/shape-outlines.json (machine proposal for shapes.html and the Staff editor)
    res = {}
    for it in data["items"]:
        k = it["style"] + "/" + it["side"]; mk = data["marks"].get(it["id"]) or data["auto"].get(it["id"])
        if it["kind"] != "flat" or it["color"] != "White" or k in res or not mk: continue
        a = np.array(Image.open(io.BytesIO(get(it["url"]))).convert("RGB"))
        res[k] = {"image": it["id"], "outline": outline(biggest(backdrop(a)), mk, data["styles"][it["style"]], it["side"] == "Back")}; print(k, flush=True)
    json.dump(res, open(os.path.join(os.path.dirname(__file__), "../../packages/domain/design/shape-outlines.json"), "w"), indent=1); sys.exit()
out = {}
for it in data["items"]:
    a = np.array(Image.open(io.BytesIO(get(it["url"]))).convert("RGB"))
    try:
        if it["kind"] == "spin": m = np.array(Image.open(io.BytesIO(get(it["url"].replace("00.webp", "m00.png")))).convert("L")) > 128
        elif it["kind"] == "model": m = segment(a, {"cap_baseball": [1], "apron": [4, 5, 7]}.get(it["style"], [4]))
        else: m = backdrop(a)
        out[it["id"]] = {**{k: [round(float(v[0]), 4), round(float(v[1]), 4)] for k, v in marks(biggest(m), it["style"]).items()}, "aspect": round(a.shape[1] / a.shape[0], 4)}
    except Exception as e:
        print("skip", it["id"], e)
    print(len(out), it["style"], it["kind"], it["color"], flush=True)
json.dump(out, open(os.path.join(os.path.dirname(__file__), "landmarks.auto.json"), "w"), indent=1)
