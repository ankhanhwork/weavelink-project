// Curved project carousel in raw WebGL2 (no library). The camera stands at the centre of a cylinder; the cards line
// its inner wall and turn around the viewer above a perspective floor grid. The card surface bends with the turning
// speed, the card under the pointer swells towards the viewer, and the cards fly in from far away on first view.
// Loaded on demand by work-carousel.tsx; nothing here runs before the section is close to the screen.

export type Card = { title: string; line: string; badge: string; pending: boolean; img: string };
export type Engine = { setProgress(p: number): void; shift(d: number): void; destroy(): void; onCentre?: (i: number) => void; onOpen?: (i: number) => void };

const CARD_VS = `#version 300 es
in vec2 aPos;
uniform mat4 uProj;
uniform float uAngle, uR, uW, uH, uBend, uHover, uIntro, uY;
out vec2 vUv; out float vLight;
void main() {
  float x = aPos.x * uW, y = aPos.y * uH;
  float th = uAngle + x / uR;
  float u = aPos.x * 2.0, v = aPos.y * 2.0;
  // Speed bends the whole card (pinch or bulge); the hovered card swells like a cushion.
  float bulge = uBend * (1.0 - u * u) + uHover * 0.42 * (1.0 - u * u) * (1.0 - 0.55 * v * v);
  float r = uR - bulge;
  vec3 p = vec3(sin(th) * r, y + uY, -cos(th) * r);
  vec3 far = vec3(sin(uAngle) * 1.4 + x * 0.16, (y + uY) * 0.16 + 0.35, -16.0);
  p = mix(far, p, uIntro);
  gl_Position = uProj * vec4(p, 1.0);
  vUv = vec2(aPos.x + 0.5, 0.5 - aPos.y);
  float facing = cos(th);
  vLight = mix(0.28, 1.0, pow(max(facing, 0.0), 3.0)) + uHover * 0.12;
}`;

const CARD_FS = `#version 300 es
precision highp float;
in vec2 vUv; in float vLight;
uniform sampler2D uTex;
uniform float uReveal, uAspect, uIntro;
out vec4 o;
float box(vec2 p, vec2 b, float r) { vec2 q = abs(p) - b + r; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r; }
void main() {
  vec2 p = (vUv - 0.5) * vec2(uAspect, 1.0);
  float d = box(p, vec2(uAspect, 1.0) * 0.5, 0.045);
  float a = 1.0 - smoothstep(-0.002, 0.002, d);
  vec3 base = vec3(0.79, 0.81, 0.94);
  vec3 col = mix(base, texture(uTex, vUv).rgb, uReveal);
  col *= vLight;
  // a thin light rim, like the glass edge of the reference cards
  col += smoothstep(-0.012, 0.0, d) * 0.18 * vLight;
  o = vec4(col, a * smoothstep(0.0, 0.25, uIntro));
}`;

const FLOOR_VS = `#version 300 es
in vec2 aPos;
uniform mat4 uProj;
uniform float uY;
out vec2 vW;
void main() { vW = aPos * 40.0; gl_Position = uProj * vec4(vW.x, uY, vW.y, 1.0); }`;

const FLOOR_FS = `#version 300 es
precision highp float;
in vec2 vW;
uniform float uRot, uShow;
out vec4 o;
void main() {
  float c = cos(uRot), s = sin(uRot);
  vec2 w = mat2(c, -s, s, c) * vW / 1.1;
  vec2 g = abs(fract(w - 0.5) - 0.5) / fwidth(w);
  float line = 1.0 - min(min(g.x, g.y), 1.0);
  float dist = length(vW);
  float fade = smoothstep(26.0, 3.0, dist) * smoothstep(0.0, 2.0, dist);
  o = vec4(vec3(0.62, 0.68, 1.0), line * fade * 0.55 * uShow);
}`;

