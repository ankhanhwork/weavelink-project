import {test} from "node:test";
import assert from "node:assert/strict";
import {productInput} from "../apps/staff/src/lib/product-input.ts";
const config={categories:["Thun"],sizes:["S"],colors:["White"],materials:[],methods:[],templates:[{id:"configured-front",side:"Front",width:300,height:400}]};
const draft=()=>({name:"Draft product",sku:"NEW",category:"",branch:"",sub_type:"",description:"",keywords:"",base_unit_price_vnd:0,min_order_quantity:10,max_units_per_order:100,sizes:[],colors:[],materials:[],tiers:[],options:[],areas:[],image_asset_ids:[],template_ids:[]});
test("Draft input permits incomplete publication content and rejects untrusted fields",()=>{
  assert.equal(productInput(draft(),config).sku,"NEW");
  for(const patch of [{role:"SalesAdmin"},{category:"unknown"},{base_unit_price_vnd:1.5},{min_order_quantity:9},{max_units_per_order:10001},{colors:["Red"]},{image_asset_ids:["unsafe"]}])assert.throws(()=>productInput({...draft(),...patch},config),{status:422});
});
test("S17: name is required, trimmed and at most 120 characters even for a Draft",()=>{
  assert.equal(productInput({...draft(),name:"  Polo  "},config).name,"Polo");
  assert.equal(productInput({...draft(),name:"a".repeat(120)},config).name.length,120);
  for(const name of ["","   ","a".repeat(121),undefined])assert.throws(()=>productInput({...draft(),name},config),{status:422,fields:{name:"Enter 1 to 120 characters."}});
});
test("Tiers reject overlaps, open intervals before later tiers and non-integer prices",()=>{
  const tier=(from,to,price=100)=>({quantity_from:from,quantity_to:to,unit_price_vnd:price});
  for(const tiers of [[tier(2,10)],[tier(1,50),tier(50,100)],[tier(1,null),tier(20,100)],[tier(1,100,0.5)]])assert.throws(()=>productInput({...draft(),tiers},config));
  assert.equal(productInput({...draft(),tiers:[tier(1,49),tier(50,null)]},config).tiers.length,2);
});
test("Rules reject unsupported size/geometry and permit bounded 2D rules",()=>{
  const area={size_label:"S",side:"Front",width_mm:300,height_mm:400,origin_x_mm:0,origin_y_mm:0};
  assert.equal(productInput({...draft(),template_ids:["configured-front"],sizes:["S"],areas:[area]},config).areas.length,1);
  assert.throws(()=>productInput({...draft(),template_ids:["configured-front"],sizes:["S"],areas:[{...area,origin_x_mm:1}]},config));
  assert.throws(()=>productInput({...draft(),sizes:["S"],areas:[area]},config),{status:422});
});
