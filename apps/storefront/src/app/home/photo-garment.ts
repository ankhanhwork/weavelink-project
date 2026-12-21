import * as THREE from "three";

// Photo-real garments that turn smoothly. Dony shot each garment as 72 turntable photos, 5° apart, and
// prototypes/mockup-3d/builder/build_shirt.py carved a 3D shape from their outlines. Here the shape turns continuously
// and every point of it is coloured from the two photos nearest to the current angle (view-dependent texture mapping,
// Debevec, Taylor & Malik 1996). So the cloth, seams and studio light are the real photos, while the outline moves like
// a solid object instead of dissolving from one photo into the next, which looked like stutter.
// The photos are orthographic (build_shirt.py `visual_hull`): photo k shows a point (x, y, z) at
// u = axis + x·cos(5k°) + z·sin(5k°), v = y. That is the projection the shader uses.
export const N = 72;
const S = 720;

export type Mesh = { geo: THREE.BufferGeometry; axis: number; centre: number; radius: number; foot: number };
const meshes = new Map<string, Promise<Mesh>>();
// These colour sets were shot with other framing than the white one, so they have their own shape.
const OWN = new Set(["tee/navy", "tee/black", "ppe-vest/navy", "ppe-vest/black"]);
export const meshName = (style: string, colour: string) => OWN.has(`${style}/${colour}`) ? `${style}-${colour}` : style;

export function loadMesh(name: string) {
  let p = meshes.get(name);
  if (!p) {
    p = (async () => {
      const r = await fetch(`/garments-3d/${name}.bin`);
      if (!r.ok || !r.body) throw new Error(`3D model ${name} missing`);
      const buf = await new Response(r.body.pipeThrough(new DecompressionStream("gzip"))).arrayBuffer();
      const [nv, nf] = new Uint32Array(buf, 0, 2), [, axis, centre] = new Float32Array(buf, 8, 3);
      let o = 20;
      const q = new Int16Array(buf.slice(o, o += nv * 6)), shade = new Uint8Array(buf, o, nv); o += nv; // soft shadow, used by setModel only
      const nq = new Int8Array(buf, o, nv * 3); o += nv * 3;
      const idx = nv < 65536 ? new Uint16Array(buf.slice(o, o + nf * 2)) : new Uint32Array(buf.slice(o, o + nf * 4));
      const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3);
      let radius = 0, foot = Infinity;
      for (let i = 0; i < nv; i++) {
        // Photo axes (x right of the axis, y down, z toward the frame-0 camera) to WebGL (y up), kept in photo pixels.
        const x = q[3 * i] / 16, y = centre - q[3 * i + 1] / 16, z = q[3 * i + 2] / 16;
        pos[3 * i] = x; pos[3 * i + 1] = y; pos[3 * i + 2] = z;
        nor[3 * i] = nq[3 * i] / 127; nor[3 * i + 1] = -nq[3 * i + 1] / 127; nor[3 * i + 2] = nq[3 * i + 2] / 127;
        radius = Math.max(radius, Math.hypot(x, z)); foot = Math.min(foot, y);
      }
      // Flipping y mirrors the triangles, and the mesher does not fix the winding: make normals point out, then wind to match.
      let out = 0, cy = 0;
      for (let i = 0; i < nv; i++) cy += pos[3 * i + 1] / nv;
      for (let i = 0; i < nv; i += 7) out += nor[3 * i] * pos[3 * i] + nor[3 * i + 1] * (pos[3 * i + 1] - cy) + nor[3 * i + 2] * pos[3 * i + 2];
      if (out < 0) for (let i = 0; i < nor.length; i++) nor[i] = -nor[i];
      const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(); let wind = 0;
      for (let t = 0; t < idx.length; t += 21) {
        a.fromArray(pos, 3 * idx[t]); b.fromArray(pos, 3 * idx[t + 1]).sub(a); c.fromArray(pos, 3 * idx[t + 2]).sub(a);
        wind += b.cross(c).dot(new THREE.Vector3().fromArray(nor, 3 * idx[t]));
      }
      if (wind < 0) for (let t = 0; t < idx.length; t += 3) { const k = idx[t + 1]; idx[t + 1] = idx[t + 2]; idx[t + 2] = k; }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
      geo.setAttribute("normal", new THREE.BufferAttribute(nor, 3));
      const col = new Uint8Array(nv * 3); for (let i = 0; i < col.length; i++) col[i] = shade[Math.floor(i / 3)];
      geo.setAttribute("color", new THREE.BufferAttribute(col, 3, true));
      geo.setIndex(new THREE.BufferAttribute(idx, 1));
      geo.computeBoundingSphere();
      return { geo, axis, centre, radius, foot };
    })();
    p.catch(() => meshes.delete(name));
    meshes.set(name, p);
  }
  return p;
}

