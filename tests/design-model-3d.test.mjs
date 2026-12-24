import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync,existsSync} from "node:fs";
import {gunzipSync} from "node:zlib";
import {flatAlignment,modelProjection,projectY,unprojectY} from "../apps/storefront/src/lib/design-preview/flat-alignment.ts";

// A style's 3D model spec (public/design-templates/<folder>/model.json) drives where prints land on the model.
const dir=new URL("../apps/storefront/public/design-templates/polo-spin-v1/",import.meta.url);
test("polo 3D model spec has the model file and an orthonormal frame for every print side",()=>{
  const spec=JSON.parse(readFileSync(new URL("model.json",dir),"utf8"));
  assert.ok(existsSync(new URL(spec.model,dir)),"model file is served next to model.json");
  assert.ok(spec.mm_per_unit>100);
  const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),len=a=>Math.sqrt(dot(a,a));
  for(const side of ["front","back","leftsleeve","rightsleeve"]){const a=spec.areas[side];assert.ok(a,side);
    for(const k of ["u","v","dir"])assert.ok(Math.abs(len(a[k])-1)<0.01,`${side}.${k} is a unit vector`);
    assert.ok(Math.abs(dot(a.u,a.v))<0.05&&Math.abs(dot(a.u,a.dir))<0.05&&Math.abs(dot(a.v,a.dir))<0.05,`${side} axes are perpendicular`);}
  // sleeves mirror each other and are pressed inward from their own side
  assert.ok(spec.areas.leftsleeve.dir[0]<0&&spec.areas.rightsleeve.dir[0]>0);
  assert.deepEqual(spec.parts,{collar:["collar"],cuffs:["cuff_left","cuff_right"]});
});

const frontOnly = ["apron-spin-v1", "cap-baseball-spin-v1"];
for (const folder of [
  "tee-spin-v1", "shirt-short-spin-v1", "sport-top-spin-v1", "shirt-office-spin-v1",
  "jacket-single-spin-v1", "jacket-windbreaker-spin-v1", "polo-band-spin-v1",
  "ppe-top-spin-v1", "ppe-vest-spin-v1", ...frontOnly,
])
test(`${folder} 3D model declares the expected print faces on the body mesh`, () => {
  const dir = new URL(`../apps/storefront/public/design-templates/${folder}/`, import.meta.url);
  const spec = JSON.parse(readFileSync(new URL("model.json", dir), "utf8"));
  const glb = readFileSync(new URL(spec.model, dir));
  assert.equal(glb.toString("ascii", 0, 4), "glTF");
  const document = JSON.parse(glb.toString("utf8", 20, 20 + glb.readUInt32LE(12)));
  assert.ok(document.nodes.some(node => node.name === "body" && Number.isInteger(node.mesh)));
  assert.ok(Number.isFinite(spec.mm_per_unit) && spec.mm_per_unit > 0);
  assert.deepEqual(Object.keys(spec.areas).sort(), frontOnly.includes(folder) ? ["front"] : ["back", "front"]);
  assert.deepEqual(spec.areas.front.dir, [0, 0, -1]);
  if (spec.areas.back) assert.deepEqual(spec.areas.back.dir, [0, 0, 1]);
});

test("polo uses the selected Flat photo frame to align a front print on the 3D garment", () => {
  const spec = JSON.parse(readFileSync(new URL("model.json", dir), "utf8"));
  const front = {
    asset_id: "b74f56af-6d06-43b8-ac2a-5666020466c7",
    frame: { origin: [.3495, .1991], u: [.3201, 0], v: [0, .4268] },
  };
  const flat = flatAlignment({ front }).front;
  const marks = spec.areas.front.landmarks;
  const model = modelProjection(flat, marks);
  const x = 140, y = 125;
  assert.ok(Math.abs((model.x+x*model.dx-marks[0])/(marks[1]-marks[0])-(flat.x+x*flat.dx))<1e-9);
  const placket=(flat.placket-flat.y)/flat.dy;
  assert.ok(Math.abs(projectY(model,placket)-marks[4])<1e-9);
  for(const mm of [y,placket,placket+100])assert.ok(Math.abs(unprojectY(model,projectY(model,mm))-mm)<1e-9);
  assert.deepEqual(flatAlignment({front:{...front,asset_id:"missing"}}),{});
});

test("S22 work shirt keeps 70 mm chest prints clear of the collar and above both pockets", () => {
  const spec = JSON.parse(readFileSync(new URL("../ppe-top-spin-v1/model.json", dir), "utf8"));
  const front = {
    asset_id: "0d289598-3d7e-4458-a1d3-0e578d3a8dd0",
    frame: { origin: [.3506, .2362], u: [.313, 0], v: [0, .4173] },
  };
  const flat = flatAlignment({front}).front;
  assert.ok(flat && spec.areas.front.landmarks);
  const p = modelProjection(flat, spec.areas.front.landmarks);
  // On the 720px front view the collar ends at x=282/442 and pockets start at y=226.
  const half = 35 * Math.sqrt(p.dx * p.dy);
  const y = projectY(p, 15 + 35);
  assert.ok((p.x + 145 * p.dx - half) * 720 > 442);
  assert.ok((p.x - 145 * p.dx + half) * 720 < 282);
  assert.ok(y * 720 > 152 && (y + half) * 720 < 226);
  for (const mm of [15, 105, 500]) assert.ok(Math.abs(unprojectY(p, projectY(p, mm)) - mm) < 1e-9);
});

test("homepage tee model file is complete: every triangle points at an existing vertex", () => {
  const file = gunzipSync(readFileSync(new URL("../apps/storefront/public/garments-3d/tee-model.bin", import.meta.url)));
  const vertices = file.readUInt32LE(0), indices = file.readUInt32LE(4), start = 20 + vertices * 10;
  assert.ok(vertices < 65536 && indices % 3 === 0);
  assert.equal(file.length, start + indices * 2);
  let top = 0;
  for (let i = 0; i < indices; i++) top = Math.max(top, file.readUInt16LE(start + i * 2));
  assert.equal(top, vertices - 1);
  assert.ok(existsSync(new URL("../apps/storefront/public/garments-3d/tee-model-white.webp", import.meta.url)));
});
