"use client";
import { useEffect, useRef } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

// A garment rebuilt in 3D from Dony's 72 turntable photos (prototypes/mockup-3d/builder/build_shirt.py --web):
// the shape is carved from the photo outlines, and the photos only give the fold detail, so live lights shade it.
// The logo is printed into the cloth in the shader, before lighting: it takes the folds, the light and the shadows,
// and the ink has its own finish (a print is smoother than the fabric; embroidery shows satin threads).
export type Spot = { x: number; y: number; s: number };
type Model = { geo: THREE.BufferGeometry; axis: number; centre: number };
const PX = 1 / 300; // photo pixels to scene units: a shirt is about two units tall
const models = new Map<string, Promise<Model>>();

function load(id: string) {
  let p = models.get(id);
  if (!p) {
    p = (async () => {
      const r = await fetch(`/garments-3d/${id}.bin`);
      if (!r.ok || !r.body) throw new Error(`3D model ${id} missing`);
      const buf = await new Response(r.body.pipeThrough(new DecompressionStream("gzip"))).arrayBuffer();
      const [nv, nf] = new Uint32Array(buf, 0, 2), [, axis, centre] = new Float32Array(buf, 8, 3);
      let o = 20;
      const q = new Int16Array(buf.slice(o, o += nv * 6)), shade = new Uint8Array(buf, o, nv); o += nv;
      const nq = new Int8Array(buf, o, nv * 3); o += nv * 3;
      const idx = nv < 65536 ? new Uint16Array(buf.slice(o, o + nf * 2)) : new Uint32Array(buf.slice(o, o + nf * 4));
      const pos = new Float32Array(nv * 3), col = new Float32Array(nv * 3), nor = new Float32Array(nv * 3);
      for (let i = 0; i < nv; i++) {
        // Photo axes (x right, y down, z toward the frame-0 camera) to WebGL (y up), centred on the garment.
        pos[3 * i] = q[3 * i] / 16; pos[3 * i + 1] = -(q[3 * i + 1] / 16 - centre); pos[3 * i + 2] = q[3 * i + 2] / 16;
        nor[3 * i] = nq[3 * i] / 127; nor[3 * i + 1] = -nq[3 * i + 1] / 127; nor[3 * i + 2] = nq[3 * i + 2] / 127;
        col[3 * i] = col[3 * i + 1] = col[3 * i + 2] = shade[i] / 255 * 1.25;
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
      geo.setAttribute("color", new THREE.BufferAttribute(col, 3));
      geo.setIndex(new THREE.BufferAttribute(idx, 1));
      // Flipping y mirrors the triangles, and the mesher does not fix the winding anyway: turn it, with the shipped
      // normals (smoothed at build time, see build_shirt.py write_web), until they face outward.
      let out = 0;
      for (let i = 0; i < nv; i += 7) out += nor[3 * i] * pos[3 * i] + nor[3 * i + 1] * pos[3 * i + 1] + nor[3 * i + 2] * pos[3 * i + 2];
      if (out < 0) for (let i = 0; i < nor.length; i++) nor[i] = -nor[i];
      const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(); let wind = 0;
      for (let t = 0; t < idx.length; t += 21) {
        a.fromArray(pos, 3 * idx[t]); b.fromArray(pos, 3 * idx[t + 1]).sub(a); c.fromArray(pos, 3 * idx[t + 2]).sub(a);
        wind += b.cross(c).dot(new THREE.Vector3().fromArray(nor, 3 * idx[t]));
      }
      if (wind < 0) for (let t = 0; t < idx.length; t += 3) { const k = idx[t + 1]; idx[t + 1] = idx[t + 2]; idx[t + 2] = k; }
      geo.setAttribute("normal", new THREE.BufferAttribute(nor, 3));
      geo.computeBoundingBox(); geo.computeBoundingSphere();
      return { geo, axis, centre };
    })();
    p.catch(() => models.delete(id));
    models.set(id, p);
  }
  return p;
}

// shortcut: the print uniforms are module-wide, so one 3D garment per page; make them per instance if a second view appears.
const ink = {
  uOn: { value: 0 }, uLogo: { value: null as THREE.Texture | null }, uC: { value: new THREE.Vector3() }, uU: { value: new THREE.Vector3() },
  uV: { value: new THREE.Vector3() }, uN: { value: new THREE.Vector3(0, 0, 1) }, uDepth: { value: 40 }, uRough: { value: .55 }, uStitch: { value: 0 },
};
function material(hex: string) {
  const m = new THREE.MeshPhysicalMaterial({ color: hex, vertexColors: true, roughness: .9, sheen: .35, sheenRoughness: .6, sheenColor: new THREE.Color(hex).lerp(new THREE.Color("#ffffff"), .2), side: THREE.DoubleSide });
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, ink);
    sh.vertexShader = "varying vec3 vObj;\nvarying vec3 vObjN;\n" + sh.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\nvObj = position; vObjN = normal;");
    sh.fragmentShader = "varying vec3 vObj;\nvarying vec3 vObjN;\nuniform float uOn, uDepth, uRough, uStitch;\nuniform sampler2D uLogo;\nuniform vec3 uC, uU, uV, uN;\n" + sh.fragmentShader
      .replace("#include <color_fragment>", `float ink = 0.0;
        if (uOn > .5 && gl_FrontFacing) {
          vec3 d = vObj - uC; vec2 st = vec2(dot(d, uU), dot(d, uV)) + .5; float face = dot(normalize(vObjN), uN);
          if (st.x > 0. && st.x < 1. && st.y > 0. && st.y < 1. && abs(dot(d, uN)) < uDepth && face > .15) {
            vec4 L = texture2D(uLogo, st);
            vec3 c = L.rgb;
            if (uStitch > .5) { float t = sin((st.x * 1.6 + st.y) * 140.); c *= .84 + .16 * t * t; }
            ink = L.a * smoothstep(.15, .4, face);
            diffuseColor.rgb = mix(diffuseColor.rgb, c, ink);
          }
        }
        #include <color_fragment>`)
      .replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, uRough, ink);");
  };
  return m;
}