type View = { img: ImageBitmap; mask: ImageBitmap };
export type Tone = { lo: number; hi: number; hl: number };

/** The 72 photos and masks of one colour set: all downloaded (compressed, a few MB), but only the views near the
 *  current angle decoded, since a decoded view is about 4 MB. */
export class Frames {
  readonly set: string;
  readonly tone: Promise<Tone>;
  onDecoded: (() => void) | null = null;
  private dir: Promise<number>;
  /** Real turn angle of each view, in degrees. Even 5° steps unless frames.json "turn_deg" says otherwise. */
  at = Array.from({ length: N + 1 }, (_, k) => k * 360 / N);
  private blobs = new Map<string, Promise<Blob>>();
  private views = new Map<number, View>();
  private busy = new Set<number>();
  private dead = false;
  // A parked set (a garment not on show) keeps its downloaded files but no decoded views.
  private parked = false;

  constructor(set: string) {
    this.set = set;
    this.dir = fetch(`/design-templates/${set}/frames.json`).then(r => r.json()).then((j: { direction?: number; turn_deg?: number[] }) => {
      const d = j.direction === -1 ? -1 : 1, t = j.turn_deg;
      // Some videos start while the turntable is still speeding up, so their first photos are closer than 5°. Each
      // photo is shown at its real angle; on even steps the cloth would hang still for a moment, then jump.
      if (t?.length === N) this.at = [...Array.from({ length: N }, (_, k) => k ? t[d === -1 ? N - k : k] % 360 : 0), 360];
      return d;
    }).catch(() => 1);
    this.tone = this.measure();
  }
  // Some sets were filmed turning the other way (frames.json "direction": -1): read their photos backwards.
  private async file(k: number) { return String((await this.dir) === -1 ? (N - k) % N : k).padStart(2, "0"); }
  private blob(name: string) {
    let p = this.blobs.get(name);
    if (!p) {
      p = fetch(`/design-templates/${this.set}/${name}`).then(r => { if (!r.ok) throw new Error(name); return r.blob(); });
      p.catch(() => this.blobs.delete(name)); this.blobs.set(name, p);
    }
    return p;
  }
  private async pair(k: number) { const n = await this.file(k); return Promise.all([this.blob(`${n}.webp`), this.blob(`m${n}.png`)]); }
  /** Downloads every view so turning never waits on the network. Every 4th view comes first: someone who turns the garment
   *  early then finds a photo near any angle, instead of a garment that stands still. */
  async fetchAll(from: number, alive: () => boolean) {
    const all = Array.from({ length: N }, (_, i) => i), order = [...all.filter(i => i % 4 === 0), ...all.filter(i => i % 4 === 2), ...all.filter(i => i % 2)];
    for (let d = 0; d < N && alive() && !this.dead; d += 6)
      await Promise.all(order.slice(d, d + 6).map(i => this.pair((from + i) % N).catch(() => null)));
  }
  view(k: number) { return this.views.get(k) ?? null; }
  /** The view at or before `deg`, and how far it is to the next one (0..1). */
  span(deg: number) {
    const at = this.at; let k = Math.min(N - 1, Math.floor(deg / 5));
    while (k > 0 && at[k] > deg) k--;
    while (k < N - 1 && at[k + 1] <= deg) k++;
    return { k, w: Math.min(1, Math.max(0, (deg - at[k]) / (at[k + 1] - at[k]))) };
  }
  /** The decoded view nearest to k, within `reach` steps. */
  near(k: number, reach = 4) {
    for (let d = 0; d <= reach; d++) for (const j of [(k + d) % N, (k - d + N) % N]) { const v = this.views.get(j); if (v) return { k: j, v }; }
    return null;
  }
  private decode(k: number) {
    if (this.views.has(k) || this.busy.has(k) || this.dead || this.parked || this.busy.size >= 4) return;
    this.busy.add(k);
    void this.pair(k)
      .then(([a, b]) => Promise.all([createImageBitmap(a, { colorSpaceConversion: "none" }), createImageBitmap(b, { colorSpaceConversion: "none" })]))
      .then(([img, mask]) => { if (this.dead || this.parked) { img.close(); mask.close(); return; } this.views.set(k, { img, mask }); this.onDecoded?.(); })
      .catch(() => {}).finally(() => { this.busy.delete(k); this.next(); });
  }
  // Only a few photos decode at once, always for the angle on show now: a long queue of photos already turned past left the
  // garment stuck on an old picture on a busy computer.
  private next = () => {};
  /** Keeps the views around k decoded, more of them ahead in the turning direction, and frees the far ones. */
  keep(k: number, ahead: number, turn: number) {
    this.parked = false; const dir = turn < 0 ? -1 : 1;
    this.next = () => { for (let d = 0; d <= ahead; d++) { this.decode((k + d * dir + N) % N); if (d && d <= 2) this.decode((k - d * dir + N) % N); } };
    this.next();
    for (const [j, v] of this.views) { const d = Math.min(Math.abs(j - k), N - Math.abs(j - k)); if (d > ahead + 4) { v.img.close(); v.mask.close(); this.views.delete(j); } }
  }
  /** Asks for the views around `deg` and says whether the two it is drawn from are decoded. */
  ready(deg: number) { const { k } = this.span(deg); this.keep(k, 2, 1); return this.views.has(k) && this.views.has((k + 1) % N); }
  /** Whether the views the turn reaches in the next 10° are decoded, so an auto-turn never outruns them. */
  ahead(deg: number, dir: number) {
    const { k } = this.span(deg);
    for (let d = 0; d <= 2; d++) if (!this.views.has((k + (dir < 0 ? -d : d) + N) % N)) return false;
    return this.views.has((k + 1) % N);
  }
  /** Frees the decoded views but keeps the downloaded files, for a garment that may come back. */
  release() { this.parked = true; for (const v of this.views.values()) { v.img.close(); v.mask.close(); } this.views.clear(); }
  /** Brightness of the front photo (dark, middle, light) for dyeing the white set and for the print's shading. */
  private async measure(): Promise<Tone> {
    const [a, b] = await this.pair(0), W = 160;
    const [img, mask] = await Promise.all([createImageBitmap(a, { resizeWidth: W, resizeHeight: W }), createImageBitmap(b, { resizeWidth: W, resizeHeight: W })]);
    const c = document.createElement("canvas"); c.width = c.height = W; const x = c.getContext("2d", { willReadFrequently: true })!;
    x.drawImage(mask, 0, 0); const m = x.getImageData(0, 0, W, W).data; x.drawImage(img, 0, 0); const d = x.getImageData(0, 0, W, W).data;
    img.close(); mask.close();
    const lum: number[] = [];
    for (let i = 0; i < d.length; i += 4) if (m[i] > 200) lum.push((.3 * d[i] + .59 * d[i + 1] + .11 * d[i + 2]) / 255);
    lum.sort((p, q) => p - q);
    const at = (f: number) => lum[Math.floor(f * (lum.length - 1))] ?? .5;
    return { lo: at(.03), hi: Math.max(at(.97), .05), hl: at(.85) };
  }
  dispose() { this.dead = true; for (const v of this.views.values()) { v.img.close(); v.mask.close(); } this.views.clear(); this.onDecoded = null; }
}