function shader(gl: WebGL2RenderingContext, type: number, src: string) {
  const s = gl.createShader(type)!; gl.shaderSource(s, src); gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) ?? "shader");
  return s;
}
function program(gl: WebGL2RenderingContext, vs: string, fs: string) {
  const p = gl.createProgram()!; gl.attachShader(p, shader(gl, gl.VERTEX_SHADER, vs)); gl.attachShader(p, shader(gl, gl.FRAGMENT_SHADER, fs));
  gl.bindAttribLocation(p, 0, "aPos"); gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) ?? "link");
  const u = new Map<string, WebGLUniformLocation | null>();
  return { p, u: (n: string) => (u.has(n) ? u.get(n)! : (u.set(n, gl.getUniformLocation(p, n)), u.get(n)!)) };
}
function grid(gl: WebGL2RenderingContext, sx: number, sy: number) {
  const v: number[] = [], idx: number[] = [];
  for (let j = 0; j <= sy; j++) for (let i = 0; i <= sx; i++) v.push(i / sx - .5, .5 - j / sy);
  for (let j = 0; j < sy; j++) for (let i = 0; i < sx; i++) { const a = j * (sx + 1) + i, b = a + 1, c = a + sx + 1, d = c + 1; idx.push(a, c, b, b, c, d); }
  const vao = gl.createVertexArray()!; gl.bindVertexArray(vao);
  const vb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const ib = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(idx), gl.STATIC_DRAW);
  gl.bindVertexArray(null);
  return { vao, n: idx.length };
}
function perspective(fovy: number, aspect: number, near: number, far: number) {
  const f = 1 / Math.tan(fovy / 2), nf = 1 / (near - far);
  return new Float32Array([f / aspect, 0, 0, 0, 0, f, 0, 0, 0, 0, (far + near) * nf, -1, 0, 0, 2 * far * near * nf, 0]);
}
const ease = (t: number) => (t >= 1 ? 1 : 1 - Math.pow(2, -10 * t)); // expo.out
const damp = (a: number, b: number, k: number, dt: number) => a + (b - a) * (1 - Math.exp(-k * dt));

/** Paints one card face: the photo, a dark foot with the client's name, and its status badge. */
async function face(card: Card, font: string, W = 1024, H = 640) {
  const img = new Image(); img.decoding = "async"; img.src = card.img; await img.decode();
  const c = document.createElement("canvas"); c.width = W; c.height = H; const x = c.getContext("2d")!;
  const s = Math.max(W / img.naturalWidth, H / img.naturalHeight);
  x.drawImage(img, (W - img.naturalWidth * s) / 2, (H - img.naturalHeight * s) / 2, img.naturalWidth * s, img.naturalHeight * s);
  const g = x.createLinearGradient(0, H * .45, 0, H); g.addColorStop(0, "#03072300"); g.addColorStop(1, "#030723f2"); x.fillStyle = g; x.fillRect(0, 0, W, H);
  x.fillStyle = "#fff"; x.font = `800 58px ${font}`; x.fillText(card.title, 44, H - 84, W - 88);
  x.fillStyle = "#ffffffcc"; x.font = `500 30px ${font}`; x.fillText(card.line, 44, H - 38, W - 88);
  const pill = (t: number, label: string, bg: string, fg: string, left: number) => { x.font = `800 22px ${font}`; const w = x.measureText(label).width + 36; x.fillStyle = bg; x.beginPath(); x.roundRect(left, t, w, 44, 22); x.fill(); x.fillStyle = fg; x.fillText(label, left + 18, t + 30); return left + w + 10; };
  const next = pill(34, card.badge.toUpperCase(), card.badge === "Partner today" ? "#FFF110" : "#ffffffe6", "#0B1030", 34);
  if (card.pending) pill(34, "[CHỜ XÁC MINH]", "#0B1030cc", "#FFF110", next);
  return c;
}

