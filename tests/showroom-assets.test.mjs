import test from "node:test";
import assert from "node:assert/strict";
import {existsSync,readFileSync} from "node:fs";
import {spinFor} from "../apps/storefront/src/lib/spin-sets.ts";

test("every garment type has its showroom cut-outs and crop in all three colours",()=>{
  const crops=JSON.parse(readFileSync("apps/storefront/src/lib/showroom-crops.json","utf8"));
  for(const style of ["tee_crew_short","polo","polo_band","shirt_office","shirt_long","jacket_single","shirt_short","jacket_windbreaker","ppe_top","ppe_vest","sport_top","cap_baseball","apron"])for(const colour of ["White","Navy","Black"]){
    const set=spinFor(style,colour);assert.ok(crops[set],`${style} ${colour} crop`);
    for(const view of ["front","side"])assert.ok(existsSync(`apps/storefront/public/images/showroom/${set.replace("-spin-v1/","-")}-${view}.webp`),`${style} ${colour} ${view}`);
    assert.ok(crops[set][5]>crops[set][4],`${style} ${colour} edge-on width`);
  }
  assert.equal(spinFor("polo","Red"),null);
});