// Shared by the cloth and the photo underlay: two photo views blended, and an optional dye.
const common = /* glsl */ `
uniform sampler2D tA, mA, tB, mB;
uniform float w, reach, dyeOn, lo, hi, hl;
uniform vec3 dye;
// One photo's cloth colour. The last few pixels before the edge are mixed with the grey backdrop, which drew a pale line
// round dark garments, so they take their colour from just inside the edge. Each photo is cleaned on its own: cleaning
// one with the other made the whole edge flash at every new photo, 6 times a second, which looked like stutter.
vec3 inside(sampler2D t, sampler2D m, vec2 q) {
  const float e = 3. / ${S}.;
  vec2 g = vec2(texture2D(m, q + vec2(e, 0.)).r - texture2D(m, q - vec2(e, 0.)).r, texture2D(m, q + vec2(0., e)).r - texture2D(m, q - vec2(0., e)).r);
  return texture2D(t, q + g / max(length(g), 1.) * 1.3 * e).rgb;
}
vec4 photos(vec2 a, vec2 b) {
  float ma = texture2D(mA, a).r, mb = texture2D(mB, b).r, wa = (1. - w) * (ma + .001), wb = w * (mb + .001);
  return vec4((inside(tA, mA, a) * wa + inside(tB, mB, b) * wb) / (wa + wb), max(ma, mb));
}
// The garment's edge between two photos. Laying both photos over each other showed two edges, a ghost up to 14 px wide.
// A turn moves the edge sideways only, so each mask is softened sideways (by "reach", the farthest an edge moves) and the middle of the blend is the one true edge.
float outline(vec2 q) {
  float m = 0., some = 0., all = 1.;
  for (int i = 0; i < 5; i++) {
    vec2 p = q + vec2(float(i - 2) * reach / 2. / ${S}., 0.); float a = texture2D(mA, p).r, b = texture2D(mB, p).r;
    some = max(some, max(a, b)); all = min(all, min(a, b));
  }
  if (all > .99) m = 1.;
  else if (some > .01) {
    for (int i = 0; i < 20; i++) { vec2 p = q + vec2((float(i) - 9.5) * reach / 9.5 / ${S}., 0.); m += mix(texture2D(mA, p).r, texture2D(mB, p).r, w) / 20.; }
  }
  float soft = max(.06, .7 * fwidth(m)); // about one screen pixel, so a level hem has no steps
  return smoothstep(.5 - soft, .5 + soft, m);
}
// Dye the white photo, keeping its folds and its sheen (same rule as the 2D studio).
vec3 fabric(vec3 c) {
  if (dyeOn < .5) return c;
  float l = dot(c, vec3(.3, .59, .11)), t = clamp((l - lo) / max(hi - lo, .004), 0., 1.), h = clamp((l - hl) / max(1. - hl, .004), 0., 1.);
  vec3 d = dye * (.32 + .68 * t);
  return d + .28 * h * h * (1. - d);
}`;

