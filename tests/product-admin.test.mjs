import {test} from "node:test";
import assert from "node:assert/strict";
import {createRequire} from "node:module";
import {productModel,mutateProduct} from "../apps/staff/src/lib/product-admin.ts";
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
