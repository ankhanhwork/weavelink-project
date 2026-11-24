import test from "node:test";
import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {readFileSync} from "node:fs";
import {previewSupport,calibratedRules} from "../packages/domain/design/calibration.ts";
import {safeReturnTo} from "../packages/auth/src/security.ts";
const c={color:"Navy",material:"100% cotton"};
const frame={origin:[.36,.26],u:[.28,0],v:[0,.373]};
const photos=[{material:"100% cotton",color:"Navy",side:"Front",asset_id:"a",frame},{material:"100% cotton",color:"Navy",side:"Back",asset_id:"b",frame},{material:"65/35 cotton-polyester",color:"White",side:"Front",asset_id:"c",frame}];
test("photographic recipes follow the calibrated photo of the chosen material and colour",()=>{
  const navy=previewSupport(photos,c);assert.equal(navy.colour,"#263442");assert.equal(navy.photos.front.asset_id,"a");assert.equal(navy.photos.back.asset_id,"b");
  assert.equal(previewSupport(photos,{color:"White",material:"65/35 cotton-polyester"}).photos.back,undefined);
  for(const [list,config] of [[[],c],[undefined,c],[photos,{...c,color:"Forest"}],[photos,{...c,material:"Polyester chống nhăn"}]]){
    const support=previewSupport(list,config);assert.ok(support.reason);assert.equal(support.colour,undefined);
  }
});
test("physical/photo mapping requires calibrated photos and matching front and back surfaces",()=>{
  const sides=["Front","Back"],r={photos,templates:sides.map(side=>({side,surface:{width_mm:300,height_mm:400}})),areas:sides.map(side=>({side,width_mm:300,height_mm:400,origin_x_mm:0,origin_y_mm:0}))};
  assert.equal(calibratedRules(r),true);
  for(const changed of [{...r,photos:[]},{...r,templates:r.templates.slice(0,1)},{...r,areas:[{...r.areas[0],origin_x_mm:5},r.areas[1]]},{...r,areas:[{...r.areas[0],width_mm:299},r.areas[1]]}])assert.equal(calibratedRules(changed),false);
});
test("S22 and S23 mode survives safe authentication navigation without arbitrary modes",()=>{
  for(const mode of ["design","mockups","try-on"]){const url=`/designs/new?product_id=35f37346-e794-57d5-b077-84d35fa8d11f&mode=${mode}`;assert.equal(safeReturnTo(url,"Customer"),url);}
  for(const suffix of ["&mode=external","&mode=mockups&mode=try-on"]){assert.equal(safeReturnTo(`/designs/new?product_id=35f37346-e794-57d5-b077-84d35fa8d11f${suffix}`,"Customer"),"/catalog");}
});
test("approved photographic sheets retain their original Git blob content",()=>{
  for(const [name,hash] of [["polo-views.png","47b62298db51aef817c06a7fc61149b02976f9ae"],["people.png","3fc92ada45bd4f1b27bd86589940e62e6c713771"]]){
    const bytes=readFileSync(new URL(`../apps/storefront/public/design-templates/polo-demo-v1/${name}`,import.meta.url));
    assert.equal(createHash("sha1").update(`blob ${bytes.length}\0`).update(bytes).digest("hex"),hash);
  }
});
