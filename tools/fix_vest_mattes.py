"""Repairs the safety vest's 360° mattes: armholes filled with studio backdrop, and cloth wrongly cut out.

White: keeps each matte's outer outline, makes everything inside it solid, then opens only the areas that really show the
backdrop, which is one even, slightly green shade in every photo (the cloth is not green).
Navy and black: their mattes are good, so this only opens the slits they missed and makes see-through reflective tape solid.
Run from the repo root, then rebuild the cut-outs: python tools/fix_vest_mattes.py && node tools/build_showroom_cutouts.mjs
"""
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ROOT = Path("apps/storefront/public/design-templates/ppe-vest-spin-v1")
TOLERANCE = 7  # how far a pixel may be from the backdrop shade
TAPE_TOP = 290  # rows above this hold no reflective tape, so anything light on a dark vest is backdrop
SOLID = {("navy", 4), ("navy", 6), ("navy", 7), ("navy", 8), ("navy", 9), ("black", 65)}  # no openings here, only see-through tape
SHOULDER = 105  # rows above this hold no opening in any frame
SMALLEST = 40  # pixels; smaller matches are shaded cloth, not openings

# White frames with no opening, where shaded cloth could be mistaken for one.
CLOSED = {*range(0, 11), *range(30, 45), *range(62, 72)}
# White frames where an opening runs into cloth of the same shade, traced by eye on a contrast-boosted photo.
TRACED = {
    12: [[(436, 139), (440, 147), (443.5, 170), (446, 195), (447.5, 222), (449, 250), (450, 267), (446, 272), (440, 272), (435, 262), (428, 245), (420, 226), (412, 208), (410, 200), (411, 190), (415, 175), (421, 160), (429, 147.5)]],
    13: [[(430.5, 131), (432.5, 140), (439, 155), (442.5, 172), (446, 197), (449.5, 222), (452, 247), (453, 265), (448, 270), (442, 267), (436, 252), (429, 235), (420, 217), (411, 200), (402.5, 185), (400.5, 171), (404, 165), (411, 150), (420, 137.5)]],
    14: [[(425, 127), (429, 130), (436, 150), (442.5, 170), (447, 192), (451, 215), (454, 240), (456, 262), (450, 265), (442.5, 250), (434, 232), (425, 212), (416, 195), (407.5, 177), (400, 160), (396, 147.5), (405, 140), (415, 132)]],
    15: [[(418, 124), (424, 127.5), (431, 142), (438, 160), (444, 180), (449, 200), (452.5, 222), (456, 245), (455, 260), (451, 252), (442.5, 237), (432.5, 220), (422.5, 202), (412.5, 185), (404, 167), (395, 147), (392.5, 133), (405, 127.5)]],
    16: [[(397.5, 126), (410, 130), (420, 135), (427.5, 145), (435, 157), (442.5, 175), (449, 195), (454, 215), (457.5, 232), (450, 225), (444, 210), (436, 192), (427.5, 172), (417.5, 152), (407.5, 135)],
         [(356, 152), (361, 165), (366, 182), (370, 205), (373, 230), (373.5, 250), (371, 268), (368, 281), (352, 290), (345, 270), (341, 250), (338.5, 220), (339, 195), (342, 178), (348, 163)]],
    22: [[(395, 110), (412.5, 117.5), (422.5, 132.5), (435, 155), (445, 175), (454, 195), (460, 215), (461, 245), (452.5, 230), (440, 202), (426, 175), (412.5, 147), (400, 130), (386, 115)],
         [(346, 140), (356, 144), (366, 157), (376, 177), (383, 202), (387, 235), (386, 262), (380, 285), (370, 302), (359, 311), (348, 302), (338, 283), (332, 260), (328, 230), (327, 200), (329, 172), (336, 152)]],
    54: [[(362.5, 126), (380, 131), (400, 141), (415, 152.5), (424, 162), (427.5, 190), (429.5, 215), (428, 240), (425, 260), (420, 280), (412.5, 295), (400, 310), (382.5, 319), (365, 321), (350, 318), (332.5, 310), (320, 300), (311, 287.5), (305, 270), (301, 250), (300, 230), (300.5, 202), (303, 182.5), (309, 165), (320, 147.5), (337.5, 135), (355, 127.5)]],
    55: [[(345, 126), (357.5, 129), (372.5, 136), (385, 146), (392.5, 152.5), (401, 156), (406, 170), (407, 220), (404, 250), (402.5, 275), (399, 295), (387.5, 306), (372.5, 316), (357.5, 320), (345, 310), (332.5, 297), (324, 280), (316, 255), (313, 225), (315, 195), (320, 170), (327.5, 150), (337.5, 134)]],
    56: [[(355, 146), (365, 152.5), (372.5, 162.5), (379, 177.5), (382.5, 192.5), (384, 207.5), (381, 222.5), (381, 250), (380, 277.5), (374, 290), (362.5, 301), (352.5, 287.5), (345, 267.5), (340, 240), (339, 215), (341, 190), (345, 170), (350, 157.5)],
         [(312.5, 131), (305, 147.5), (292.5, 170), (280, 195), (270, 220), (262.5, 237.5), (259, 225), (264, 202.5), (274, 177.5), (284, 157.5), (292.5, 140), (302.5, 132.5)]],
}