const clothVert = /* glsl */ `
uniform float axis, centre;
varying vec3 vObj; varying vec3 vNrm; varying vec3 vView; varying vec2 vPhoto;
void main() { vObj = position; vPhoto = vec2(axis + (modelMatrix * vec4(position, 1.)).x, centre - position.y) / ${S}.; vNrm = normal; vView = normalize(normalMatrix * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`;
const clothFrag = /* glsl */ `
${common}
uniform float axis, centre, cA, sA, cB, sB;
uniform float uOn, uStitch, uGloss;
uniform sampler2D uLogo;
uniform vec3 uC, uU, uV, uN;
varying vec3 vObj; varying vec3 vNrm; varying vec3 vView; varying vec2 vPhoto;
vec2 at(float c, float s) { return vec2((axis + vObj.x * c + vObj.z * s) / ${S}., (centre - vObj.y) / ${S}.); }
void main() {
  vec4 p = photos(at(cA, sA), at(cB, sB));
  float edge = outline(vPhoto);
  if (p.a < .5 || edge < .03) discard;
  float lum = dot(p.rgb, vec3(.3, .59, .11));
  vec3 col = fabric(p.rgb);
  // The print sits in the cloth: its colour takes the photo's light and folds, and the ink has its own sheen.
  if (uOn > .5 && gl_FrontFacing) {
    vec3 d = vObj - uC; vec2 st = vec2(dot(d, uU), dot(d, uV)) + .5; float face = dot(normalize(vNrm), uN);
    if (st.x > 0. && st.x < 1. && st.y > 0. && st.y < 1. && abs(dot(d, uN)) < 40. && face > .15) {
      vec4 L = texture2D(uLogo, st);
      float ink = L.a * smoothstep(.15, .4, face);
      vec3 c = L.rgb * clamp(lum / hi, .25, 1.12);
      if (uStitch > .5) { float t = sin((st.x * 1.6 + st.y) * 140.); c *= .84 + .16 * t * t; }
      vec3 n = normalize(vView), h = normalize(vec3(-.35, .55, .76) + vec3(0., 0., 1.));
      c += uGloss * pow(max(dot(n, h), 0.), 36.) * clamp(lum / hi, 0., 1.);
      col = mix(col, c, ink);
    }
  }
  gl_FragColor = vec4(col, edge);
}`;