export function createCarousel(canvas: HTMLCanvasElement, cards: Card[], font: string): Engine | null {
  const gl = canvas.getContext("webgl2", { antialias: true, alpha: true, premultipliedAlpha: false });
  if (!gl) return null;
  const card = program(gl, CARD_VS, CARD_FS), floor = program(gl, FLOOR_VS, FLOOR_FS);
  const mesh = grid(gl, 40, 10), plane = grid(gl, 1, 1);
  const N = cards.length, STEP = (Math.PI * 2) / N, R = 4.2, W = STEP * R - .26, H = W / 1.6, Y = -.12, FLOOR = -1.55;

  const tex = cards.map(() => { const t = gl.createTexture()!; gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([200, 206, 240, 255])); return t; });
  const reveal = cards.map(() => 0), ready = cards.map(() => false), hover = cards.map(() => 0);
  cards.forEach((c, i) => void face(c, font).then(f => {
    gl.bindTexture(gl.TEXTURE_2D, tex[i]); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, f); gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    ready[i] = true; wake();
  }).catch(() => {}));

  const st = { p: 0, shift: 0, target: 0, rot: 0, drag: 0, dragVel: 0, bend: 0, intro: -1, hovered: -1, px: 0, py: 0, inside: false, centre: -1, raf: 0, last: 0, w: 0, h: 0, proj: new Float32Array(16), down: null as null | { x: number; d: number; t: number; moved: boolean } };

  const size = () => {
    const dpr = Math.min(devicePixelRatio, 1.5), r = canvas.getBoundingClientRect();
    st.w = r.width; st.h = r.height; canvas.width = Math.round(r.width * dpr); canvas.height = Math.round(r.height * dpr);
    const aspect = r.width / Math.max(r.height, 1);
    // Narrow screens pull the camera's view wider so one whole card still fits.
    st.proj = perspective(aspect < 1 ? 1.25 : .82, aspect, .1, 60); wake();
  };
  const ro = new ResizeObserver(size); ro.observe(canvas);

  // Which card is under the pointer: cast the pointer's ray onto the cylinder.
  const pick = () => {
    if (!st.inside) return -1;
    const m = st.proj, nx = (st.px / st.w) * 2 - 1, ny = 1 - (st.py / st.h) * 2;
    const dx = nx / m[0], dy = ny / m[5], t = R / Math.sqrt(dx * dx + 1), hy = dy * t - Y;
    if (Math.abs(hy) > H / 2) return -1;
    const th = Math.atan2(dx, 1) + st.rot + st.drag;
    const k = Math.round(th / STEP), off = th - k * STEP;
    return Math.abs(off) * R < W / 2 ? ((k % N) + N) % N : -1;
  };

  const frame = (now: number) => {
    st.raf = 0;
    const dt = Math.min((now - (st.last || now)) / 1000, 1 / 20); st.last = now;
    if (st.intro < 0) st.intro = now;
    if (!st.down) { st.drag += st.dragVel * dt; st.dragVel = damp(st.dragVel, 0, 3.2, dt); }
    const prev = st.rot;
    st.rot = damp(st.rot, st.target, 5.5, dt);
    const vel = (st.rot - prev) / Math.max(dt, 1e-3) + (st.down ? 0 : st.dragVel);
    st.bend = damp(st.bend, Math.max(-.6, Math.min(.6, vel * .32)), 8, dt);
    const h = pick(); st.hovered = h; canvas.style.cursor = h >= 0 ? "pointer" : st.down ? "grabbing" : "grab";
    let busy = Math.abs(st.target - st.rot) > 1e-4 || Math.abs(st.dragVel) > 1e-3 || Math.abs(st.bend) > 1e-3;
    hover.forEach((v, i) => { hover[i] = damp(v, i === h ? 1 : 0, 9, dt); if (Math.abs(hover[i] - (i === h ? 1 : 0)) > 1e-3) busy = true; });
    reveal.forEach((v, i) => { if (ready[i]) { reveal[i] = damp(v, 1, 4, dt); if (reveal[i] < .999) busy = true; } });
    const t0 = (now - st.intro) / 1000;
    if (t0 < 2.6) busy = true;

    const turn = st.rot + st.drag;
    const c = ((Math.round(turn / STEP) % N) + N) % N;
    if (c !== st.centre) { st.centre = c; engine.onCentre?.(c); }

    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

    gl.disable(gl.DEPTH_TEST);
    gl.useProgram(floor.p); gl.uniformMatrix4fv(floor.u("uProj"), false, st.proj);
    gl.uniform1f(floor.u("uY"), FLOOR); gl.uniform1f(floor.u("uRot"), turn); gl.uniform1f(floor.u("uShow"), ease(Math.max(0, t0 - .1) / 1.2));
    gl.bindVertexArray(plane.vao); gl.drawElements(gl.TRIANGLES, plane.n, gl.UNSIGNED_SHORT, 0);

    gl.enable(gl.DEPTH_TEST);
    gl.useProgram(card.p); gl.uniformMatrix4fv(card.u("uProj"), false, st.proj);
    gl.uniform1f(card.u("uR"), R); gl.uniform1f(card.u("uW"), W); gl.uniform1f(card.u("uH"), H); gl.uniform1f(card.u("uY"), Y);
    gl.uniform1f(card.u("uBend"), st.bend); gl.uniform1f(card.u("uAspect"), W / H);
    gl.bindVertexArray(mesh.vao); gl.activeTexture(gl.TEXTURE0); gl.uniform1i(card.u("uTex"), 0);
    // Far cards first, so the soft edges blend over what is behind them.
    const order = cards.map((_, i) => { let a = i * STEP - turn; a = Math.atan2(Math.sin(a), Math.cos(a)); return { i, a }; }).sort((p, q) => Math.abs(q.a) - Math.abs(p.a));
    for (const { i, a } of order) {
      if (Math.abs(a) > 2.2) continue;
      const delay = Math.min(Math.abs(a), 1.6) * .25 + (i % 3) * .04;
      gl.uniform1f(card.u("uAngle"), a); gl.uniform1f(card.u("uHover"), hover[i]);
      gl.uniform1f(card.u("uIntro"), ease(Math.max(0, t0 - .25 - delay) / 1.6)); gl.uniform1f(card.u("uReveal"), reveal[i]);
      gl.bindTexture(gl.TEXTURE_2D, tex[i]); gl.drawElements(gl.TRIANGLES, mesh.n, gl.UNSIGNED_SHORT, 0);
    }
    if (busy || st.down) wake();
  };
  const wake = () => { if (!st.raf && live) st.raf = requestAnimationFrame(frame); };
  let live = true;

  const move = (e: PointerEvent) => {
    const r = canvas.getBoundingClientRect(); st.px = e.clientX - r.left; st.py = e.clientY - r.top; st.inside = true;
    const d = st.down;
    if (d) {
      const dx = e.clientX - d.x; if (Math.abs(dx) > 6) d.moved = true;
      const nd = d.d - (dx / st.w) * 2.4, now = performance.now();
      st.dragVel = (nd - st.drag) / Math.max((now - d.t) / 1000, 1 / 120); d.t = now; st.drag = nd;
    }
    wake();
  };
  const down = (e: PointerEvent) => { canvas.setPointerCapture(e.pointerId); st.down = { x: e.clientX, d: st.drag, t: performance.now(), moved: false }; st.dragVel = 0; wake(); };
  const up = () => { const d = st.down; st.down = null; if (d && !d.moved && st.hovered >= 0) engine.onOpen?.(st.hovered); wake(); };
  const leave = () => { st.inside = false; wake(); };
  canvas.addEventListener("pointermove", move); canvas.addEventListener("pointerdown", down);
  canvas.addEventListener("pointerup", up); canvas.addEventListener("pointercancel", up); canvas.addEventListener("pointerleave", leave);

  const engine: Engine = {
    setProgress(p) { st.p = p; st.target = (p * (N - 1) + st.shift) * STEP; wake(); },
    shift(d) { st.shift += d; engine.setProgress(st.p); },
    destroy() {
      live = false; cancelAnimationFrame(st.raf); ro.disconnect();
      canvas.removeEventListener("pointermove", move); canvas.removeEventListener("pointerdown", down);
      canvas.removeEventListener("pointerup", up); canvas.removeEventListener("pointercancel", up); canvas.removeEventListener("pointerleave", leave);
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    },
  };
  size();
  return engine;
}
