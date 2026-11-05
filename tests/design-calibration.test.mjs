import test from "node:test";
import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {readFileSync} from "node:fs";
import {poloCalibration as p,previewSupport,calibratedRules} from "../packages/domain/design/calibration.ts";
import {safeReturnTo} from "../packages/auth/src/security.ts";
const c={color:"Navy",material:"100% cotton"};
test("photographic recipes never cross product, version, colour or fabric boundaries",()=>{
  assert.equal(previewSupport(p.product_id,p.product_version_id,c).colour,"#263442");
  for(const [product,version,config] of [[crypto.randomUUID(),p.product_version_id,c],[p.product_id,crypto.randomUUID(),c],[p.product_id,p.product_version_id,{...c,color:"Forest"}],[p.product_id,p.product_version_id,{...c,material:"65/35 cotton-polyester"}]]){
    const support=previewSupport(product,version,config);assert.ok(support.reason);assert.equal(support.colour,undefined);
  }
});
test("physical/photo mapping requires matching front and back surface and origins",()=>{
  const sides=["Front","Back"],r={product_id:p.product_id,product_version_id:p.product_version_id,templates:sides.map(side=>({side,surface:{width_mm:300,height_mm:400}})),areas:sides.map(side=>({side,width_mm:300,height_mm:400,origin_x_mm:0,origin_y_mm:0}))};
  assert.equal(calibratedRules(r),true);
  for(const changed of [{...r,templates:r.templates.slice(0,1)},{...r,areas:[{...r.areas[0],origin_x_mm:5},r.areas[1]]},{...r,areas:[{...r.areas[0],width_mm:299},r.areas[1]]}])assert.equal(calibratedRules(changed),false);
});
test("S22 and S23 mode survives safe authentication navigation without arbitrary modes",()=>{
  for(const mode of ["design","mockups","try-on"]){const url=`/designs/new?product_id=${p.product_id}&mode=${mode}`;assert.equal(safeReturnTo(url,"Customer"),url);}
  for(const suffix of ["&mode=external","&mode=mockups&mode=try-on"]){assert.equal(safeReturnTo(`/designs/new?product_id=${p.product_id}${suffix}`,"Customer"),"/catalog");}
});
test("approved photographic sheets retain their original Git blob content",()=>{
  for(const [name,hash] of [["polo-views.png","47b62298db51aef817c06a7fc61149b02976f9ae"],["people.png","3fc92ada45bd4f1b27bd86589940e62e6c713771"]]){
    const bytes=readFileSync(new URL(`../apps/storefront/public/design-templates/polo-demo-v1/${name}`,import.meta.url));
    assert.equal(createHash("sha1").update(`blob ${bytes.length}\0`).update(bytes).digest("hex"),hash);
  }
});
