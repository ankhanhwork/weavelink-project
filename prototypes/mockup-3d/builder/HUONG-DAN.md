# Build a 3D garment viewer from turntable photos

Instructions for a coding agent. The person you work with may not be a developer: run the steps yourself and show them the result. (Người dùng: chỉ cần gửi cả thư mục này cho Claude và nói "làm theo HUONG-DAN.md".)

## What you will produce

One HTML file that opens in Chrome or Edge without a server. The garment can be rotated freely and recoloured. Logos and text can be added, dragged across the cloth, resized, rotated and removed, and the view can be saved as PNG. The 3D shape is computed from photos, so no modelled or purchased asset is needed.

## Files

| File | Purpose |
|---|---|
| `build_shirt.py` | Whole pipeline: photos to 3D shape to HTML |
| `viewer_template.html` | Viewer (Three.js). The script fills in the `@@...@@` markers |
| `measure.py` | Prints silhouette widths, used to write a new params file |
| `params-tee.json`, `params-polo.json` | Working settings for two garments |
| `expected-tee.png`, `expected-polo.png` | What a correct result looks like |

## Requirements

- `uv` (https://docs.astral.sh/uv/). It installs the Python packages listed in the script.
- About 2 GB of free memory. The script downloads Three.js 0.187.0 (MIT) from npm once and checks its hash.
- A photo folder, **not included in this package**: `00.webp`..`71.webp` and `m00.png`..`m71.png`, each 720×720.
  - Frames are 5° apart, and frame 0 is the front. As the number increases, the chest turns toward the right of the image.
  - `mNN.png` is the matching mask: white garment on black.
  - Photograph a **white** garment. Recolouring multiplies the photo shading by the chosen colour.

In the WeaveLink repository the folders are `apps/storefront/public/design-templates/<style>-spin-v1/white`. Twelve styles exist.

## Step 1. Reproduce the T-shirt first

```
uv run build_shirt.py --frames <repo>/apps/storefront/public/design-templates/tee-spin-v1/white --params params-tee.json --out out/tee
```

It took about 80 seconds on the original laptop. Check that:

1. The output reports about 287,682 vertices and a scale near 1.296 mm/px.
2. `out/tee/contact-sheet.png` looks like `expected-tee.png`. The speckles come from the quick preview, not the model.
3. `out/tee/shirt-3d.html` opens with no console errors. Rotate it, look from above and below, change colour, and drag the print.

Do not start another garment until this works. For the polo use `polo-spin-v1/white` with `params-polo.json` (about 428,907 vertices).

## How it works

1. **Visual hull.** Each of 72 masks says where the garment is not. A 2-pixel voxel stays if at least 90% of the views contain it.
2. **Separate the sleeves.** Level photos cannot see the gap above the armpit, so the raw hull looks like a poncho. The script carries the real body cross-section from just below the armpit upward, adds two tapered tubes for sleeves, and intersects the result with the hull.
3. **Hollow it.** A cavity is subtracted to leave cloth about 4.5 px thick, open at the neck and hem. Cuffs stay closed and are painted dark.
4. **Mesh and smooth.** Marching cubes, then Taubin smoothing, which removes voxel steps without shrinking.
5. **Shade from photos.** Each vertex takes its brightness from the photos that face it most directly and are not blocked. Folds, collar and buttons come from here.
6. **Viewer.** A shader multiplies the brightness by the garment colour. Prints are projected onto the surface along the cloth's direction at the point where they are placed.

## Step 2. Add another garment

Run `uv run measure.py <folder>`. It lists, for each image row, the horizontal extents in the front view and the side view, measured from the rotation axis. Copy the params file of the closest garment and change these values. All are photo pixels with y pointing **down**.

| Setting | How to choose it |
|---|---|
| `name` | Title shown on the page |
| `armpit_y` | Row where the sleeves end in the front view, where three runs become one |
| `shoulder_y` | Row where the shoulder slope meets the sleeve |
| `torso_taper` | How much narrower the half-width is at the shoulder than under the arm, about 9 to 11 |
| `sleeve.start` | Centre of the sleeve at the shoulder, right side, `[x from axis, y]` |
| `sleeve.end` | A point on the sleeve centre line slightly above the cuff |
| `sleeve.radius_*` | Half the sleeve width in the front view. Keep it slightly generous: the hull trims it |
| `sleeve.depth_*` | Half the sleeve thickness in the side view |
| `neck` | Ellipsoid removed to open the neck. Put the centre just above the collar |
| `hem_open_y` | About 20 to 35 px above the lowest row |
| `cuff.normal` | Direction the cuff faces, as a unit vector `[outward, down]` |
| `cuff.min_plane` | `normal · (cuff corner)` minus about 40 |
| `cuff.min_x`, `cuff.max_y` | Limit the dark paint to the cuff: just outside the body, just below the lowest cuff point |
| `shoulder_fill_max_y` | Below the shoulder slope and above the armpit |
| `flat_chest_mm` | `chest_mm` in the style's `frames.json` |
| `measure_y` | A plain body row below the armpit |

Set `"sleeve": null` and remove `cuff` for a sleeveless garment. That path has not been tested. Build, read the contact sheet, adjust, and repeat.

| What you see | Fix |
|---|---|
| Sleeves joined to the body like a poncho | `armpit_y` is too high in the image. Increase it |
| Horizontal ledge at the armpit | Move `armpit_y` a few pixels, always below the last sleeve row |
| Holes in a sleeve | Increase the sleeve radius or depth. Do not try to hollow the cuffs: this caused holes |
| Sleeve looks like a thin pipe | Increase the radius and depth |
| Dark patches on the shoulders | Increase `shoulder_fill_max_y` |
| Neck closed, or collar cut away | Move `neck.center_y` or change `neck.radius` |
| Front and back swapped, or shape badly wrong | The photos turn the other way. Reverse frames 1 to 71 |
| Python `MemoryError` | Close other programs. On Windows, Docker can hold several GB |

Expected difficulty: short-sleeved tops work well. Long sleeves that hang against the body and hoods need extra separation work. Vests with open armholes, caps and aprons need a different step 2.

## Known limits

- Tested only on the T-shirt and the polo, in a desktop browser. Not tested on a real phone. The PNG button was not tested.
- Collars and buttons are mostly photo shading, not sharp geometry. On the white polo the chest looks slightly lighter than the body.
- Print size is an estimate. **Do not use it for production or orders.**
- Large prints stretch near the sides, because they are projected flat. The viewer allows six prints.
- Each page is 9 to 12 MB. For a real website, store the mesh as a separate file, load it only when the viewer opens, and install Three.js as a package.

## Website meshes (2026-12-21)

The homepage studio ("Make yours") shows these garments in 3D with live lights and a floor shadow. The owner asked for it on 2026-12-21; orders still use the 2D design and the 360° photos.

- Build one with `--web`, for example `uv run build_shirt.py --frames <repo>/apps/storefront/public/design-templates/polo-spin-v1/white --params params-polo.json --out <scratch>/polo --web <repo>/apps/storefront/public/garments-3d/polo.bin`. Caps and aprons add `--solid`.
- `--web` writes a gzipped file of about 0.9 MB: 110,000 triangles, fold shading from the photos (the studio's broad light is mostly removed, because live lights do that now), and normals from a smoother copy of the mesh so voxel steps do not show under light. The format is described in `write_web`.
- Reversed sets (`frames.json` `"direction": -1`) are read backwards automatically.
- Unevenly spaced photos: `frames.json` `"turn_deg"` gives the real turn angle of each photo file (same convention as `frames[].angle`). The builder carves with those angles, and the website shows each photo at its angle. Set it for the navy tee and black vest, whose videos start while the table is still speeding up (2026-12-21).
- New parameters:
  - `torso_smooth`: smooths the body's depth above the armpit and the join at the armpit. Without it, live light shows ridges and a box on the chest.
  - `body_half`: for long sleeves that hang against the body. It keeps the body at this half-width below the armpit, so the sleeve tubes stay apart.
  - `sleeve: null`: for garments without sleeves (vest, apron, cap).
- Built so far: polo, sport-top, shirt-office, ppe-top, jacket-single, jacket-windbreaker, ppe-vest, apron, cap-baseball. Their parameter files are in this folder.
- Limits:
  - The vest's armholes stay closed.
  - The apron's neck strap is a solid band.
  - The inside of long sleeves, which the photos never see, is plain grey shading.

## Website mesh from a real 3D model (2026-12-21)

- `model_to_web.py` turns a one-mesh `.glb` (such as `tee-spin-v1/model.glb`) into the same `.bin` format. The shade byte then holds soft shadow (ambient occlusion). The command is at the top of the script.
- The homepage hero draws it with `setModel` in `photo-garment.ts`: studio lights and a cloth colour, no photos. To use it for another garment, add `model` to that garment in `outfit-display.tsx`, with a poster of the front view.

## If you work in the WeaveLink repository

- Read `AGENTS.md` first. `spec-MFG-05.md` puts 3D preview **outside the approved scope**. Keep this as a local prototype until the team agrees to change that.
- Do not edit `docs/spec/` or `data/`. Keep generated output out of Git.
- Keep the current 2D design and 360° photos as the source for orders. A 3D view should be optional.
- Previewing with a local server: serve a folder that contains only the HTML file, bound to `127.0.0.1`. Never serve the repository root or `.local`, which can contain secrets.

## Two references for every garment (owner rule, 2026-12-17)

- **Flat design image** (for example `design-templates/polo-cotton-v2/white-front.webp` and `-back.webp`): the source for every detail: collar shape and size, placket length, button count and positions, seams, hems, cuffs and pockets.
- **3D / turntable photos** (`<style>-spin-v1/white/NN.webp`): only for how the garment sits in 3D (volume, drape, sleeve angle).
- When they disagree on a detail, follow the flat image. If a style has no flat image, stop and ask.
