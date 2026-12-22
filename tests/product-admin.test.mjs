import {test} from "node:test";
import assert from "node:assert/strict";
import {createRequire} from "node:module";
import {productModel,mutateProduct,salesProduct} from "../apps/staff/src/lib/product-admin.ts";
const require=createRequire(new URL("../packages/auth/package.json",import.meta.url)),{Pool}=require("pg");
process.env.DATABASE_URL="postgresql://weavelink_web:synthetic@db.example.invalid/postgres";
process.env.STAFF_ORIGIN="https://staff.example.invalid";
const cookie="__Host-weavelink_staff="+"a".repeat(64);
function req(body,token=cookie){return new Request("https://staff.example.invalid/api/admin/products",{method:"POST",headers:{Cookie:token,Origin:process.env.STAFF_ORIGIN,"Content-Type":"application/json"},body:JSON.stringify(body)});}
test("Sales, SystemAdmin, guest and Customer cookies cannot acquire catalog write role",async t=>{
 const calls=[];let capability="Sales";
 t.mock.method(Pool.prototype,"connect",async()=>({async query(sql){calls.push(sql);return {rows:sql.includes("resolve_session")?[{user_id:"synthetic",capability}]:[]};},release(){}}));
 for(const role of ["Sales","SystemAdmin","Customer"]){capability=role;assert.equal((await mutateProduct(req({key:crypto.randomUUID(),action:"save"}))).status,403);}
 assert.equal((await mutateProduct(req({},""))).status,401);
 assert.equal((await productModel(req({},"__Host-weavelink_customer="+"a".repeat(64)))).status,401);
 assert.ok(!calls.some(s=>s.includes("weavelink_catalog_writer")));
});
test("Mutation rejects unsupported root fields and malformed/oversized JSON before any write",async t=>{
 const calls=[];
 t.mock.method(Pool.prototype,"connect",async()=>({async query(sql){calls.push(sql);return {rows:sql.includes("resolve_session")?[{user_id:"synthetic",capability:"SalesAdmin"}]:[]};},release(){}}));
 assert.equal((await mutateProduct(req({key:crypto.randomUUID(),action:"save",role:"SalesAdmin"}))).status,422);
 assert.equal((await mutateProduct(req({key:crypto.randomUUID(),action:"save",product:"x".repeat(70000)}))).status,400);
 assert.ok(!calls.some(s=>s.includes("insert into app_private")));
});

test("Authorized template choices retain the stored base image and calibrated dimensions",async t=>{
 const template={id:crypto.randomUUID(),asset_id:crypto.randomUUID(),label:"Front",side:"Front",width:240,height:360};
 t.mock.method(Pool.prototype,"connect",async()=>({async query(sql){
   if(sql.includes("resolve_session"))return {rows:[{user_id:"synthetic",capability:"SalesAdmin"}]};
   if(sql.includes("product_mockup_templates")){
     assert.match(sql,/t\.base_asset_id as asset_id/);
     return {rows:[template]};
   }
   return {rows:[]};
 },release(){}}));
 const response=await productModel(req({}));
 assert.equal(response.status,200);
 assert.deepEqual((await response.json()).choices.templates,[template]);
});

test("Staff covers skip inaccessible assets and keep the first readable image in display order",async t=>{
 const id=crypto.randomUUID(),safe=crypto.randomUUID(),pending=crypto.randomUUID();
 let readable=[{asset_id:safe,display_order:2}];
 t.mock.method(Pool.prototype,"connect",async()=>({async query(sql){
   if(sql.includes("resolve_session"))return {rows:[{user_id:"synthetic",capability:"SalesAdmin"}]};
   if(sql.includes("select p.*,v.*"))return {rows:[{product_id:id,product_version_id:crypto.randomUUID(),status:"Draft"}]};
   const checksAssets=/join app_private\.assets using\(asset_id\)/.test(sql);
   const inaccessible=checksAssets?[]:[{asset_id:pending,display_order:1}];
   if(sql.includes("from app_private.product_variant_images"))return {rows:inaccessible};
   if(sql.includes("from app_private.product_images"))return {rows:[...inaccessible,...readable]};
   return {rows:[]};
 },release(){}}));
 const get=async()=>{const response=await productModel(req({}),id);assert.equal(response.status,200);return response.json();};
 const draft=await get();
 assert.deepEqual(draft.photos,[]);
 assert.deepEqual(draft.product.image_asset_ids,[safe]);
 readable=[];
 assert.deepEqual((await get()).product.image_asset_ids,[]);
});

test("Sales reads only Published products, in a read-only transaction, without cost or production data",async t=>{
 const id=crypto.randomUUID(),material=crypto.randomUUID(),calls=[];let capability="Sales",status="Published";
 t.mock.method(Pool.prototype,"connect",async()=>({async query(sql){calls.push(sql);
  if(sql.includes("resolve_session"))return {rows:[{user_id:"synthetic",capability}]};
  if(sql.includes("select p.*,v.*"))return {rows:[{product_id:id,product_version_id:crypto.randomUUID(),status,current_version:7,ever_published:true,name:"Áo polo",description:"Mô tả áo",english:{name:"Polo",description:"Polo description"},sku:"P1",base_unit_price_vnd:"150000",unit_cost_vnd:"61234",production_type_key:"SECRET_TYPE",merge_enabled:true,small_order_max_quantity:77}]};
  if(sql.includes("from app_private.product_materials"))return {rows:[{material_profile_id:material,option_surcharge_vnd:"5000"}]};
  if(sql.includes("material_label as label,"))return {rows:[{id:material,label:"Vải cotton",label_en:"Cotton"}]};
  return {rows:[]};
 },release(){}}));
 const get=(token=cookie,key=id,lang="en")=>salesProduct(new Request("https://staff.example.invalid/api/consultant/products/x",{headers:{Cookie:token}}),key,lang);
 const response=await get();assert.equal(response.status,200);
 const text=await response.text(),body=JSON.parse(text);
 assert.equal(body.product.name,"Polo");assert.equal(body.product.description,"Polo description");
 const vietnamese=(await (await get(cookie,id,"vi")).json()).product;
 assert.equal(vietnamese.name,"Áo polo");assert.equal(vietnamese.description,"Mô tả áo");
 assert.equal(vietnamese.materials[0].label,"Vải cotton");
 assert.equal(body.product.materials[0].label,"Cotton");assert.equal(body.product.materials[0].option_surcharge_vnd,5000);
 assert.doesNotMatch(text,/61234|SECRET_TYPE|unit_cost|capacities|merge_enabled|small_order|choices|"version"/);
 const readOnly=calls.indexOf("set transaction read only");assert.ok(readOnly>=0&&readOnly<calls.findIndex(s=>s.includes("select p.*,v.*")));
 for(const hidden of ["Draft","Hidden","Archived"]){status=hidden;assert.equal((await get()).status,404);}
 status="Published";assert.equal((await get(cookie,"not-a-uuid")).status,404);
 capability="SystemAdmin";assert.equal((await get()).status,403);assert.equal((await get("")).status,401);
});