const flatVert = /* glsl */ `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`;
// Under the cloth, the same two photos as flat pictures: they fill the few pixels where the carved shape is thinner than
// the real garment (thin sleeves, cuffs), and they are the whole picture if the 3D shape is missing.
const underFrag = /* glsl */ `${common}
varying vec2 vUv;
void main() { vec2 q = vec2(vUv.x, 1. - vUv.y); vec4 p = photos(q, q);
  // Softening also closes narrow gaps (between arm and body), where the photos show only backdrop: leave those open.
  float edge = outline(q) * smoothstep(.02, .25, mix(texture2D(mA, q).r, texture2D(mB, q).r, w));
  if (edge < .03) discard; gl_FragColor = vec4(fabric(p.rgb), edge); }`;
// The floor shadow: the garment's outline seen from above (rendered each frame, so it turns with the garment), blurred.
const floorFrag = /* glsl */ `
uniform sampler2D foot; varying vec2 vUv;
void main() {
  float s = 0.;
  for (int i = 0; i < 16; i++) { float a = float(i) * 2.39996, r = .012 + .07 * sqrt(float(i) / 16.); s += 1. - texture2D(foot, vUv + r * vec2(cos(a), sin(a))).r; }
  s /= 16.;
  float edge = smoothstep(0., .2, vUv.y) * smoothstep(1., .8, vUv.y) * smoothstep(0., .12, vUv.x) * smoothstep(1., .88, vUv.x);
  gl_FragColor = vec4(0., 0., 0., .62 * s * edge);
}`;

export type Fit = { s: number; cx: number; cy: number };
export type Print = { logo: HTMLImageElement | null; x: number; y: number; size: number; stitch?: boolean };

