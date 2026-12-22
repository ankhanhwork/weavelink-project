import assert from "node:assert/strict";
import {createRequire} from "node:module";
import {test} from "node:test";
import {printProblem,printQuantityWarning} from "../packages/domain/catalog/print-rules.ts";
import {validateConfiguration} from "../packages/domain/design/model.ts";
import {readCatalog} from "../apps/storefront/src/lib/catalog-query.ts";
const require=createRequire(new URL("../packages/auth/package.json",import.meta.url)),{Pool}=require("pg");
process.env.DATABASE_URL="postgresql://weavelink_web:synthetic@db.example.invalid/postgres";

const rule=(code,extra={})=>({id:code,name:code,code,min_cotton_pct:null,min_polyester_pct:null,light_only:false,max_colors:null,gradient_support:false,recommended_min_qty:null,recommended_max_qty:null,...extra});
const dtg=rule("dtg",{min_cotton_pct:80,gradient_support:true}),screen=rule("screen_print",{max_colors:4,recommended_min_qty:50}),sub=rule("sublimation",{min_polyester_pct:65,light_only:true,gradient_support:true});
const cotton={label:"100% cotton",cotton_pct:100,polyester_pct:0},cvc={label:"65/35 cotton-polyester",cotton_pct:65,polyester_pct:35},poly={label:"Polyester chống nhăn",cotton_pct:0,polyester_pct:100};

test("MFG-04 5.6.4: the four print conditions — fabric rules, overrides, light colours and artwork limits",()=>{
  assert.equal(printProblem(dtg,cotton,false),null);
  assert.match(printProblem(dtg,cvc,false),/at least 80% cotton/);
  assert.match(printProblem(dtg,{label:"Kate",cotton_pct:null,polyester_pct:null},true),/no confirmed composition/);
  assert.equal(printProblem(sub,poly,true),null);
  assert.match(printProblem(sub,poly,false),/light colours/);
  assert.match(printProblem(sub,poly,false,undefined,undefined,{lang:"vi"}),/chỉ dùng được trên vải màu sáng/);
  assert.match(printProblem(dtg,poly,true,undefined,undefined,{lang:"vi"}),/80% cotton.*Polyester chống nhăn có 0% cotton/);
  assert.match(printProblem(dtg,poly,true,[{material:poly.label,method_id:dtg.id,allowed:false,reason:"Sample rule"}],undefined,{fabricLabel:"Wrinkle-resistant polyester"}),/Wrinkle-resistant polyester: Sample rule/);
  assert.match(printProblem(screen,cotton,true,[],{colors:6}),/at most 4 colours/);
  assert.match(printProblem(screen,cotton,true,[],{gradient:true}),/gradients/);
  assert.match(printProblem(dtg,cotton,true,[{material:"100% cotton",method_id:"dtg",allowed:false,reason:"Vải quá dày"}]),/Vải quá dày/);
  assert.equal(printProblem(dtg,cvc,true,[{material:cvc.label,method_id:"dtg",allowed:true,reason:"Dony đã thử"}]),null);
  assert.match(printQuantityWarning(screen,20),/from about 50/);assert.equal(printQuantityWarning(screen,80),null);
});

test("MFG-04 5.6.3–5.6.4: a saved design needs a colour of its fabric and a print method that passes the rules",()=>{
  const rules={product_id:"p",product_version_id:"v",version:2,name:"Polo",colors:["White","Navy","Yellow"],materials:[cotton.label,poly.label],sizes:["M"],templates:[],
    areas:[{size:"M",side:"Front",width_mm:300,height_mm:400,origin_x_mm:0,origin_y_mm:0}],
    methods:[{...dtg,id:"m-dtg",compatible_materials:null,incompatible_materials:null,sides:["Front"]},{...sub,id:"m-sub",compatible_materials:null,incompatible_materials:null,sides:["Front"]}],
    fabrics:[cotton,poly],material_colors:{[cotton.label]:["White","Navy"],[poly.label]:["White","Navy","Yellow"]},light_colors:["White","Yellow"],overrides:[]};
  const config=(extra)=>({color:"White",material:cotton.label,print_method:"m-dtg",placements:[],...extra});
  validateConfiguration(config(),rules);
  assert.throws(()=>validateConfiguration(config({color:"Yellow"}),rules),e=>e.code==="COLOUR_NOT_ON_FABRIC");
  assert.throws(()=>validateConfiguration(config({material:poly.label}),rules),e=>e.code==="INCOMPATIBLE_PRINT_METHOD"&&/80% cotton/.test(e.message));
  validateConfiguration(config({material:poly.label,color:"Yellow",print_method:"m-sub"}),rules);
  assert.throws(()=>validateConfiguration(config({material:poly.label,color:"Navy",print_method:"m-sub"}),rules),e=>/light colours/.test(e.message));
});

const tree=[{code:"cat01",parent_code:null,name_vi:"Áo thun & Polo",name_en:"T-shirts & Polos",sort_order:1},{code:"polo",parent_code:"cat01",name_vi:"Áo polo",name_en:"Polo",sort_order:4},
  {code:"cat06",parent_code:null,name_vi:"Đồng phục bảo hộ",name_en:"Protective",sort_order:4},{code:"ppe_top",parent_code:"cat06",name_vi:"Áo bảo hộ",name_en:"Protective top",sort_order:1}];