def traced(shapes, size):
    image = Image.new("L", (size * 4, size * 4))
    for shape in shapes:
        ImageDraw.Draw(image).polygon([(x * 4, y * 4) for x, y in shape], fill=255)
    return image.resize((size, size), Image.Resampling.BOX)


def mask(array):
    # A copy, as floodfill cannot write to an array.
    return Image.fromarray(np.where(array, 255, 0).astype(np.uint8)).copy()


def openings(near, sure):
    """The joined areas of `near` that are large enough to be an opening and contain enough `sure` pixels."""
    found = np.zeros(near.shape, bool)
    image = mask(near)
    while True:
        rows, cols = np.nonzero(np.array(image) == 255)
        if not len(rows):
            return found
        ImageDraw.floodfill(image, (int(cols[0]), int(rows[0])), 128)
        area = np.array(image) == 128
        if area.sum() >= SMALLEST and (area & sure).sum() >= SMALLEST / 4:
            found |= area
        image = mask((np.array(image) == 255))


for colour in ("white", "navy", "black"):
    for frame in range(72):
        path = ROOT / colour / f"m{frame:02d}.png"
        matte = np.array(Image.open(path).convert("L")).astype(float)
        photo = np.array(Image.open(ROOT / colour / f"{frame:02d}.webp").convert("RGB").filter(ImageFilter.MedianFilter(3))).astype(float)

        outside = mask(matte <= 128)
        ImageDraw.floodfill(outside, (0, 0), 128)
        outside = np.array(outside) == 128
        rim = np.array(mask(outside).filter(ImageFilter.MaxFilter(7))) > 0
        solid = np.where(rim, matte, 255)

        backdrop = np.median(photo[40:400, 20:100], axis=(0, 1))
        if colour == "white":
            # Shaded cloth can be as bright as the backdrop, but only the backdrop is green.
            near = (np.abs(photo - backdrop).max(axis=2) <= TOLERANCE) & ~rim
            soft = np.array(Image.fromarray(photo.astype(np.uint8)).filter(ImageFilter.GaussianBlur(1.5))).astype(float)
            sure = near & ((soft[..., 1] - soft[..., 0]) > (backdrop[1] - backdrop[0]) * 0.6)
            near = np.array(mask(near).filter(ImageFilter.MedianFilter(5))) > 0
            near[:SHOULDER + (20 if frame == 17 else 0)] = False  # frame 17 has a light fold just below it
        else:
            near = (photo.min(axis=2) > 110) & ~rim
            near[TAPE_TOP:] = False
            if colour == "navy" and 50 <= frame <= 56:
                near[:150, :360] = False  # a shiny spot on the near shoulder
            sure = near
        # Blur and cut again to even out a ragged edge, then soften it slightly.
        hole = mask(openings(near, sure)).filter(ImageFilter.MaxFilter(3)).filter(ImageFilter.GaussianBlur(2))
        hole = mask(np.array(hole) > 115).filter(ImageFilter.GaussianBlur(0.8))
        if colour == "white" and frame in CLOSED:
            fixed = solid
        elif colour == "white":
            if frame in TRACED:
                hole = traced(TRACED[frame], len(matte)).filter(ImageFilter.GaussianBlur(0.8))
            fixed = np.minimum(solid, 255 - np.array(hole).astype(float))
        elif (colour, frame) in SOLID:
            fixed = solid
        else:
            fixed = np.minimum(matte, 255 - np.array(hole).astype(float))
        Image.fromarray(fixed.round().astype(np.uint8)).save(path, optimize=True)
