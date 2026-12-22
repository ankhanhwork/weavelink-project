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
test("Tiers start at the MOQ and reject overlaps, open intervals before later tiers and non-integer prices",()=>{
  const tier=(from,to,price=100)=>({quantity_from:from,quantity_to:to,unit_price_vnd:price});
  for(const tiers of [[tier(1,10)],[tier(11,20)],[tier(10,50),tier(50,100)],[tier(10,null),tier(20,100)],[tier(10,100,0.5)]])assert.throws(()=>productInput({...draft(),tiers},config));
  assert.equal(productInput({...draft(),tiers:[tier(10,49),tier(50,null)]},config).tiers.length,2);
});
test("Rules reject unsupported size/geometry and permit bounded 2D rules",()=>{
  const area={size_label:"S",side:"Front",width_mm:300,height_mm:400,origin_x_mm:0,origin_y_mm:0};
  assert.equal(productInput({...draft(),template_ids:["configured-front"],sizes:["S"],areas:[area]},config).areas.length,1);
  assert.throws(()=>productInput({...draft(),template_ids:["configured-front"],sizes:["S"],areas:[{...area,origin_x_mm:1}]},config));
  assert.throws(()=>productInput({...draft(),sizes:["S"],areas:[area]},config),{status:422});
});
test("MFG-10 S19: flexible production needs a type key, a threshold within MOQ..capacity and daily capacity for every material",()=>{
  const withMaterial={...config,materials:["cotton"]};
  const base={...draft(),materials:[{material_profile_id:"cotton",option_surcharge_vnd:0}]};
  assert.equal(productInput(base,withMaterial).merge_enabled,false);
  const ok=productInput({...base,merge_enabled:true,production_type_key:"polo",small_order_max_quantity:50,capacities:[{material_profile_id:"cotton",daily_output_capacity:45,version:null}]},withMaterial);
  assert.equal(ok.production_type_key,"POLO");assert.equal(ok.small_order_max_quantity,50);assert.equal(ok.capacities[0].finishing_workdays,0);
  assert.equal(productInput({...base,capacities:[{material_profile_id:"cotton",daily_output_capacity:45,finishing_workdays:3,version:null}]},withMaterial).capacities[0].finishing_workdays,3);
  for(const patch of [
    {merge_enabled:true,small_order_max_quantity:50,capacities:[{material_profile_id:"cotton",daily_output_capacity:45,version:null}]},
    {merge_enabled:true,production_type_key:"POLO",capacities:[{material_profile_id:"cotton",daily_output_capacity:45,version:null}]},
    {merge_enabled:true,production_type_key:"POLO",small_order_max_quantity:50},
    {merge_enabled:true,production_type_key:"POLO",small_order_max_quantity:50,capacities:[{material_profile_id:"cotton",daily_output_capacity:0,version:null}]},
    {small_order_max_quantity:9},{small_order_max_quantity:101},
    {capacities:[{material_profile_id:"wool",daily_output_capacity:10,version:null}]},
    {capacities:[{material_profile_id:"cotton",daily_output_capacity:10,finishing_workdays:16,version:null}]},
    {capacities:[{material_profile_id:"cotton",daily_output_capacity:10,finishing_workdays:-1,version:null}]},
    {merge_enabled:"yes"},{production_type_key:"bad key!"}
  ])assert.throws(()=>productInput({...base,...patch},withMaterial),{status:422},JSON.stringify(patch));
});
test("MFG-04 5.6 / S17–S19: sub-category, industries and fabric colours are allowlisted; one side may carry several methods",()=>{
  const full={...config,materials:["m1","m2"],methods:["dtg","screen"],subcategories:["polo"],industries:["restaurant"],fabricColors:[{id:"c1",material_profile_id:"m1"},{id:"c2",material_profile_id:"m2"}]};
  const base={...draft(),materials:[{material_profile_id:"m1",option_surcharge_vnd:0}],subcategory_code:"polo",audience:"unisex",industries:["restaurant"],material_colors:[{material_profile_id:"m1",color_id:"c1"}],
    options:[{option_type:"PrintSide",option_value:"Front",print_method_id:"dtg",option_surcharge_vnd:15000},{option_type:"PrintSide",option_value:"Front",print_method_id:"screen",option_surcharge_vnd:15000},{option_type:"Addon",option_value:"Dải phản quang",print_method_id:null,option_surcharge_vnd:0}]};
  const ok=productInput(base,full);assert.equal(ok.subcategory_code,"polo");assert.deepEqual(ok.industries,["restaurant"]);assert.equal(ok.options.length,3);
  for(const patch of [{subcategory_code:"cap_bucket"},{industries:["unknown"]},{audience:"kids"},{material_colors:[{material_profile_id:"m1",color_id:"c2"}]},{material_colors:[{material_profile_id:"m2",color_id:"c2"}]}])
    assert.throws(()=>productInput({...base,...patch},full),{status:422});
});

test("a saved unit cost blocks any tier below a 30% margin", async()=>{
  const {minTierPrice}=await import("../apps/staff/src/lib/product-input.ts");
  assert.equal(minTierPrice(60000),86000);
  const priced=(price)=>({...draft(),unit_cost_vnd:60000,tiers:[{quantity_from:10,quantity_to:49,unit_price_vnd:115000},{quantity_from:50,quantity_to:null,unit_price_vnd:price}]});
  assert.equal(productInput(priced(86000),config).unit_cost_vnd,60000);
  assert.throws(()=>productInput(priced(85000),config),{status:422});
  assert.equal(productInput({...draft(),tiers:[]},config).unit_cost_vnd,null);
});


test("English product copy is optional and validated independently of Vietnamese copy",()=>{
  assert.equal(productInput(draft(),config).english,undefined);
  const product=productInput({...draft(),name:"Áo mẫu",english:{name:" Sample shirt ",description:" Made to order. "}},config);
  assert.equal(product.name,"Áo mẫu");
  assert.deepEqual(product.english,{name:"Sample shirt",description:"Made to order."});
  for(const english of [null,[],{name:10},{sku:"foreign"},{description:"x".repeat(10001)}]){
    assert.throws(()=>productInput({...draft(),english},config),{status:422});
  }
});
