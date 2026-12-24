export const boothFrames = ["Polo", "Stitch", "VJCBI", "LMS", "New Year", "Sakura", "Replay", "Studio", "Matcha", "Dusk"] as const;
export const frames = [...boothFrames, "Amalfi", "Tennis", "Vinyl", "Flight", "Coast", "Club", "Hạ Long"] as const;
export type Frame = typeof frames[number];
type Ink = string | CanvasGradient;
type Face = { fontFamily: string; fontWeight?: number; fontStyle?: string };

// Use a 1000-unit artboard with a variable photo height. Keep the original aspect ratio.
export function drawFrame(canvas: HTMLCanvasElement, photo: HTMLImageElement, frame: Frame, face: Face, thumbnail = false, art?: HTMLImageElement, mascot?: HTMLImageElement) {
  const scale = Math.min(1, (thumbnail ? 160 : 1200) / photo.naturalWidth, 1800 / photo.naturalHeight);
  const [inset, top, footer] = frame === "New Year" ? [135, 270, 320]
    : frame === "Stitch" ? [78, 214, 285]
    : frame === "Polo" ? [75, 285, 341]
    : frame === "VJCBI" || frame === "LMS" ? [68, 162, 238]
    : frame === "Replay" ? [51, 334, 548]
    : frame === "Hạ Long" ? [65, 224, 555]
    : frame === "Studio" ? [46, 268, 448]
    : frame === "Coast" ? [69, 222, 374]
    : frame === "Matcha" ? [76, 235, 463]
    : frame === "Dusk" ? [68, 245, 386]
    : frame === "Club" ? [86, 408, 338]
    : frame === "Flight" ? [55, 216, 286]
    : frame === "Sakura" ? [78, 221, 469]
    : frame === "Tennis" ? [83, 272, 293]
    : frame === "Vinyl" ? [92, 256, 326]
    : [122, 254, 305];
  const width = 1000 - inset * 2;
  const bottom = top + width * photo.naturalHeight / photo.naturalWidth, height = bottom + footer;
  canvas.width = Math.round(scale * photo.naturalWidth * 1000 / width);
  canvas.height = Math.round(canvas.width * height / 1000);
  const c = canvas.getContext("2d")!;
  c.scale(canvas.width / 1000, canvas.height / height);
  c.lineJoin = "round";
  c.lineCap = "round";
  c.textAlign = "center";
  const vi = document.documentElement.lang === "vi";
  const thanks = vi ? "Cảm ơn bạn" : "Thank you";
  const message = vi ? "đã trải nghiệm booth!" : "for visiting our booth!";
  const sans = document.defaultView?.getComputedStyle(document.documentElement).fontFamily ?? "Arial, sans-serif";
  const white = "#fff";
  const glint = "M0 -50 Q4 -4 43 0 Q4 4 0 50 Q-4 4 -43 0 Q-4 -4 0 -50Z";

  function gradient(y: number, h: number, ...colors: string[]) {
    const g = c.createLinearGradient(0, y, 0, y + h);
    colors.forEach((color, i) => g.addColorStop(i / (colors.length - 1), color));
    return g;
  }
  function paint(fill: Ink | null, stroke?: Ink, width = 1, path?: Path2D) {
    if (fill) { c.fillStyle = fill; if (path) c.fill(path); else c.fill(); }
    if (stroke) {
      c.strokeStyle = stroke;
      c.lineWidth = width;
      if (path) c.stroke(path); else c.stroke();
    }
  }
  function path(d: string, fill: Ink | null, stroke?: Ink, width?: number) {
    paint(fill, stroke, width, new Path2D(d));
  }
  function box(x: number, y: number, w: number, h: number, r: number, fill: Ink | null, stroke?: Ink, width?: number) {
    c.beginPath();
    c.roundRect(x, y, w, h, r);
    paint(fill, stroke, width);
  }
  function oval(x: number, y: number, rx: number, ry: number, fill: Ink | null, stroke?: Ink, width?: number) {
    c.beginPath();
    c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    paint(fill, stroke, width);
  }
  function place(x: number, y: number, size: number, angle: number, draw: () => void) {
    c.save();
    c.translate(x, y);
    c.rotate(angle);
    c.scale(size, size);
    draw();
    c.restore();
  }
  function label(value: string, y: number, size: number, max: number, color: Ink, outline?: Ink, weight = 0, x = 500) {
    const font = (px: number) => weight ? `${weight} ${px}px ${sans}` : `${face.fontStyle ?? "normal"} ${face.fontWeight} ${px}px ${face.fontFamily}, sans-serif`;
    c.font = font(size);
    const width = c.measureText(value).width;
    if (width > max) c.font = font(size * max / width);
    if (outline) {
      c.lineWidth = size * .12;
      c.strokeStyle = outline;
      c.strokeText(value, x, y);
    }
    c.fillStyle = color;
    c.fillText(value, x, y);
  }
  function picture() {
    c.drawImage(photo, inset, top, width, bottom - top);
  }

  // Preserve the illustrated header and footer when the photo aspect ratio changes.
  function backdrop(image: HTMLImageElement, x: number, y: number, w: number, h: number) {
    // Add a strip of plain fabric above the embroidered wordmark.
    const pad = frame === "Club" ? 32 : 0;
    const head = (top - pad) * w / 1000, foot = footer * w / 1000;
    if (pad) c.drawImage(image, x, y + h / 2, w, pad * w / 1000, 0, 0, 1000, pad);
    c.drawImage(image, x, y, w, head, 0, pad, 1000, top - pad);
    c.drawImage(image, x, y + head, w, h - head - foot, 0, top, 1000, bottom - top);
    c.drawImage(image, x, y + h - foot, w, foot, 0, bottom, 1000, footer);
  }

  if (frame === "Stitch") {
    const navy = "#06104a", blue = "#162fc7", thread = "#fff110";
    box(0, 0, 1000, height, 0, gradient(0, height, navy, blue, "#667dff", blue, navy));
    c.save();
    c.shadowColor = "#fff11099";
    c.shadowBlur = canvas.width * .014;
    path(`M-8 44 C191 74 -49 188 44 348 S-21 ${bottom - 45} 89 ${bottom + 125}
      M830 -12 C1125 107 727 223 970 278 S848 ${bottom - 82} 1018 ${bottom + 87}`, null, thread, 8);
    c.restore();
    c.save();
    c.letterSpacing = "-4px";
    label("WeaveLink", 108, 104, 524, gradient(30, 86, white, "#d5e6ff"), undefined, 800);
    c.letterSpacing = "4px";
    label("DONY  •  GROUP B", 164, 34, 410, thread, undefined, 800);
    c.restore();
    place(201, 88, .52, 0, () => path(glint, thread));
    place(796, 63, .52, 0, () => path(glint, thread));
    function shirtButton() {
      oval(0, 5, 46, 46, "#ad6407");
      oval(0, 0, 46, 46, gradient(-46, 92, "#fffbd0", thread, "#ffb216"));
      oval(0, 0, 35, 35, gradient(-35, 70, "#ffb719", "#fff675"), "#e39808", 2);
      for (const x of [-13, 13]) {
        oval(x, -13, 8, 8, navy);
        oval(x, 13, 8, 8, navy);
        path(`M${x} -13v26`, null, blue, 6);
      }
      path("M-32 -24 Q-20 -40 0 -40", null, white, 4);
    }
    c.save();
    c.setLineDash([13, 13]);
    box(inset - 24, top - 24, width + 48, bottom - top + 48, 60, null, "#dae5ff", 3);
    c.restore();
    for (const position of [.2, .5, .8]) {
      const y = top + (bottom - top) * position;
      place(inset / 2, y, .62, -.24, shirtButton);
      place(1000 - inset / 2, y, .62, .24, shirtButton);
    }
    c.save();
    box(inset, top, width, bottom - top, 38, null, white, 16);
    c.clip();
    picture();
    c.restore();

    place(0, bottom, 1, 0, () => {
      path("M0 198 C210 361 378 142 1000 241 V285 H0Z", blue);
      path("M268 307 Q486 188 850 224 Q518 219 368 307Z", thread);
      path("M990 190 C785 267 1044 300 1017 138", null, thread, 8);
      if (art?.naturalWidth) {
        c.drawImage(art, -18, -150, 391, 391 * art.naturalHeight / art.naturalWidth);
      }
      place(340, 71, .46, 0, () => path(glint, thread));
      place(915, 139, .5, 0, () => path(glint, thread));
      label(thanks, 116, 90, 507, white, undefined, 800, 626);
      label(message, 178, 42, 499, "#ecf2ff", undefined, 600, 626);
    });
    return;
  }

  if (frame === "Polo") {
    const cream = "#fff8e6", navy = "#06104a";
    box(0, 0, 1000, height, 0, navy);
    if (art?.naturalWidth) {
      // Mirror the plain left seam to keep the buttons off both sides of the photo.
      const w = art.naturalWidth, h = art.naturalHeight;
      backdrop(art, 0, 0, w, h);
      c.save();
      c.translate(1000, 0);
      c.scale(-1, 1);
      const head = top * w / 1000;
      c.drawImage(art, 0, head, inset * w / 1000, h - head - footer * w / 1000, 0, top, inset, bottom - top);
      c.restore();
    } else {
      label("WeaveLink", 157, 122, 580, cream, undefined, 800);
    }
    c.save();
    c.letterSpacing = "5px";
    label("DONY  •  GROUP B", 238, 36, 459, cream, undefined, 800);
    c.restore();

    c.save();
    c.shadowColor = "#001034aa";
    c.shadowBlur = canvas.width * .014;
    box(inset - 11, top - 11, width + 22, bottom - top + 22, 42, cream);
    c.restore();
    c.save();
    box(inset, top, width, bottom - top, 32, null);
    c.clip();
    picture();
    c.restore();

    if (mascot?.naturalWidth) {
      // Tuck the heart gesture behind the ribbed hem.
      const size = 328, h = size * mascot.naturalHeight / mascot.naturalWidth;
      c.save();
      box(0, 0, 1000, height - 133, 0, null);
      c.clip();
      c.drawImage(mascot, 14, height - 96 - h, size, h);
      c.restore();
    }
    c.save();
    c.shadowColor = navy;
    c.shadowBlur = canvas.width * .006;
    label(thanks, bottom + 105, 85, 528, cream, undefined, 800, 631);
    label(message, bottom + 164, 41, 500, cream, undefined, 600, 631);
    c.restore();
    return;
  }

  if (frame === "New Year") {
    const red = "#800606", cream = "#fff3cc";
    const gold = (y: number, h: number) => gradient(y, h, "#ffe38d", "#fff6ce", "#e6a03c", "#ffec9c");
    box(0, 0, 1000, height, 0, red);
    if (art?.naturalWidth) {
      // Keep the crane and wave at the edges, expanding only the red space between them.
      const w = art.naturalWidth, h = art.naturalHeight, head = top * w / 1000;
      const foot = h * .35, side = footer * w * .45 / foot;
      c.drawImage(art, 0, 0, w, head, 0, 0, 1000, top);
      c.drawImage(art, 0, head, w, h - head - foot, 0, top, 1000, bottom - top);
      c.drawImage(art, 0, h - foot, w * .45, foot, 0, bottom, side, footer);
      c.drawImage(art, w * .45, h - foot, w * .1, foot, side - 1, bottom, 1002 - 2 * side, footer);
      c.drawImage(art, w * .55, h - foot, w * .45, foot, 1000 - side, bottom, side, footer);
    }
    c.save();
    c.shadowColor = "#440000";
    c.shadowOffsetY = canvas.width * .004;
    label("2027", 158, 162, 455, gold(44, 116));
    c.restore();
    c.letterSpacing = "4px";
    label(vi ? "CHÚC MỪNG NĂM MỚI" : "HAPPY NEW YEAR", 213, 36, 550, cream, undefined, 800);
    c.letterSpacing = "0px";
    const rim = gold(top, bottom - top);
    box(inset - 12, top - 12, width + 24, bottom - top + 24, 5, red, rim, 3);
    box(inset - 3, top - 3, width + 6, bottom - top + 6, 2, rim);
    picture();
    label(thanks, bottom + 120, 84, 560, gold(bottom + 50, 78));
    label(message, bottom + 179, 40, 498, cream, undefined, 600);
    c.letterSpacing = "4px";
    label("WEAVELINK  ✦  GROUP B", bottom + 254, 30, 510, "#ffe599", undefined, 800);
    return;
  }

  if (frame === "VJCBI") {
    const navy = "#102d75", blue = "#2052b6", red = "#cc1327", ice = "#dbe9ff";
    box(0, 0, 1000, height, 0, gradient(0, height, navy, blue, "#7599ea", blue, navy));
    // The two white sweeps follow the circular border of the college artwork.
    path("M439 0 Q949 22 968 235 L1000 485 V0Z", white);
    path("M650 0 Q1000 39 1000 285 V0Z", red);
    path("M0 310 Q32 122 237 89 Q66 136 0 462Z", "#7295e8");
    box(325, 22, 350, 111, 56, white);
    if (art?.naturalWidth) {
      // Only the wordmark on the left of the supplied bilingual banner.
      c.drawImage(art, 19, 26, 174, 52, 369.5, 38.5, 261, 78);
    } else {
      label("VJCBI", 103, 70, 260, navy, undefined, 800);
    }
    box(55, top - 13, 890, bottom - top + 26, 9, white, "#99b9ff", 4);
    picture();
    function star() {
      path("M-72 -52 L71 52 M-80 -31 L68 39 M-44 67 L45 -66 M-60 56 L65 -51", null, ice, 2);
      path("M0 -77 L23 -24 L79 -18 L37 20 L51 76 L0 46 L-51 76 L-37 20 L-79 -18 L-23 -24Z",
        gradient(-72, 146, white, "#98baff", blue), white, 7);
    }
    place(900, 202, .87, .32, star);
    place(62, 204, .45, -.42, star);
    for (const x of [27, 973]) {
      for (let y = top + 175; y < bottom - 80; y += 223) {
        place(x, y, .45, 0, () => path(glint, white));
        for (let i = 1; i <= 4; i++) oval(x, y + i * 43, 3, 3, ice);
      }
    }
    place(0, bottom, 1, 0, () => {
      path("M0 -125 Q74 181 526 238 H0Z", "#9fbeff");
      path("M0 -96 Q59 162 429 238 H0Z", white);
      path("M0 -42 Q71 163 285 238 H0Z", red);
      path("M1000 -133 Q888 43 834 135 T653 238 H1000Z", "#92b4f6");
      path("M1000 -73 Q904 52 848 142 T680 238 H1000Z", white);
      path("M1000 -12 Q914 67 862 151 T704 238 H1000Z", red);
      path("M0 23 H109 L155 97 L109 171 H0Z", red, white, 7);
      path("M138 -15 L277 94 L138 207 L3 94Z", gradient(-15, 213, "#f34e51", red, "#a60828"), white, 8);
      path("M138 4 L255 94 L138 188 L25 94Z", null, "#ff9d9e", 2);
      place(-362, 0, 1, 0, () => {
        label("WeaveLink", 99, 40, 184, white);
        label("GROUP B", 131, 21, 112, white, undefined, 800);
      });
      place(825, 46, .44, -.21, star);
      place(788, 88, .22, 0, () => path(glint, white));
    });
    place(27, 0, 1, 0, () => {
      label(thanks, bottom + 112, 97, 454, white);
      label(message, bottom + 177, 41, 466, ice, undefined, 700);
    });
    return;
  }

  if (frame === "LMS") {
    const plum = "#481783", violet = "#7731b2", lilac = "#b480ea", gold = "#ffb72d";
    const silk = gradient(0, height, "#d8c5ff", "#f3eaff", "#c4b5ff", "#f7eeff", "#ceb3ff");
    box(0, 0, 1000, height, 0, silk);
    box(13, 13, 974, height - 26, 68, gradient(0, height, white, "#e5d4ff", white), lilac, 4);
    box(50, top - 18, 900, bottom - top + 36, 22, white, "#bb99ef", 3);
    box(61, top - 7, 878, bottom - top + 14, 9, gradient(top, bottom - top, violet, lilac, plum));
    picture();

    function sparkle(x: number, y: number, size: number, color: string) {
      place(x, y, size, 0, () => path(glint, color));
    }
    for (const edge of [0, 1000]) {
      place(edge, 0, 1, 0, () => {
        if (edge) c.scale(-1, 1);
        path("M32 227 Q-5 9 273 40 M33 179 L65 81 L191 27 L245 90", null, lilac, 3);
        for (const [x, y, r] of [[33, 179, 7], [65, 81, 12], [191, 27, 7]]) oval(x, y, r, r, lilac);
        for (let y = top + 169; y < bottom - 130; y += 208) {
          sparkle(32, y, .38, violet);
          oval(32, y + 67, 5, 5, lilac);
          oval(32, y + 134, 5, 5, gold);
        }
        sparkle(260, 64, .61, violet);
        sparkle(219, 42, .32, gold);
        sparkle(226, 109, .37, lilac);
        place(0, bottom, 1, 0, () => {
          path("M0 -140 Q23 173 389 238 H0Z", gradient(-70, 220, lilac, violet, plum));
          path("M0 -14 Q73 175 287 238 H143 Q28 157 0 67Z", "#b783f3");
          path("M0 94 Q60 202 181 238 H122 Q32 183 0 122Z", white);
          path("M0 -109 Q52 98 218 136 M25 -9 L77 79 L165 121 L193 190 L284 216", null, "#ebd8ff", 3);
          for (const [x, y] of [[77, 79], [165, 121], [193, 190], [284, 216]]) oval(x, y, 7, 7, white);
          sparkle(102, 151, .69, white);
          sparkle(55, 99, .39, gold);
          sparkle(178, 49, .72, violet);
          sparkle(222, 81, .43, gold);
          sparkle(142, 92, .37, lilac);
        });
      });
    }
    // The badge already includes the mortarboard. Keep the drawing as a fallback.
    if (art?.naturalWidth) {
      oval(118, 118, 96, 96, white);
      c.drawImage(art, 28, 28, 180, 180);
    } else place(139, 142, .91, -.2, () => {
      path("M-82 -39 Q-10 -133 97 -88 Q-4 -104 -82 -39", lilac);
      path("M-119 -17 L0 -68 L119 -17 L0 32Z", gradient(-68, 100, "#9f58dc", plum), white, 6);
      path("M-64 -6 Q0 -33 64 -6 L64 52 Q0 21 -64 52Z", gradient(-19, 72, "#b970e8", violet, plum));
      path("M-61 -4 Q0 -30 61 -4", null, "#ca96fb", 5);
      path("M0 -20 L86 -13 V38", null, gold, 6);
      oval(0, -20, 10, 6, gold);
      oval(86, 38, 9, 9, gold);
      path("M86 41 L73 77 Q86 83 99 77Z", gold);
    });
    place(872, 145, 1, -.49, () => {
      path("M-13 13 L-43 94 L-17 80 L-3 102 L10 17 L40 87 L53 63 L78 73 L21 8Z", violet, white, 4);
      box(-94, -36, 186, 70, 14, gradient(-36, 70, "#e9d6ff", white, "#fdf4db", "#d3aeff"), violet, 4);
      oval(88, -1, 13, 34, "#ffe4ae", violet, 4);
      oval(89, 0, 6, 20, "#ba7928");
      box(-18, -36, 38, 70, 5, gradient(-36, 70, violet, lilac, plum));
      oval(1, 11, 25, 25, gold, "#fff2c5", 5);
      sparkle(1, 11, .35, white);
    });
    label("WeaveLink", 85, 88, 388, gradient(15, 82, "#9348ce", plum), white);
    box(396, 105, 208, 49, 25, plum, white, 4);
    label("GROUP B", 140, 29, 168, white, undefined, 800);
    label(thanks, bottom + 110, 98, 484, gradient(bottom + 20, 104, violet, plum), white);
    label(message, bottom + 177, 41, 485, plum, undefined, 700);
    sparkle(500, bottom + 210, .32, gold);
    path(`M368 ${bottom + 210}h106m52 0h106`, null, lilac, 3);
    return;
  }

  if (frame === "Studio") {
    const cream = "#fff4dd", orange = "#ff893a";
    if (art?.naturalWidth) backdrop(art, 0, 0, art.naturalWidth, art.naturalHeight);
    else box(0, 0, 1000, height, 0, "#161211");

    c.save();
    if (art?.naturalWidth) {
      // Leave the tip of the die-cut ear above the film edge.
      const ear = (bottom - top) * .009;
      c.clip(new Path2D(`M0 0H1000V${bottom}H97 Q70 ${bottom - 2 * ear} 55 ${bottom}H0Z`));
    }
    picture();
    c.restore();

    label("WeaveLink", 149, 133, 498, cream, undefined, 0, 480);
    c.letterSpacing = "6px";
    label("GROUP B", 211, 35, 243, orange, undefined, 800, 480);
    c.letterSpacing = "0px";
    label(thanks, bottom + 170, 107, 509, cream, undefined, 0, 690);
    label(message, bottom + 242, 46, 499, cream, undefined, 650, 690);
    label("35 MM", bottom + 319, 31, 136, orange, undefined, 800, 690);
    path(`M529 ${bottom + 307}h85m152 0h85`, null, orange, 3);
    return;
  }

  if (frame === "Replay") {
    c.save();
    c.beginPath();
    c.roundRect(0, 0, 1000, height, [80, 80, 94, 94]);
    c.clip();
    if (art?.naturalWidth) backdrop(art, 0, 0, art.naturalWidth, art.naturalHeight);
    else box(0, 0, 1000, height, 0, gradient(0, height, "#28105e", "#160544", "#402584"));
    c.restore();

    c.save();
    box(inset, top, width, bottom - top, 45, null);
    c.clip();
    picture();
    c.restore();

    const lilac = "#f2d8ff";
    label("WeaveLink", 182, 100, 351, gradient(112, 76, white, lilac), undefined, 0, 435);
    c.letterSpacing = "5px";
    label("GROUP B", 240, 33, 211, lilac, undefined, 800, 435);
    c.letterSpacing = "0px";
    c.textAlign = "left";
    label(thanks, bottom + 123, 102, 711, white, undefined, 800, 72);
    label(message, bottom + 191, 54, 711, lilac, undefined, 600, 75);
    return;
  }

  if (frame === "Flight") {
    const paper = "#fff7e6", blue = "#113c73", red = "#df402b";
    box(0, 0, 1000, height, 0, paper);
    for (let y = -100; y < height; y += 96) {
      for (const x of [0, 976]) {
        path(`M${x} ${y}l24 -24v38l-24 24Z`, blue);
        path(`M${x} ${y + 48}l24 -24v38l-24 24Z`, red);
      }
    }
    label("WeaveLink", 119, 112, 600, blue, undefined, 0, 345);
    c.letterSpacing = "5px";
    label("GROUP B   /   BOARDING PASS", 176, 30, 580, red, undefined, 800, 339);
    c.letterSpacing = "0px";
    c.save();
    c.setLineDash([9, 14]);
    path("M641 155 Q721 180 798 124", null, blue, 4);
    path(`M37 ${bottom + 42}H963`, null, blue, 3);
    c.restore();
    place(846, 102, 1, -.55, () => {
      path("M-97 -46L-79 -46L-46 -11H-13L-54 -95H-32L29 -11H75Q121 0 75 11H29L-32 95H-54L-13 11H-46L-79 46H-97L-83 0Z", red);
    });
    box(inset - 4, top - 4, width + 8, bottom - top + 8, 3, blue);
    picture();
    for (const x of [20, 980]) oval(x, bottom + 42, 20, 20, blue);
    label(thanks, bottom + 151, 95, 567, blue, undefined, 0, 342);
    label(message, bottom + 218, 44, 560, blue, undefined, 600, 345);
    const bars = "2113121141212112331112112114111231212113";
    let x = 687;
    for (const bar of bars) {
      box(x, bottom + 92, Number(bar) * 2.25, 80, 0, blue);
      x += Number(bar) * 2.25 + 2.4;
    }
    label("SGN  →  HND", bottom + 224, 35, 251, red, undefined, 800, 811);
    return;
  }

  const { tile, paper, ink, trim, corners } = {
    "Hạ Long": { tile: 0, paper: "#e6efd7", ink: "#104b4a", trim: "#fffdf0", corners: [145, 145, 10, 10] },
    Coast: { tile: 0, paper: "#cfeafa", ink: "#134671", trim: "#fffdf7", corners: [6] },
    Matcha: { tile: 1, paper: "#fcf1dc", ink: "#513222", trim: "#698454", corners: [69] },
    Dusk: { tile: 2, paper: "#303b79", ink: "#fff4db", trim: "#fff3dc", corners: [214, 214, 14, 14] },
    Club: { tile: 3, paper: "#073822", ink: "#fff6db", trim: "#fff6db", corners: [33] },
    Amalfi: { tile: 0, paper: white, ink: "#09398d", trim: "#194cb3", corners: [140, 10, 140, 10] },
    Tennis: { tile: 1, paper: "#123c13", ink: "#fffbdc", trim: "#fffbdc", corners: [16, 158, 16, 156] },
    Vinyl: { tile: 2, paper: "#f24513", ink: "#141313", trim: "#161311", corners: [240, 0, 154, 0] },
    Sakura: { tile: 3, paper: "#ffded5", ink: "#172f52", trim: "#fff7ee", corners: [18, 216, 97, 18] },
  }[frame];
  box(0, 0, 1000, height, 0, paper);
  if (art?.naturalWidth) {
    // Stay inside each printed tile to avoid sampling the neighboring artwork.
    const rows = frame === "Hạ Long" ? 1 : 2;
    const w = art.naturalWidth / 2, h = art.naturalHeight / rows;
    backdrop(art, (tile % 2) * w + 4, Math.floor(tile / 2) * h + 4, w - 8, h - 8);
  }
  c.save();
  c.beginPath();
  c.roundRect(inset, top, width, bottom - top, corners);
  paint(null, trim, frame === "Vinyl" ? 20 : 12);
  c.clip();
  picture();
  c.restore();

  if (frame === "Hạ Long") {
    label("WeaveLink", 128, 118, 510, ink);
    c.letterSpacing = "6px";
    label("GROUP B", 189, 32, 238, "#a73922", undefined, 800);
    c.letterSpacing = "0px";
    label(thanks, bottom + 111, 98, 527, ink);
    label(message, bottom + 172, 44, 496, ink, undefined, 600);
    return;
  }

  if (frame === "Coast" || frame === "Matcha" || frame === "Dusk" || frame === "Club") {
    const coast = frame === "Coast", matcha = frame === "Matcha";
    const dusk = frame === "Dusk", club = frame === "Club";
    // The Club patch already includes the embroidered wordmark.
    if (!club || !art?.naturalWidth) {
      label("WeaveLink", club ? 219 : 127, 123, dusk ? 558 : 528, matcha ? "#395f3a" : ink);
    }
    c.letterSpacing = "6px";
    label("GROUP B", club ? 361 : 189, 33, 240, ink, undefined, 800);
    c.letterSpacing = "0px";
    if (club) {
      c.save();
      c.setLineDash([10, 10]);
      box(inset - 19, top - 19, width + 38, bottom - top + 38, 49, null, "#f6ca75", 3);
      c.restore();
    }

    const x = matcha ? 686 : coast ? 455 : dusk ? 544 : 500;
    const y = bottom + (matcha ? 189 : club ? 125 : 113);
    const color = dusk ? "#27275b" : ink;
    label(thanks, y, 96, matcha ? 470 : 562, color, undefined, club ? 800 : 0, x);
    label(message, y + 63, 44, matcha ? 450 : 500, color, undefined, 650, x);
    return;
  }

  if (frame === "Vinyl") {
    const cream = "#fff5d7";
    // Carry the printed star over the edge of the photo like a die-cut sticker.
    place(913, bottom - (bottom - top) * .162, 1, -.16, () => {
      path("M0 -71L17 -21L68 -21L27 10L43 61L0 30L-43 61L-27 10L-68 -21L-17 -21Z", ink, cream, 8);
    });
    c.letterSpacing = "-4px";
    label("WeaveLink", 135, 100, 417, ink, undefined, 900, 651);
    box(524, 159, 254, 52, 26, ink);
    c.letterSpacing = "5px";
    label("GROUP B", 196, 31, 220, cream, undefined, 800, 652);
    c.letterSpacing = "-3px";
    label(thanks, bottom + 112, 99, 582, ink, undefined, 900, 348);
    c.letterSpacing = "0px";
    label(message, bottom + 173, 46, 490, ink, undefined, 700, 307);
    return;
  }

  if (frame === "Sakura") {
    label("WeaveLink", 107, 101, 421, ink, undefined, 0, 258);
    box(49, 132, 181, 52, 4, "#ad2f38");
    c.letterSpacing = "4px";
    label("GROUP B", 168, 30, 161, white, undefined, 800, 140);
    c.letterSpacing = "0px";
    label(thanks, bottom + 114, 96, 491, ink, undefined, 0, 360);
    label(message, bottom + 176, 44, 472, ink, undefined, 650, 360);
    return;
  }

  const tennis = frame === "Tennis";
  const titleX = tennis ? 350 : 598;
  const captionX = tennis ? 614 : 350;
  const accent = tennis ? "#e4ff62" : ink;
  label("WeaveLink", tennis ? 169 : 159, 110, tennis ? 488 : 449, ink, undefined, 0, titleX);
  c.letterSpacing = "6px";
  label("GROUP B", tennis ? 226 : 217, 34, 255, accent, undefined, 800, titleX);
  c.letterSpacing = "0px";
  label(thanks, bottom + 110, 92, tennis ? 551 : 420, ink, undefined, 0, captionX);
  label(message, bottom + 168, 43, tennis ? 529 : 400, ink, undefined, 650, captionX);
}
