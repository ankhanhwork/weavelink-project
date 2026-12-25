export const boothFrames = ["Polo", "Stitch", "VJCBI", "LMS", "New Year", "Hanami", "Black", "Dots", "White", "Bow", "Meow"] as const;
export const frames = [...boothFrames, "Sakura", "Replay", "Studio", "Matcha", "Dusk", "Amalfi", "Tennis", "Vinyl", "Flight", "Coast", "Club", "Hạ Long"] as const;
export type Frame = typeof frames[number];
// Classic photobooth colours: [paper, ink, accent].
const basics = {
  White: ["#fff", "#161616", "#161616"], Black: ["#121212", "#fff", "#fff"],
} as const;
const isBasic = (frame: string): frame is keyof typeof basics => frame in basics;
type Ink = string | CanvasGradient;
type Face = { fontFamily: string; fontWeight?: number; fontStyle?: string };

export type PhotoView = { zoom: number; x: number; y: number };
// Every offered frame shows the photo in this same window, whatever the upload's shape.
export const photoWindow = { x: 125, y: 285, w: 750, h: 16000 / 9 - 655 };
// Fills the window at zoom 1. Zoom can drop until the whole photo shows; panning never drags it away.
export function fitPhoto(naturalWidth: number, naturalHeight: number, view: PhotoView = { zoom: 1, x: 0, y: 0 }) {
  const { w: W, h: H } = photoWindow;
  const cover = Math.max(W / naturalWidth, H / naturalHeight);
  const min = Math.min(W / naturalWidth, H / naturalHeight) / cover;
  const zoom = Math.min(3, Math.max(min, view.zoom));
  const w = naturalWidth * cover * zoom, h = naturalHeight * cover * zoom;
  const clamp = (value: number, room: number) => Math.min(room, Math.max(-room, value));
  return { zoom, min, w, h, x: clamp(view.x, Math.abs(w - W) / 2), y: clamp(view.y, Math.abs(h - H) / 2) };
}

