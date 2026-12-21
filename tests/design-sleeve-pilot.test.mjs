import assert from "node:assert/strict";
import {test} from "node:test";
import {configuration,validateConfiguration,withPilotAreas} from "../packages/domain/design/model.ts";
import {collarQuads,sleevePrintPoint} from "../packages/domain/design/rig.js";

// Polo pilot (owner request 2026-12-21): sleeve prints with rotation and collar/cuff colours.
const id=n=>`00000000-0000-4000-8000-00000000000${n}`;
const base={product_id:id(1),product_version_id:id(2),version:1,name:"Polo",style:"polo",colors:["White","Black","Navy"],materials:["Cotton"],sizes:["M","L"],
  methods:[{id:"m",name:"Screen",compatible_materials:["Cotton"],incompatible_materials:null,sides:["Front","Back"]}],
  areas:["M","L"].flatMap(size=>["Front","Back"].map(side=>({size,side,width_mm:300,height_mm:400,origin_x_mm:0,origin_y_mm:0}))),templates:[]};
const sleeve=(extra={})=>({asset_id:id(3),side:"LeftSleeve",x_mm:155,y_mm:70,width_mm:50,height_mm:30,processing_method:"Original",...extra});
const draft=(extra={})=>({color:"White",material:"Cotton",print_method:"m",placements:[sleeve()],...extra});

test("sleeve prints are parsed with rotation, and rotation stays sleeve-only",()=>{
  assert.equal(configuration(draft({placements:[sleeve({rotation_deg:20})]})).placements[0].rotation_deg,20);
  assert.throws(()=>configuration(draft({placements:[sleeve({side:"Front",rotation_deg:20})]})),/sleeves only/);
  assert.throws(()=>configuration(draft({trims:{collar:"Navy",hem:"Black"}})),/Unexpected/);
});
test("polo gets pilot sleeve areas; turned artwork must stay inside; other styles have none",()=>{
  const polo=withPilotAreas(base);
  assert.equal(polo.areas.filter(a=>a.side==="RightSleeve").length,2);
  validateConfiguration(draft({placements:[sleeve({rotation_deg:45})],trims:{collar:"Navy",cuffs:"Black"}}),polo,["M","L"]);
  validateConfiguration(draft({placements:[sleeve({x_mm:105,y_mm:115,width_mm:140,height_mm:60,rotation_deg:25})]}),polo,["M"]);
  assert.throws(()=>validateConfiguration(draft({placements:[sleeve({x_mm:0,y_mm:0,width_mm:90,height_mm:60,rotation_deg:30})]}),polo),{code:"OUTSIDE_PRINT_AREA"});
  assert.throws(()=>validateConfiguration(draft({trims:{collar:"Red"}}),polo),/part colour/);
  const tee=withPilotAreas({...base,style:"tee_crew_short"});
  assert.throws(()=>validateConfiguration(draft(),tee),/no sleeve print area/);
  assert.throws(()=>validateConfiguration(draft({placements:[],trims:{collar:"Navy"}}),tee),/part colour/);
});
test("the rig shows a sleeve print toward the camera on its own side only, and draws a collar",()=>{
  const rig={sleeve:{shoulder:[170,175,-35],cuff:[222,337,-17],r0:82,r1:50,print_top_mm:40},collar:{cz:20,bottom:{ax:85,az:85,y_back:80,y_front:150},top:{ax:70,az:70,y_back:45,y_front:85}}};
  // 90° shows the wearer's right side, 270° the left.
  assert.ok(sleevePrintPoint(rig,"right",0,40,.6,90).facing>.5);
  assert.ok(sleevePrintPoint(rig,"right",0,40,.6,270).facing<0);
  assert.ok(sleevePrintPoint(rig,"left",0,40,.6,270).facing>.5);
  for(const a of [0,90,180,270])assert.ok(collarQuads(rig,a,{axis:360}).length>5);
});