/** One WebGL view of one garment. The caller owns the angle and the render loop. */
export class PhotoGarment {
  private gl: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 12000);
  private top = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 20000);
  private group = new THREE.Group();
  // Two textures are on show; the others receive the next photos early, one upload per frame, so a new photo never costs
  // a frame when its turn comes.
  private slots = [0, 1, 2, 3].map(() => ({ k: -1, t: tex(), m: tex() }));
  private uni = {
    tA: { value: null as THREE.Texture | null }, mA: { value: null as THREE.Texture | null }, tB: { value: null as THREE.Texture | null }, mB: { value: null as THREE.Texture | null },
    w: { value: 0 }, reach: { value: 10 }, dyeOn: { value: 0 }, dye: { value: new THREE.Color() }, lo: { value: .3 }, hi: { value: .9 }, hl: { value: .8 },
    axis: { value: 360 }, centre: { value: 360 }, cA: { value: 1 }, sA: { value: 0 }, cB: { value: 1 }, sB: { value: 0 },
    uOn: { value: 0 }, uStitch: { value: 0 }, uGloss: { value: .1 }, uLogo: { value: null as THREE.Texture | null },
    uC: { value: new THREE.Vector3() }, uU: { value: new THREE.Vector3() }, uV: { value: new THREE.Vector3() }, uN: { value: new THREE.Vector3(0, 0, 1) },
  };
  private cloth: THREE.Mesh | null = null;
  private clothMat = new THREE.ShaderMaterial({ uniforms: this.uni, vertexShader: clothVert, fragmentShader: clothFrag, transparent: true });
  // A real 3D model (setModel) needs no photos: plain cloth under studio lights that stay with the camera.
  private litMat = new THREE.MeshStandardMaterial({ roughness: .95, vertexColors: true, side: THREE.DoubleSide });
  private lights = new THREE.Group();
  private black = new THREE.MeshBasicMaterial({ color: 0, side: THREE.DoubleSide });
  private under = new THREE.Mesh(new THREE.PlaneGeometry(S, S), new THREE.ShaderMaterial({ uniforms: this.uni, vertexShader: flatVert, fragmentShader: underFrag, transparent: true, depthWrite: false }));
  private rt = new THREE.WebGLRenderTarget(160, 160);
  private floor = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ uniforms: { foot: { value: this.rt.texture } }, vertexShader: flatVert, fragmentShader: floorFrag, transparent: true, depthWrite: false }));
  private frames: Frames | null = null;
  private mesh: Mesh | null = null;
  private fit: Fit = { s: 1, cx: 360, cy: 360 };
  private print: Print = { logo: null, x: 0, y: 0, size: 0 };
  private angle = 0;
  private turn = 1;
  ahead = 4;

  static create(canvas: HTMLCanvasElement) {
    try { return new PhotoGarment(canvas); } catch { return null; }
  }
  private constructor(canvas: HTMLCanvasElement) {
    this.gl = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, premultipliedAlpha: true });
    this.gl.setPixelRatio(Math.min(devicePixelRatio, 2)); this.gl.setClearColor(0, 0);
    this.cam.position.set(0, 0, 6000);
    this.top.position.set(0, 10000, 0); this.top.up.set(0, 0, -1); this.top.lookAt(0, 0, 0);
    // Drawn last, so it only works where the cloth left the picture open; drawing both everywhere was too slow on 2x screens.
    this.under.renderOrder = 1;
    this.under.position.z = -2000; this.floor.position.z = -3000;
    const lamp = (hex: number, power: number, x: number, y: number, z: number) => { const l = new THREE.DirectionalLight(hex, power); l.position.set(x, y, z); return l; };
    this.lights.add(new THREE.HemisphereLight(0xffffff, 0x9a9ea8, 1.15), lamp(0xffffff, 2.2, -5, 5, 4.5), lamp(0xffffff, .5, 6, 1, 2));
    this.scene.add(this.floor, this.under, this.group, this.lights);
  }
  resize(w: number, h: number) { if (w && h) { this.gl.setSize(w, h, false); this.frame(); } }

  /** A garment: its photos, its 3D shape (null: show the photos only) and its framing. */
  setGarment(frames: Frames | null, mesh: Mesh | null, fit: Fit) {
    this.frames = frames; this.mesh = mesh; this.fit = fit;
    for (const s of this.slots) s.k = -1;
    if (this.cloth) { this.group.remove(this.cloth); this.cloth = null; }
    const axis = mesh?.axis ?? 360, centre = mesh?.centre ?? 360;
    this.uni.axis.value = axis; this.uni.centre.value = centre;
    this.under.position.set(S / 2 - axis, centre - S / 2, -2000);
    if (mesh) {
      this.cloth = new THREE.Mesh(mesh.geo, this.clothMat); this.group.add(this.cloth);
      const R = mesh.radius * 1.08, k = .2; // the floor seen from slightly above: depth shows as a fifth of its size
      Object.assign(this.top, { left: -R, right: R, top: R, bottom: -R }); this.top.updateProjectionMatrix();
      this.floor.scale.set(2 * R, 2 * R * k, 1); this.floor.position.set(0, mesh.foot - 4, -3000);
    }
    this.floor.visible = !!mesh; this.uni.reach.value = Math.max(10, (mesh?.radius ?? 0) * .06);
    void frames?.tone.then(t => { if (this.frames === frames) { this.uni.lo.value = t.lo; this.uni.hi.value = t.hi; this.uni.hl.value = t.hl; } }).catch(() => {});
    this.frame(); this.place();
  }
  setDye(hex: string | null) { this.uni.dyeOn.value = hex ? 1 : 0; if (hex) this.uni.dye.value.set(hex).convertLinearToSRGB(); }
  setPrint(p: Print) { this.print = p; this.place(); }
  setAngle(deg: number) {
    const a = ((deg % 360) + 360) % 360, d = ((a - this.angle + 540) % 360) - 180;
    if (Math.abs(d) > .01) this.turn = Math.sign(d);
    this.angle = a;
  }

  private frame() {
    const { s, cx, cy } = this.fit, axis = this.uni.axis.value, centre = this.uni.centre.value, size = this.gl.getSize(new THREE.Vector2());
    // The frame fills the shorter side; a canvas a few pixels off square must not stretch the garment.
    const r = size.y ? size.x / size.y : 1, hx = S / 2 / s * Math.max(r, 1), hy = S / 2 / s / Math.min(r, 1);
    Object.assign(this.cam, { left: cx - hx - axis, right: cx + hx - axis, top: centre - (cy - hy), bottom: centre - (cy + hy) });
    this.cam.updateProjectionMatrix();
  }

  // The print is placed where the 2D studio puts it on the front photo, found on the cloth by a ray from the front,
  // then laid along the cloth's own direction there.
  private place() {
    const m = this.mesh, { logo, x, y, size, stitch } = this.print;
    if (!m || !logo) { this.uni.uOn.value = 0; return; }
    const probe = new THREE.Mesh(m.geo, this.black), ray = new THREE.Raycaster(new THREE.Vector3(x - m.axis, m.centre - y, 5000), new THREE.Vector3(0, 0, -1));
    const hit = ray.intersectObject(probe, false)[0];
    if (!hit?.face) { this.uni.uOn.value = 0; return; }
    const nA = m.geo.getAttribute("normal"), n = new THREE.Vector3();
    for (const i of [hit.face.a, hit.face.b, hit.face.c]) n.add(new THREE.Vector3().fromBufferAttribute(nA, i));
    if (n.z < 0) n.negate();
    n.normalize();
    const r = (logo.naturalWidth || 1) / (logo.naturalHeight || 1), w = r >= 1 ? size : size * r, h = r >= 1 ? size / r : size; // an SVG without a size reports 0
    const u = new THREE.Vector3(0, 1, 0).cross(n).normalize(), v = n.clone().cross(u).normalize();
    const t = new THREE.Texture(logo); t.flipY = true; t.anisotropy = 8; t.needsUpdate = true;
    this.uni.uLogo.value?.dispose(); this.uni.uLogo.value = t;
    this.uni.uC.value.copy(hit.point); this.uni.uN.value.copy(n); this.uni.uU.value.copy(u.multiplyScalar(1 / w)); this.uni.uV.value.copy(v.multiplyScalar(1 / h));
    this.uni.uOn.value = 1; this.uni.uStitch.value = stitch ? 1 : 0; this.uni.uGloss.value = stitch ? .05 : .12;
  }

  /** A garment drawn from its real 3D model, with no photos: `hex` is the cloth colour. */
  setModel(mesh: Mesh, hex: string, fit: Fit) {
    this.setGarment(null, mesh, fit);
    this.litMat.color.set(hex); this.floor.position.y = mesh.foot + 6; // no gap under the straight hem
  }

  /** The textures of view k. A view not uploaded yet takes the slot whose view is farthest from the current angle. */
  private bind(k: number, v: View) {
    const far = (j: number) => j < 0 ? N : Math.min(Math.abs(j - k), N - Math.abs(j - k)), sent = (x: THREE.Texture) => this.sent.get(x) === x.version;
    let s = this.slots.find(x => x.k === k);
    // A photo dropped before it was fully uploaded cannot be uploaded any more: start again with the new copy.
    if (!s || (s.t.image !== v.img && !(sent(s.t) && sent(s.m)))) {
      s ??= this.slots.reduce((a, b) => far(b.k) > far(a.k) ? b : a);
      s.t.image = v.img; s.m.image = v.mask; s.t.needsUpdate = s.m.needsUpdate = true; s.k = k;
    }
    return s;
  }
  /** Uploads one waiting texture of the photo that comes next in the turn. */
  private ahead1(k: number, f: Frames) {
    const n = (k + (this.turn < 0 ? -1 : 2) + N) % N, v = f.view(n); if (!v) return;
    const s = this.bind(n, v), t = [s.t, s.m].find(x => x.version !== this.sent.get(x));
    if (t) { this.gl.initTexture(t); this.sent.set(t, t.version); }
  }
  private sent = new WeakMap<THREE.Texture, number>();

  /** Draws the current angle. False while the photos for it are not decoded yet. */
  render() {
    const f = this.frames, a = this.angle;
    if (!f) { if (!this.cloth) return false; this.paint(this.litMat); return true; }
    const { k: k0, w: w0 } = f.span(a), k1 = (k0 + 1) % N;
    let w = w0;
    f.keep(k0, this.ahead, this.turn);
    let A = f.view(k0) && { k: k0, v: f.view(k0)! }, B = f.view(k1) && { k: k1, v: f.view(k1)! };
    if (!A && !B) { const n = f.near(k0); if (!n) return false; A = B = n; w = 0; } // a fast fling: the shape still turns, the photo catches up
    else if (!A) { A = B; w = 1; } else if (!B) { B = A; w = 0; }
    const sa = this.bind(A!.k, A!.v), sb = this.bind(B!.k, B!.v);
    for (const x of [sa.t, sa.m, sb.t, sb.m]) this.sent.set(x, x.version);
    const u = this.uni;
    u.tA.value = sa.t; u.mA.value = sa.m; u.tB.value = sb.t; u.mB.value = sb.m; u.w.value = w;
    const ta = f.at[A!.k] * Math.PI / 180, tb = f.at[B!.k] * Math.PI / 180;
    u.cA.value = Math.cos(ta); u.sA.value = Math.sin(ta); u.cB.value = Math.cos(tb); u.sB.value = Math.sin(tb);
    this.paint(this.clothMat);
    if (A!.k !== B!.k) this.ahead1(k0, f);
    return true;
  }

  private paint(mat: THREE.Material) {
    this.group.rotation.set(mat === this.litMat ? .06 : 0, this.angle * Math.PI / 180, 0); // the model is seen from slightly above
    if (this.cloth) {
      this.cloth.material = this.black; this.under.visible = this.floor.visible = false;
      this.gl.setRenderTarget(this.rt); this.gl.setClearColor(0xffffff, 1); this.gl.clear(); this.gl.render(this.scene, this.top);
      this.cloth.material = mat; this.under.visible = mat === this.clothMat; this.floor.visible = true;
      this.gl.setRenderTarget(null); this.gl.setClearColor(0, 0);
    }
    this.gl.render(this.scene, this.cam);
  }

  dispose() {
    this.frames = null; this.uni.uLogo.value?.dispose();
    for (const s of this.slots) { s.t.dispose(); s.m.dispose(); }
    this.rt.dispose(); this.clothMat.dispose(); this.litMat.dispose(); this.black.dispose(); this.gl.dispose();
  }
}

function tex() {
  const t = new THREE.Texture(); t.flipY = false; t.colorSpace = THREE.NoColorSpace; t.generateMipmaps = false;
  t.minFilter = t.magFilter = THREE.LinearFilter; return t;
}