// A 1000-unit artboard at 9:16: every frame exports as a 1080x1920 story. Keep text well above the bottom edge.
export function drawFrame(canvas: HTMLCanvasElement, photo: HTMLImageElement, frame: Frame, face: Face, thumbnail = false, art?: HTMLImageElement, mascot?: HTMLImageElement, cats?: HTMLImageElement[], view?: PhotoView) {
  // Every offered frame keeps the photo in Polo's window, so only the artwork around it changes.
  const booth = (boothFrames as readonly string[]).includes(frame);
  const [side, head, foot] = booth ? [125, 285, 370]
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
  const ratio = photo.naturalHeight / photo.naturalWidth;
  const height = 16000 / 9;
  // Offered frames use the fixed photo window; the others narrow it to fit the uploaded shape.
  const width = booth ? photoWindow.w : Math.min(1000 - side * 2, (height - head - foot) / ratio);
  const inset = (1000 - width) / 2, top = booth ? head : head + (height - head - foot - width * ratio) / 2;
  const bottom = booth ? height - foot : top + width * ratio, footer = height - bottom;
  canvas.width = thumbnail ? 180 : 1080;
  canvas.height = canvas.width * 16 / 9;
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
  function label(value: string, y: number, size: number, max: number, color: Ink, outline?: Ink, weight = 0, x = 500, edge = .12) {
    const font = (px: number) => weight ? `${weight} ${px}px ${sans}` : `${face.fontStyle ?? "normal"} ${face.fontWeight} ${px}px ${face.fontFamily}, sans-serif`;
    c.font = font(size);
    const width = c.measureText(value).width;
    if (width > max) c.font = font(size * max / width);
    if (outline) {
      c.lineWidth = size * edge;
      c.lineJoin = "round";
      c.strokeStyle = outline;
      c.strokeText(value, x, y);
    }
    c.fillStyle = color;
    c.fillText(value, x, y);
  }
  // Chubby cat paw with pink beans.
  function toeBeans(x: number, y: number, size: number, angle: number, fur: string) {
    place(x, y, size, angle, () => {
      const line = "#6b3440", pink = "#ffc4d0";
      path("M0 -62C40 -66 70 -36 70 6C70 50 36 66 0 66C-36 66 -70 50 -70 6C-70 -36 -40 -66 0 -62Z", fur, line, 6);
      for (const [px, py, turn] of [[-45, -12, -.5], [-17, -37, -.15], [17, -37, .15], [45, -12, .5]]) {
        place(px, py, 1, turn, () => oval(0, 0, 11, 15, pink, line, 3));
      }
      path("M-32 38C-48 20 -30 6 -18 12C-14 -8 14 -8 18 12C30 6 48 20 32 38C20 50 8 40 0 42C-8 40 -20 50 -32 38Z", pink, line, 4);
    });
  }
  function picture() {
    if (!booth) return c.drawImage(photo, inset, top, width, bottom - top);
    const fit = fitPhoto(photo.naturalWidth, photo.naturalHeight, view);
    c.save();
    box(inset, top, width, bottom - top, 0, "#fff");
    c.clip();
    c.drawImage(photo, inset + (width - fit.w) / 2 + fit.x, top + (bottom - top - fit.h) / 2 + fit.y, fit.w, fit.h);
    c.restore();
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

  const heart = "M0 30C-52 -4 -34 -48 0 -20C34 -48 52 -4 0 30Z";
  const star = "M0 -36L10 -11L36 -11L15 5L23 31L0 16L-23 31L-15 5L-36 -11L-10 -11Z";
  // Thank-you lines in the frame's own typeface, centred in the space under the photo.
  function thanksBlock(ink: Ink, y = bottom + 180, sub: Ink = ink, x = 500, max = 640, plain = false) {
    // Thin script faces are unreadable small, so their second line stays in the sans face.
    label(thanks, y, plain ? 120 : 104, max, ink, undefined, 0, x);
    label(message, y + 68, plain ? 42 : 48, max + 20, sub, undefined, plain ? 600 : 0, x);
  }
  function titleBlock(ink: Ink, group: Ink = ink, y = 165) {
    label("WeaveLink", y, 116, 500, ink);
    c.letterSpacing = "8px";
    label("GROUP B", y + 62, 30, 300, group, undefined, 800);
    c.letterSpacing = "0px";
  }
  function framed(mat: Ink, pad: number, radius: number, line?: Ink) {
    box(inset - pad, top - pad, width + pad * 2, bottom - top + pad * 2, radius, mat, line, 4);
    c.save();
    box(inset, top, width, bottom - top, Math.max(0, radius - pad), null);
    c.clip();
    picture();
    c.restore();
  }
  if (isBasic(frame)) {
    const [paper, ink, accent] = basics[frame];
    box(0, 0, 1000, height, 0, paper);
    framed(paper, 16, 4, accent);
    if (frame === "White") {
      // Fine double rule with little hearts.
      box(24, 24, 952, height - 48, 0, null, ink, 2);
      for (const x of [450, 500, 550]) place(x, 58, x === 500 ? .5 : .32, 0, () => path(heart, ink));
      for (const x of [120, 880]) place(x, bottom + 190, .8, x < 500 ? -.25 : .25, () => path(heart, null, ink, 5));
    } else {
      // Film-strip sprocket holes.
      for (let y = 26; y < height - 40; y += 62) {
        for (const x of [16, 952]) box(x, y, 32, 36, 7, ink);
      }
      for (const x of [130, 870]) place(x, bottom + 190, .62, 0, () => path(glint, ink));
    }
    titleBlock(ink);
    thanksBlock(ink, bottom + 180, ink, 500, 640, frame === "White");
    return;
  }

  // Soft pink ribbon bow. The variant changes loop height and tail length.
  function ribbonBow(x: number, y: number, size: number, angle: number, variant: 0 | 1 | 2) {
    const [lift, tail] = [[1, 1], [1.25, .82], [.8, 1.22]][variant];
    place(x, y, size, angle, () => {
      const fill = gradient(-70, 200, "#fbc4e6", "#f8a9da", "#fcd6ef"), edge = "#ee8fca";
      for (const side of [-1, 1]) {
        c.save();
        c.scale(side, 1);
        const up = side < 0 ? lift : lift * .86, down = side < 0 ? tail : tail * 1.12;
        path(`M6 6C14 ${50 * down} 52 ${82 * down} 56 ${142 * down}L68 ${124 * down}L86 ${134 * down}C78 ${78 * down} 38 44 18 2Z`, fill, edge, 2.5);
        path(`M14 18C28 ${56 * down} 62 ${80 * down} 70 ${116 * down}`, null, "#ffffffb0", 6);
        path(`M6 -6C38 ${-52 * up} 106 ${-86 * up} 126 ${-48 * up}C146 ${-6 * up} 92 30 10 10L14 -2C70 6 108 ${-14 * up} 98 ${-36 * up}C88 ${-58 * up} 48 ${-34 * up} 12 -1Z`, fill, edge, 2.5);
        path(`M30 ${-30 * up}C64 ${-58 * up} 108 ${-70 * up} 118 ${-40 * up}`, null, "#ffffffb0", 7);
        c.restore();
      }
      box(-17, -14, 34, 30, 12, fill, edge, 2.5);
      path("M-7 -8Q-12 2 -6 10", null, "#ffffffc0", 5);
    });
  }

  if (frame === "Bow") {
    const ink = "#c4448a", pink = "#f08cc8";
    box(0, 0, 1000, height, 0, white);
    const span = bottom - top;
    for (const [x, y, s, a, v] of [[96, 90, .6, -.2, 0], [262, 46, .3, .22, 2], [748, 50, .34, -.1, 1], [902, 96, .62, .24, 0]] as const) {
      ribbonBow(x, y, s, a, v);
    }
    [.14, .39, .63, .85].forEach((at, i) => {
      ribbonBow(58, top + span * at, [.34, .48, .38, .44][i], i % 2 ? .28 : -.22, (i % 3) as 0 | 1 | 2);
      ribbonBow(942, top + span * (at + .09), [.48, .34, .44, .36][i], i % 2 ? -.26 : .2, ((i + 1) % 3) as 0 | 1 | 2);
    });
    framed(white, 8, 14, "#fbcbe8");
    titleBlock(ink);
    ribbonBow(500, bottom + 18, .62, 0, 0);
    ribbonBow(104, bottom + 122, .62, -.3, 1);
    ribbonBow(896, bottom + 112, .68, .3, 2);
    ribbonBow(78, bottom + 290, .36, .2, 2);
    ribbonBow(922, bottom + 292, .34, -.22, 0);
    for (const [x, y, s] of [[178, 170, .3], [345, 42, .22], [660, 36, .3], [830, 215, .2], [265, bottom + 62, .34], [735, bottom + 66, .28], [190, bottom + 330, .26], [815, bottom + 334, .3]]) {
      place(x, y, s, 0, () => path(glint, pink));
    }
    thanksBlock(ink, bottom + 205, ink, 500, 640, true);
    return;
  }

  if (frame === "Dots") {
    const ink = "#141414";
    box(0, 0, 1000, height, 0, ink);
    for (let row = 0, y = 26; y < height; y += 46, row++) {
      for (let x = row % 2 ? 62 : 24; x < 1000; x += 76) oval(x, y, 9, 9, white);
    }
    framed(white, 14, 8);
    const sticker = (value: string, y: number, size: number, max: number, weight = 0) =>
      label(value, y, size, max, ink, white, weight, 500, weight ? .42 : .3);
    sticker("WeaveLink", 160, 120, 500);
    box(402, 190, 196, 46, 23, white);
    c.letterSpacing = "6px";
    label("GROUP B", 223, 28, 170, ink, undefined, 800);
    c.letterSpacing = "0px";
    sticker(thanks, bottom + 165, 112, 640);
    sticker(message, bottom + 248, 44, 620, 700);
    return;
  }

  // Die-cut cat stickers, placed by their centre.
  function catSticker(index: number, x: number, y: number, w: number, angle: number) {
    const image = cats?.[index];
    if (!image?.naturalWidth) return;
    const h = w * image.naturalHeight / image.naturalWidth;
    place(x, y, 1, angle, () => {
      c.shadowColor = "#23487340";
      c.shadowBlur = canvas.width * .012;
      c.drawImage(image, -w / 2, -h / 2, w, h);
    });
  }
  function fish(x: number, y: number, size: number, angle: number, color: string) {
    place(x, y, size, angle, () => {
      path("M-40 0C-14 -34 26 -30 44 0C26 30 -14 34 -40 0L-68 -24V24Z", color);
      oval(24, -6, 5, 5, white);
    });
  }
  if (frame === "Meow") {
    const ink = "#234a73", sky = "#cfeaff", rose = "#ff9db0", blue = "#8cc4ee";
    box(0, 0, 1000, height, 0, sky);
    function yarn(x: number, y: number, size: number, angle: number, color: string) {
      place(x, y, size, angle, () => {
        oval(0, 0, 42, 42, color);
        path("M-34 -18Q0 6 34 -22M-40 4Q0 30 40 0M-20 -36Q14 0 4 41M-28 30C-58 58 -20 64 -44 82", null, white, 5);
      });
    }
    // Big and small doodles, deliberately uneven.
    for (const [x, y, s] of [[318, 48, .5], [668, 262, .32], [46, 330, .34], [958, 420, .5], [62, 540, .6], [934, 700, .3], [40, 880, .28], [966, 1010, .55], [72, 1120, .4], [300, bottom + 60, .3], [930, bottom + 250, .34], [64, bottom + 330, .5]]) {
      place(x, y, s, x % 3 - 1, () => path(heart, rose));
    }
    for (const [x, y, s, a] of [[690, 44, .6, -.3], [64, 700, .75, .5], [940, 840, .55, -.6], [80, bottom + 200, .9, .25], [690, bottom + 58, .5, .3]]) fish(x, y, s, a, blue);
    for (const [x, y, s, a] of [[948, 280, .5, .4], [50, 980, .62, -.3], [920, bottom + 340, .72, .6], [392, bottom + 62, .36, -.2]]) yarn(x, y, s, a, "#f6b561");
    for (const [x, y, s] of [[345, 252, .34], [958, 580, .28], [38, 440, .24], [962, 1190, .3], [230, bottom + 340, .36], [780, bottom + 190, .24]]) {
      place(x, y, s, 0, () => path(glint, white));
    }
    toeBeans(50, top + (bottom - top) * .22, .44, -.5, white);
    toeBeans(958, top + (bottom - top) * .52, .36, .6, "#f6b561");
    toeBeans(56, top + (bottom - top) * .74, .3, .35, "#b9aaa4");
    toeBeans(156, bottom + 300, .5, .4, "#f6b561");
    toeBeans(838, bottom + 300, .4, -.45, white);
    framed(white, 14, 44);
    box(205, 40, 590, 202, 101, white);
    label("WeaveLink", 156, 112, 440, ink);
    c.letterSpacing = "8px";
    label("GROUP B", 214, 32, 300, ink, undefined, 800);
    c.letterSpacing = "0px";
    // Cats peek over the corners of the photo.
    catSticker(1, 110, 186, 200, -.13);
    catSticker(0, 892, 182, 204, .12);
    catSticker(2, 140, bottom + 8, 236, -.09);
    catSticker(3, 862, bottom + 12, 226, .09);
    box(424, bottom + 28, 152, 66, 33, white);
    label("meow~", bottom + 74, 40, 122, ink);
    thanksBlock(ink, bottom + 205, ink, 500, 560);
    return;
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
    function shirtButton(x: number, y: number, size: number, angle: number, light: string, shade: string) {
      place(x, y, size, angle, () => {
        oval(0, 6, 46, 46, "#04093380");
        oval(0, 0, 46, 46, shade);
        oval(0, 0, 36, 36, light);
        for (const px of [-13, 13]) {
          for (const py of [-13, 13]) oval(px, py, 8, 8, navy);
          path(`M${px} -13v26`, null, blue, 6);
        }
        path("M-32 -24 Q-20 -40 0 -40", null, white, 4);
      });
    }
    // Buttons of many sizes, strewn rather than lined up.
    const buttons = [[132, 92, .62, .4], [232, 208, .3, -.2], [868, 70, .42, -.5], [826, 196, .72, .3], [58, 372, .84, -.3], [96, 486, .36, .5], [44, 760, .5, .2], [90, 1040, 1, -.15], [40, 1268, .34, -.5], [936, 350, .4, -.6], [956, 612, .9, .25], [908, 752, .3, .9], [948, 1080, .56, -.3], [902, 1232, .74, .6]];
    buttons.forEach(([x, y, s, a], i) => shirtButton(x, y, s, a, i % 3 === 1 ? "#ffffff" : "#ffe93a", i % 3 === 1 ? "#b9c8ff" : "#e89a0c"));
    label("WeaveLink", 168, 140, 560, white, navy, 0, 500, .14);
    c.letterSpacing = "4px";
    label("DONY  •  GROUP B", 232, 34, 440, thread, undefined, 800);
    c.letterSpacing = "0px";
    place(222, 78, .52, 0, () => path(glint, thread));
    place(778, 62, .4, 0, () => path(glint, thread));
    c.save();
    c.setLineDash([13, 13]);
    box(inset - 24, top - 24, width + 48, bottom - top + 48, 60, null, "#dae5ff", 3);
    c.restore();
    c.save();
    box(inset, top, width, bottom - top, 38, null, white, 16);
    c.clip();
    picture();
    c.restore();
    path(`M0 ${bottom + 198}C210 ${bottom + 361} 378 ${bottom + 142} 1000 ${bottom + 265}V${height}H0Z`, blue);
    path(`M0 ${height}Q400 ${bottom + 270} 1000 ${bottom + 262}Q470 ${bottom + 298} 110 ${height}Z`, thread);
    if (art?.naturalWidth) c.drawImage(art, -30, bottom - 205, 430, 430 * art.naturalHeight / art.naturalWidth);
    place(360, bottom + 60, .46, 0, () => path(glint, thread));
    label(thanks, bottom + 170, 134, 490, thread, undefined, 0, 665);
    label(message, bottom + 245, 58, 540, white, undefined, 0, 665);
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
    // Fine diagonal satin stitches merge into solid thread at picker size.
    function satin(gold: boolean) {
      if (thumbnail) return gold ? "#ffc118" : cream;
      const thread = gold ? c.createLinearGradient(418, 24, 859, -42) : c.createLinearGradient(-95, -190, 95, 150);
      const stitches = gold ? 156 : 138;
      for (let i = 0; i < stitches; i++) {
        thread.addColorStop(i / stitches, gold ? "#e9980a" : "#e2d6c6");
        thread.addColorStop((i + .38) / stitches, gold ? "#ffd759" : "#fffef8");
        thread.addColorStop((i + .8) / stitches, gold ? "#ffc118" : cream);
      }
      return thread;
    }
    const thread = satin(false);
    function embroidered(value: string, y: number, size: number, max: number) {
      c.save();
      c.transform(1.1, -.018, -.19, 1, 625, y);
      c.font = `${face.fontWeight} ${size}px ${face.fontFamily}, sans-serif`;
      const width = c.measureText(value).width;
      if (width > max) c.font = `${face.fontWeight} ${size * max / width}px ${face.fontFamily}, sans-serif`;
      const rise = size * .028;
      c.shadowColor = "#00072c";
      c.shadowBlur = canvas.width * .005;
      c.shadowOffsetY = canvas.width * .003;
      c.lineWidth = rise * .8;
      c.strokeStyle = "#978576";
      c.strokeText(value, 0, rise);
      c.shadowColor = "transparent";
      c.strokeStyle = "#efe2d1";
      c.strokeText(value, 0, 0);
      c.fillStyle = thread;
      c.fillText(value, 0, 0);
      c.lineWidth = rise * 2;
      c.strokeStyle = "#997e602b";
      c.strokeText(value, 0, 0);
      c.restore();
    }
    embroidered(thanks, bottom + 103, 80, 456);
    place(0, bottom + (vi ? 143 : 150), 1, 0, () => {
      c.shadowColor = "#00072c";
      c.shadowOffsetY = canvas.width * .002;
      path("M418 13C470 -13 594 -7 700 -10Q822 -13 859 -47Q839 -2 701 6Q510 6 418 13Z", satin(true));
    });
    embroidered(message, bottom + 205, 42, 472);
    return;
  }

  function blossom(x: number, y: number, size: number, angle: number, petal: string, core: string) {
    place(x, y, size, angle, () => {
      for (let i = 0; i < 5; i++) place(0, 0, 1, i * Math.PI * 2 / 5, () => oval(0, -30, 23, 30, petal));
      oval(0, 0, 15, 15, core);
      for (let i = 0; i < 5; i++) place(0, 0, 1, i * Math.PI * 2 / 5 + .6, () => oval(0, -21, 4, 4, core));
    });
  }

  if (frame === "New Year") {
    const red = "#f0372d", deep = "#b81420", cream = "#fff4dc", sun = "#ffc928", pink = "#ff8fab";
    box(0, 0, 1000, height, 0, cream);
    path("M0 0H1000V232Q950 282 900 232Q850 282 800 232Q750 282 700 232Q650 282 600 232Q550 282 500 232Q450 282 400 232Q350 282 300 232Q250 282 200 232Q150 282 100 232Q50 282 0 232Z", red);
    path(`M0 ${height}V${bottom + 92}C170 ${bottom + 20} 330 ${bottom + 100} 500 ${bottom + 66}S850 ${bottom + 18} 1000 ${bottom + 84}V${height}Z`, red);
    label("2027", 158, 156, 470, cream, deep);
    c.letterSpacing = "4px";
    label(vi ? "CHÚC MỪNG NĂM MỚI" : "HAPPY NEW YEAR", 215, 36, 560, sun, undefined, 800);
    c.letterSpacing = "0px";
    place(178, 104, 1, -.18, () => {
      box(-66, -34, 132, 68, 34, sun);
      label("TẾT", 15, 44, 110, deep, undefined, 800, 0);
    });
    framed(white, 14, 34, sun);
    // Lucky envelopes, apricot and peach blossoms.
    function envelope(x: number, y: number, size: number, angle: number) {
      place(x, y, size, angle, () => {
        box(-42, -60, 84, 120, 10, deep, sun, 5);
        path("M-42 -52Q0 2 42 -52", null, sun, 5);
        oval(0, -14, 18, 18, sun);
        oval(0, -14, 7, 7, deep);
      });
    }
    envelope(866, 116, .9, .24);
    envelope(58, 640, .72, -.3);
    envelope(944, 1000, .8, .28);
    for (const [x, y, s] of [[50, 240, 1.1], [112, 300, .6], [950, 330, .9], [46, 900, .55], [962, 700, .5], [74, 1330, 1.15], [938, 1360, .8], [868, bottom + 6, .5]]) blossom(x, y, s, x % 2, sun, deep);
    for (const [x, y, s] of [[952, 250, .65], [40, 440, .5], [948, 540, .85], [60, 1120, .8], [932, 1230, .55], [160, bottom + 4, .65], [60, 70, .5]]) blossom(x, y, s, y % 2, pink, cream);
    for (const [x, y, s] of [[300, 48, .3], [716, 60, .42], [44, 790, .34], [956, 860, .3], [330, bottom + 40, .36], [690, bottom + 30, .28]]) {
      place(x, y, s, 0, () => path(glint, sun));
    }
    // Two smiling goats for the year of the Goat.
    function goat(x: number, y: number, size: number, angle: number) {
      place(x, y, size, angle, () => {
        const line = "#7a4350", wool = "#fffaf2";
        // Short curly horns and droopy ears.
        path("M-30 -50C-44 -92 -84 -86 -76 -56M30 -50C44 -92 84 -86 76 -56", null, "#e8ad55", 15);
        for (const side of [-1, 1]) {
          place(side * 70, -2, 1, side * .45, () => {
            oval(0, 0, 33, 17, wool, line, 4);
            oval(side * 4, 1, 19, 8, pink);
          });
        }
        oval(0, 6, 66, 62, wool, line, 4);
        // Fluffy wool tuft.
        for (const [wx, wy, r] of [[-28, -46, 20], [28, -46, 20], [0, -58, 27]]) oval(wx, wy, r, r, wool, line, 4);
        oval(0, -44, 34, 18, wool);
        // Big shiny eyes, blush and a tiny mouth.
        for (const side of [-1, 1]) {
          oval(side * 25, 2, 12, 15, "#3a1f28");
          oval(side * 25 - 4, -4, 5, 6, white);
          oval(side * 25 + 4, 8, 2.5, 2.5, white);
          oval(side * 44, 26, 13, 8, "#ff9fb4");
        }
        oval(0, 24, 9, 6, "#ff7f98");
        path("M-15 34Q-7 45 0 33Q7 45 15 34", null, line, 4);
        // Little red bow tie.
        path("M0 70L-30 56V86ZM0 70L30 56V86Z", "#e5262f", sun, 4);
        oval(0, 70, 9, 9, sun);
      });
    }
    goat(98, bottom + 250, .92, -.16);
    goat(902, bottom + 250, .92, .16);
    thanksBlock(cream, bottom + 172, sun, 500, 560);
    c.letterSpacing = "4px";
    label("WEAVELINK  ✦  GROUP B", bottom + 316, 40, 560, cream, undefined, 800);
    c.letterSpacing = "0px";
    return;
  }

  if (frame === "Hanami") {
    const ink = "#b0245f";
    // Illustrated Fuji and pagoda artwork, made in the same 9:16 shape as the export.
    box(0, 0, 1000, height, 0, gradient(0, height, "#4aa3e8", "#bfe4ff", "#f8d8ea"));
    if (art?.naturalWidth) c.drawImage(art, -70, -78, 1070, height * 1.07);
    framed(white, 14, 30);
    const red = "#d32f3f";
    const japanese = (value: string, y: number, size: number, max: number, color: Ink, x = 500) =>
      label(value, y, size, max, color, white, 0, x, .24);
    japanese("ありがとう", bottom + 104, 60, 400, red, 462);
    place(696, bottom + 85, 1, .12, () => {
      box(-30, -30, 60, 60, 9, red);
      label("桜", 14, 40, 46, white, undefined, 0, 0);
    });
    japanese(thanks, bottom + 208, 116, 700, ink);
    japanese(message, bottom + 278, 46, 660, ink);
    japanese("WeaveLink", 138, 96, 620, "#1d4f8f");
    japanese("GROUP B", 210, 54, 420, "#1d4f8f");
    return;
  }

  if (frame === "VJCBI") {
    const navy = "#102d75", blue = "#2052b6", red = "#cc1327", ice = "#dbe9ff";
    box(0, 0, 1000, height, 0, gradient(0, height, navy, blue, "#7599ea", blue, navy));
    // The two white sweeps follow the circular border of the college artwork.
    path("M439 0 Q949 22 968 235 L1000 485 V0Z", white);
    path("M650 0 Q1000 39 1000 285 V0Z", red);
    path("M0 310 Q32 122 237 89 Q66 136 0 462Z", "#7295e8");
    box(315, 36, 370, 118, 59, white);
    if (art?.naturalWidth) {
      // Only the wordmark on the left of the supplied bilingual banner.
      c.drawImage(art, 19, 26, 174, 52, 347.75, 49.5, 304.5, 91);
    } else {
      label("VJCBI", 117, 88, 340, navy, undefined, 800);
    }
    label("WEAVELINK  ✦  GROUP B", 228, 46, 640, white, navy, 800, 500, .12);
    // Frame trim hugging the photo only.
    box(inset - 22, top - 13, width + 44, bottom - top + 35, 18, white);
    box(inset - 12, top - 5, width + 24, bottom - top + 17, 12, null, "#ffd060", 5);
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
    place(0, height - 238, 1, 0, () => {
      path("M0 -125 Q74 181 526 238 H0Z", "#9fbeff");
      path("M0 -96 Q59 162 429 238 H0Z", white);
      path("M0 -42 Q71 163 285 238 H0Z", red);
      path("M1000 -133 Q888 43 834 135 T653 238 H1000Z", "#92b4f6");
      path("M1000 -73 Q904 52 848 142 T680 238 H1000Z", white);
      path("M1000 -12 Q914 67 862 151 T704 238 H1000Z", red);
      place(825, 46, .44, -.21, star);
      place(788, 88, .22, 0, () => path(glint, white));
    });
    label(thanks, bottom + 140, 116, 620, white);
    label(message, bottom + 212, 48, 600, ice, undefined, 700);
    return;
  }

  if (frame === "LMS") {
    const plum = "#481783", violet = "#7731b2", lilac = "#b480ea", gold = "#ffb72d";
    const silk = gradient(0, height, "#d8c5ff", "#f3eaff", "#c4b5ff", "#f7eeff", "#ceb3ff");
    box(0, 0, 1000, height, 0, silk);
    box(13, 13, 974, height - 26, 68, gradient(0, height, white, "#e5d4ff", white), lilac, 4);
    box(inset - 18, top - 18, width + 36, bottom - top + 36, 22, white, "#bb99ef", 3);
    box(inset - 7, top - 7, width + 14, bottom - top + 14, 9, gradient(top, bottom - top, violet, lilac, plum));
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
        place(0, height - 238, 1, 0, () => {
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
      oval(122, 148, 96, 96, white);
      c.drawImage(art, 32, 58, 180, 180);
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
    place(866, 148, .96, -.49, () => {
      path("M-13 13 L-43 94 L-17 80 L-3 102 L10 17 L40 87 L53 63 L78 73 L21 8Z", violet, white, 4);
      box(-94, -36, 186, 70, 14, gradient(-36, 70, "#e9d6ff", white, "#fdf4db", "#d3aeff"), violet, 4);
      oval(88, -1, 13, 34, "#ffe4ae", violet, 4);
      oval(89, 0, 6, 20, "#ba7928");
      box(-18, -36, 38, 70, 5, gradient(-36, 70, violet, lilac, plum));
      oval(1, 11, 25, 25, gold, "#fff2c5", 5);
      sparkle(1, 11, .35, white);
    });
    label("WeaveLink", 150, 116, 480, gradient(60, 100, "#9348ce", plum), white);
    box(396, 182, 208, 49, 25, plum, white, 4);
    label("GROUP B", 217, 29, 168, white, undefined, 800);
    label(thanks, bottom + 138, 122, 640, gradient(bottom + 40, 120, violet, plum), white);
    label(message, bottom + 214, 50, 600, plum, undefined, 700);
    sparkle(500, bottom + 258, .34, gold);
    path(`M360 ${bottom + 258}h114m52 0h114`, null, lilac, 3);
    return;
  }

  if (frame === "Studio") {
    const cream = "#fff4dd", orange = "#ff893a";
    if (art?.naturalWidth) backdrop(art, 0, 0, art.naturalWidth, art.naturalHeight);
    else box(0, 0, 1000, height, 0, "#161211");

    // Black film behind the photo when it is narrower than the printed window.
    box(side, top, 1000 - side * 2, bottom - top, 0, "#161211");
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
    label(thanks, bottom + 112, 104, 491, ink, undefined, 0, 360);
    label(message, bottom + 174, 44, 472, ink, undefined, 650, 360);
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