const industries=[{code:"restaurant",name_vi:"Đồng phục nhà hàng",name_en:"Restaurant"},{code:"worker",name_vi:"Đồng phục công nhân",name_en:"Factory worker"}];
const row=(id,extra)=>({product_id:id,sku:`SKU-${id}`,name:"Áo polo",image_id:null,category:"Polo",keywords:"",base_unit_price_vnd:"100000",surcharges:["15000"],sizes:["M","XL"],colors:["White"],materials:["65/35 cotton-polyester"],
  subcategory_code:"polo",subcategory:"Áo polo",category_code:"cat01",audience:"unisex",styles:["Cổ bẻ"],industries:["Đồng phục nhà hàng"],industry_codes:["restaurant"],print_codes:["dtg"],...extra});
function database(t,rows){t.mock.method(Pool.prototype,"connect",async()=>({async query(sql){return {rows:sql.includes("select p.product_id")?rows:sql.includes("catalog_categories c")?tree:sql.includes("from app_private.industries")?industries:[]};},release(){}}));}

test("MFG-04 5.6.1/5.6.6: category tree, industry filter, ignored words and price-from",async t=>{
  const rows=[row("1"),row("2",{name:"Áo bảo hộ",category:"Bảo hộ",subcategory_code:"ppe_top",subcategory:"Áo bảo hộ",category_code:"cat06",industries:["Đồng phục công nhân"],industry_codes:["worker"],styles:["Tay dài"],print_codes:["embroidery"]})];
  database(t,rows);
  const all=await readCatalog(new URLSearchParams());
  assert.deepEqual(all.tree.map(c=>[c.code,c.count]),[["cat01",1],["polo",1],["cat06",1],["ppe_top",1]]);
  assert.deepEqual(all.industries.map(i=>i.code),["restaurant","worker"]);
  assert.equal(all.products.find(p=>p.product_id==="1").price_from,115000);
  database(t,rows);assert.deepEqual((await readCatalog(new URLSearchParams("cat=cat06"))).products.map(p=>p.product_id),["2"]);
  database(t,rows);assert.deepEqual((await readCatalog(new URLSearchParams("industry=restaurant"))).products.map(p=>p.product_id),["1"]);
  database(t,rows);assert.deepEqual((await readCatalog(new URLSearchParams("print=embroidery"))).products.map(p=>p.product_id),["2"]);
  database(t,rows);const women=await readCatalog(new URLSearchParams("q=%C3%A1o+polo+n%E1%BB%AF"));
  // Unisex garments answer a women's search through the audience field; an unknown adjective is reported, not matched.
  assert.deepEqual(women.products.map(p=>p.product_id),["1"]);assert.deepEqual(women.ignored_terms,[]);
  database(t,rows);const nice=await readCatalog(new URLSearchParams("q=polo+dep"));assert.deepEqual(nice.products.map(p=>p.product_id),["1"]);assert.deepEqual(nice.ignored_terms,["dep"]);
  database(t,rows);assert.deepEqual((await readCatalog(new URLSearchParams("q=polo+xl"))).products.map(p=>p.product_id),["1"]);
  database(t,rows);assert.deepEqual((await readCatalog(new URLSearchParams("q=nha+hang"))).products.map(p=>p.product_id),["1"]);
  database(t,rows);await assert.rejects(readCatalog(new URLSearchParams("sub=cap_bucket")),e=>e.status===422);
  await assert.rejects(readCatalog(new URLSearchParams("cat=Bad-Code")),e=>e.status===422);
});

test("MFG-04 5.6.6: advisory reads industry, season and priorities, then ranks by industry and fabric scores",async()=>{
  const {extractIntent,rankByIntent}=await import("../apps/storefront/src/lib/product-search.ts");
  const intent=extractIntent("Polo cho nhân viên nhà hàng, bếp nóng, giặt hằng ngày",["Đồng phục nhà hàng","Đồng phục công nhân"]);
  assert.deepEqual(intent.industries,["Đồng phục nhà hàng"]);assert.deepEqual(intent.criteria,["breathability","wash_durability"]);assert.equal(intent.season,"hot");
  assert.deepEqual(extractIntent("Which is better in summer?",[]).criteria,[]);
  const item=(id,industries,breath,wash)=>({product_id:id,sku:id,name:"Áo polo",category:"Polo",keywords:"",colors:[],materials:["x"],industries,facts:{materials:[{profile:{score_breathability:breath,score_wash_durability:wash}}]}});
  const catalog=[item("office",["Đồng phục công sở"],5,5),item("hot",["Đồng phục nhà hàng"],5,4),item("cool",["Đồng phục nhà hàng"],2,5),item("tee",["Đồng phục nhà hàng"],3,3)];
  catalog[3].name="Áo thun";catalog[3].category="Thun";
  assert.deepEqual(rankByIntent(catalog,"Polo cho nhân viên nhà hàng, bếp nóng, giặt hằng ngày",3,intent).map(p=>p.product_id),["hot","cool","tee"]);
});
