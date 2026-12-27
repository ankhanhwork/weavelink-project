import {test} from "node:test";
import {readFileSync} from "node:fs";
import assert from "node:assert/strict";
import {region,regionProblem} from "../packages/domain/design/shapes.ts";
import {printRegion,recentre,validateConfiguration} from "../packages/domain/design/model.ts";
import {productInput} from "../apps/staff/src/lib/product-input.ts";
const logo=(x,y,w=60,h=60)=>({x_mm:x,y_mm:y,width_mm:w,height_mm:h});
// A 200 mm wide body (centre-relative -100..100) with a 20 mm placket down the middle, in a 300×400 mm area.
const shapes=[{side:"Front",mode:"allow",label:"Body",points:[[-100,0],[100,0],[100,400],[-100,400]]},{side:"Front",mode:"block",label:"Placket",points:[[-10,0],[10,0],[10,100],[-10,100]]}];
test("S19 ignores historical allow shapes and rejects any contact with no-print zones",()=>{
  const r=region(shapes,"polo","Front",300,400);
  assert.equal(regionProblem(logo(60,150),r),null,"inside the body");
  assert.equal(regionProblem(logo(0,150),r),null,"outside the former allow shape");
  assert.deepEqual(regionProblem(logo(120,20),r),{blocked:"Placket"});
  assert.deepEqual(regionProblem(logo(160,20,60,60),r),{blocked:"Placket"});
  assert.deepEqual(regionProblem(logo(60,20,180,10),r),{blocked:"Placket"},"a wide thin logo cannot straddle a narrow zone");
});
test("a side without drawn shapes keeps the style's built-in zones; drawn shapes replace them",()=>{
  assert.equal(region(shapes,"shirt_office","Back",300,400).block.length,0);
  assert.equal(region([],"shirt_office","Front",406,508).block[0].label,"Button placket");
  assert.equal(region(shapes,"shirt_office","Front",300,400).block[0].label,"Placket");
});
test("design validation reports the drawn shape rules",()=>{
  const method=crypto.randomUUID(),p={asset_id:crypto.randomUUID(),side:"Front",processing_method:"Original",...logo(0,150)};
  const rules={product_id:crypto.randomUUID(),product_version_id:crypto.randomUUID(),version:1,name:"Synthetic",colors:["Black"],materials:["Cotton"],methods:[{id:method,name:"Direct print",compatible_materials:["Cotton"],incompatible_materials:[],sides:["Front"]}],sizes:["M"],areas:[{size:"M",side:"Front",width_mm:300,height_mm:400,origin_x_mm:0,origin_y_mm:0}],templates:[],shapes};
  const c={color:"Black",material:"Cotton",print_method:method,placements:[p]};
  validateConfiguration(c,rules);
  assert.throws(()=>validateConfiguration({...c,placements:[{...p,x_mm:120,y_mm:20}]},rules),{code:"NO_PRINT_ZONE"});
  validateConfiguration({...c,placements:[{...p,x_mm:60}]},rules);
  const sizes={...rules,sizes:["M","S"],areas:[...rules.areas,{...rules.areas[0],size:"S",width_mm:250}]};
  validateConfiguration(c,sizes,["M"]);
  assert.throws(()=>validateConfiguration(c,sizes,["M","S"]),{code:"OUTSIDE_PRINT_AREA"});
});
test("Staff input accepts drawn shapes only for a side with a print area and rejects malformed points",()=>{
  const template={id:crypto.randomUUID(),side:"Front",width:300,height:400};
  const base={name:"Synthetic",sku:"SYN-1",category:"",branch:"",sub_type:"",description:"",keywords:"",base_unit_price_vnd:0,min_order_quantity:10,max_units_per_order:100,sizes:["M"],colors:[],materials:[],tiers:[],options:[],image_asset_ids:[],template_ids:[template.id],areas:[{size_label:"M",side:"Front",width_mm:300,height_mm:400,origin_x_mm:0,origin_y_mm:0}]};
  const allowed={categories:[],sizes:["M"],colors:[],materials:[],methods:[],templates:[template]};
  assert.deepEqual(productInput({...base,shapes:[{...shapes[0],points:[[-100.4,0],[100,0],[100,400]]}]},allowed).shapes[0].points[0],[-100,0]);
  assert.deepEqual(productInput(base,allowed).shapes,[]);
  for(const bad of [{...shapes[0],side:"Back"},{...shapes[0],points:[[0,0],[1,1]]},{...shapes[0],points:[[0,0],[1,1],[2,"x"]]},{...shapes[0],mode:"maybe"},{...shapes[0],extra:1}])
    assert.throws(()=>productInput({...base,shapes:[bad]},allowed),{code:"INVALID_PRODUCT"});
});
test("a versioned print boundary keeps artwork on the garment; earlier versions keep their own limits",()=>{
  const boundary={side:"Front",mode:"allow",label:"Print boundary",points:[[-100,0],[100,0],[150,100],[150,400],[-150,400],[-150,100]]};
  const area={side:"Front",width_mm:300,height_mm:400},rules={style:"polo",shapes:[boundary,shapes[1]]};
  const r=printRegion(rules,area);
  assert.deepEqual(r.outline[0],[50,0]);
  assert.equal(regionProblem(logo(100,335),r),null,"close to the hem");
  assert.notEqual(regionProblem(logo(0,0),r),null,"off the shoulder");
  assert.equal(r.block[0].label,"Placket");
  assert.notDeepEqual(printRegion({style:"polo",shapes},area).outline,r.outline);
  assert.equal(printRegion({style:"shirt_office",shapes},area).outline,undefined);
});
test("the hem migration only holds boundaries and zones that fit their print areas",()=>{
  const sql=readFileSync(new URL("../supabase/migrations/20261222231000_print_area_to_hem.sql",import.meta.url),"utf8");
  const rows=[...sql.matchAll(/^ {2}\('(WL-[A-Z0-9-]+)','(\[.*?\])','(\[.*?\])','(\[[\s\S]*?\}\])'\)/gm)];
  assert.equal(rows.length,12);
  for(const [,sku,,areas,drawn] of rows){
    const list=JSON.parse(drawn);
    for(const [side,width,height] of JSON.parse(areas)){
      const own=list.filter(s=>s.side===side),outline=own.filter(s=>s.mode==="allow");
      assert.deepEqual(outline.map(s=>s.label),["Print boundary"],`${sku} ${side}`);
      for(const s of own){assert.ok(s.label.length<=60&&s.points.length>=3&&s.points.length<=200);for(const [x,y] of s.points)assert.ok(Math.abs(x)<=width/2+1&&y>=-1&&y<=height+1,`${sku} ${side} ${s.label} ${x},${y}`);}
      // A 60 mm chest logo (30 mm on the cap) still has somewhere to go.
      const size=sku.includes("CAP")?30:60,r=printRegion({style:"",shapes:list},{side,width_mm:width,height_mm:height});
      let free=false;for(let y=0;y+size<=height&&!free;y+=10)for(let x=0;x+size<=width&&!free;x+=10)free=!regionProblem({x_mm:x,y_mm:y,width_mm:size,height_mm:size},r);
      assert.ok(free,`${sku} ${side} has no free spot`);
    }
  }
});
test("work shirt pockets follow the selected photo and the saved checkout geometry",()=>{
  const sql=readFileSync(new URL("../supabase/migrations/20261222231000_print_area_to_hem.sql",import.meta.url),"utf8");
  const shapes=JSON.parse(sql.match(/\('WL-WORK-104','.*?','.*?','(\[[\s\S]*?\}\])'\)/)[1]);
  const outlines=JSON.parse(readFileSync(new URL("../packages/domain/design/work-shirt-pockets.json",import.meta.url),"utf8"));
  const photos=Object.keys(outlines).map((asset_id,i)=>({asset_id,side:"Front",material:"Fabric "+Math.floor(i/3),color:["Black","Navy","White"][i%3]}));
  assert.equal(photos.length,12);
  const area={side:"Front",size:"M",width_mm:420,height_mm:588};
  const rules={style:"ppe_top",shapes,photos,areas:[area],colors:["Black","Navy","White"],materials:photos.map(p=>p.material),methods:[{id:"test",compatible_materials:photos.map(p=>p.material),sides:["Front"]}]};
  const original=structuredClone(shapes);
  for(const {color,material,asset_id} of photos){
    const draft={color,material,print_method:"test",placements:[]};
    const saved=validateConfiguration(draft,rules);
    assert.deepEqual(saved.shapes.filter(s=>s.label==="Chest pocket").map(s=>s.points),outlines[asset_id]);
    const [buttons,left,right]=printRegion(saved,area).block;
    assert.deepEqual(buttons,printRegion(rules,area).block[0]);
    for(const pocket of [left,right]){
      const top=Math.min(...pocket.points.map(p=>p[1])),x=pocket.points[0][0]+35;
      assert.ok(top>102&&pocket.points.length>4);
      const at=y=>({...draft,placements:[{side:"Front",...logo(x,y,30,30)}]});
      validateConfiguration(at(top-31),rules);
      assert.throws(()=>validateConfiguration(at(top-30),rules),{code:"NO_PRINT_ZONE"});
      assert.deepEqual(regionProblem(logo(x,top,30,30),printRegion(saved,area)),{blocked:"Chest pocket"});
    }
  }
  assert.deepEqual(shapes,original);
  const draft={...photos[0],print_method:"test",placements:[]};
  const custom=shapes.map(s=>s.label==="Chest pocket"?{...s,points:[[30,100],[100,100],[100,200]]}:s);
  for(const other of [{...rules,photos:[]},{...rules,shapes:custom}]){
    assert.deepEqual(validateConfiguration(draft,other).shapes,other.shapes.filter(s=>s.mode==="block"));
  }
});
test("every calibrated polo photo has its own collar and cuff mask",()=>{
  const {size,photos}=JSON.parse(readFileSync(new URL("../apps/storefront/src/lib/design-preview/polo-flat-trims.json",import.meta.url),"utf8"));
  assert.equal(Object.keys(photos).length,30); // 18 flat photos and 12 model photos
  for(const m of Object.values(photos)){assert.equal(m.cuffs.length,2);assert.ok(m.collar.length);for(const p of [...m.collar,...m.cuffs].flat())assert.ok(p.every(v=>v>=0&&v<=size));}
});

test("artwork saved on an older product version keeps its place on a wider print area",()=>{
  const at=(side,x_mm)=>({asset_id:side,side,x_mm,y_mm:10,width_mm:100,height_mm:50});
  const moved=recentre([at("Front",170),at("Back",0),at("LeftSleeve",30)],[{side:"Front",width_mm:440},{side:"Back",width_mm:510}],[{side:"Front",width_mm:480},{side:"Back",width_mm:456},{side:"LeftSleeve",width_mm:360}]);
  assert.deepEqual(moved.map(p=>p.x_mm),[190,-27,30]);
});