/** Blob shadow under the garment, softer than a shadow map can make it, for the contact with the floor. */
function blob() {
  const c = document.createElement("canvas"); c.width = c.height = 128;
  const x = c.getContext("2d")!, g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, "rgba(0,0,0,.55)"); g.addColorStop(1, "rgba(0,0,0,0)"); x.fillStyle = g; x.fillRect(0, 0, 128, 128);
  return new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false }));
}

export function Garment3D({ id, hex, logo, spot, stitch = false, label, onReady, onFail }: { id: string; hex: string; logo: HTMLImageElement | null; spot: Spot; stitch?: boolean; label: string; onReady?: () => void; onFail?: (why: "webgl" | "model") => void }) {
  const box = useRef<HTMLDivElement>(null);
  const app = useRef<null | { scene: THREE.Scene; camera: THREE.PerspectiveCamera; controls: OrbitControls; mesh: THREE.Mesh | null; mat: THREE.MeshPhysicalMaterial; floor: THREE.Mesh; shadow: THREE.Mesh; model: Model | null; born: number; touched: boolean }>(null);
  const cb = useRef({ onReady, onFail }); cb.current = { onReady, onFail };
  // The model loads after the logo is chosen, so placing reads the latest props, not the ones of the render that started the load.
  const cur = useRef({ logo, spot, stitch }); cur.current = { logo, spot, stitch };

  // One renderer for the life of the studio; it draws only while on screen.
  useEffect(() => {
    const el = box.current; if (!el) return;
    let renderer: THREE.WebGLRenderer;
    try { renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true }); } catch { cb.current.onFail?.("webgl"); return; }
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.outputColorSpace = THREE.SRGBColorSpace;
    // Neutral (Khronos PBR Neutral) keeps the brand blue blue; ACES pushes saturated blues toward violet.
    renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1;
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
    el.appendChild(renderer.domElement); renderer.domElement.style.cssText = "width:100%;height:100%;display:block;touch-action:pan-y";
    const scene = new THREE.Scene(), pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), .04).texture; scene.environmentIntensity = .35;
    const camera = new THREE.PerspectiveCamera(30, 1, .1, 50); camera.position.set(0, .25, 4.4);
    const key = new THREE.DirectionalLight("#fff6e8", 2.6); key.position.set(2.2, 3.6, 3); key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048); key.shadow.radius = 5; key.shadow.bias = -.0004; key.shadow.normalBias = .02;
    Object.assign(key.shadow.camera, { left: -1.8, right: 1.8, top: 1.8, bottom: -1.8, near: .5, far: 12 });
    const rim = new THREE.DirectionalLight("#7d8bff", 1.1); rim.position.set(-3, 1.5, -2.5);
    scene.add(key, rim, new THREE.HemisphereLight("#ffffff", "#1a2240", .45));
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(8, 8).rotateX(-Math.PI / 2), new THREE.ShadowMaterial({ opacity: .32 }));
    floor.receiveShadow = true; const shadow = blob(); scene.add(floor, shadow);
    const controls = new OrbitControls(camera, renderer.domElement);
    Object.assign(controls, { enableDamping: true, enablePan: false, enableZoom: false, minPolarAngle: .7, maxPolarAngle: 1.85, autoRotateSpeed: 1.6 });
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches; controls.autoRotate = !reduce;
    const a: NonNullable<typeof app.current> = { scene, camera, controls, mesh: null, mat: material("#ffffff"), floor, shadow, model: null, born: 0, touched: false }; app.current = a;
    controls.addEventListener("start", () => { a.touched = true; controls.autoRotate = false; });
    const fit = () => { const w = el.clientWidth, h = el.clientHeight; if (!w || !h) return; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); };
    const ro = new ResizeObserver(fit); ro.observe(el); fit();
    let seen = false; const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; renderer.setAnimationLoop(seen ? loop : null); }); io.observe(el);
    function loop(now: number) {
      if (a.mesh) { const t = Math.min(1, (now - a.born) / 700), k = 1 - Math.pow(1 - t, 3); a.mesh.scale.setScalar(PX * (.9 + .1 * k)); (a.mat as THREE.Material).opacity = k; a.mat.transparent = k < 1; }
      controls.update(); renderer.render(scene, camera);
    }
    return () => { io.disconnect(); ro.disconnect(); renderer.setAnimationLoop(null); controls.dispose(); pmrem.dispose(); renderer.dispose(); renderer.domElement.remove(); app.current = null; };
  }, []);

  // Garment: swap the mesh, sit it on the floor.
  useEffect(() => {
    let live = true;
    load(id).then(m => {
      const a = app.current; if (!live || !a) return;
      if (a.mesh) a.scene.remove(a.mesh);
      const mesh = new THREE.Mesh(m.geo, a.mat); mesh.castShadow = true; mesh.receiveShadow = false; mesh.scale.setScalar(PX);
      const bb = m.geo.boundingBox!, foot = bb.min.y * PX - .002;
      a.floor.position.y = a.shadow.position.y = foot + .001; a.shadow.scale.set((bb.max.x - bb.min.x) * PX * 1.1, 1, (bb.max.z - bb.min.z) * PX * 1.6);
      a.scene.add(mesh); a.mesh = mesh; a.model = m; a.born = performance.now(); place(); cb.current.onReady?.();
      // A new garment arrives facing the visitor, so the logo they picked is the first thing they see.
      a.camera.position.set(0, .25, 4.4); a.controls.target.set(0, 0, 0); a.controls.update();
    }).catch(() => { if (live) cb.current.onFail?.("model"); });
    return () => { live = false; };
  }, [id]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { const a = app.current; if (!a) return; a.mat.color.set(hex); a.mat.sheenColor.set(hex).lerp(new THREE.Color("#ffffff"), .2); }, [hex]);

  // Logo: find the cloth under the spot from the front, then print along the cloth's own direction there.
  function place() {
    const a = app.current; if (!a?.mesh || !a.model) return;
    const { logo, spot, stitch } = cur.current;
    if (!logo) { ink.uOn.value = 0; return; }
    const ray = new THREE.Raycaster(new THREE.Vector3(spot.x - a.model.axis, -(spot.y - a.model.centre), 2000), new THREE.Vector3(0, 0, -1));
    a.mesh.updateMatrixWorld(); const inv = a.mesh.matrixWorld.clone();
    ray.ray.applyMatrix4(inv); ray.ray.direction.normalize();
    const hit = ray.intersectObject(a.mesh, false).find(h => h.face && h.face.normal.clone().transformDirection(a.mesh!.matrixWorld).z > 0);
    if (!hit?.face) { ink.uOn.value = 0; return; }
    const p = a.mesh.worldToLocal(hit.point.clone()), nrm = new THREE.Vector3(), nA = a.model.geo.getAttribute("normal");
    for (const i of [hit.face.a, hit.face.b, hit.face.c]) nrm.add(new THREE.Vector3().fromBufferAttribute(nA, i));
    nrm.normalize();
    const r = (logo.naturalWidth || 1) / (logo.naturalHeight || 1), // an SVG without a size reports 0
      w = r >= 1 ? spot.s : spot.s * r, h = r >= 1 ? spot.s / r : spot.s;
    const u = new THREE.Vector3(0, 1, 0).cross(nrm).normalize(), v = nrm.clone().cross(u).normalize();
    const tex = new THREE.Texture(logo); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8; tex.needsUpdate = true;
    ink.uLogo.value?.dispose(); ink.uLogo.value = tex;
    ink.uC.value.copy(p); ink.uN.value.copy(nrm); ink.uU.value.copy(u.multiplyScalar(1 / w)); ink.uV.value.copy(v.multiplyScalar(1 / h));
    ink.uOn.value = 1; ink.uStitch.value = stitch ? 1 : 0; ink.uRough.value = stitch ? .7 : .5;
  }
  useEffect(place, [logo, spot, stitch]); // eslint-disable-line react-hooks/exhaustive-deps

  return <div ref={box} role="img" aria-label={label} className="size-full cursor-grab active:cursor-grabbing" />;
}
