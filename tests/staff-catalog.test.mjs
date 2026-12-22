import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { test } from "node:test";
import { staffCatalog, publishedStaffCatalog } from "../apps/staff/src/lib/staff-catalog.ts";
const require = createRequire(new URL("../packages/auth/package.json", import.meta.url));
const { Pool } = require("pg");
process.env.DATABASE_URL="postgresql://weavelink_web:synthetic@db.example.invalid/postgres";
const cookie="__Host-weavelink_staff="+"a".repeat(64);
const request=(query="", token=cookie)=>new Request(`https://staff.example.invalid/api/admin/products${query}`,{headers:token?{Cookie:token}:{}});
function database(t, capability) {
  const calls=[];
  t.mock.method(Pool.prototype,"connect",async()=>({async query(sql,values=[]){
    calls.push({sql,values});
    if(sql.includes("resolve_session")) return {rows:capability?[{user_id:"synthetic",capability}]:[]};
    if(sql.includes("group by p.status")) return {rows:[{status:"Draft",total:"1"},{status:"Published",total:"4"}]};
    if(sql.includes("select distinct v.category")) return {rows:[{category:"Polo"}]};
    if(sql.includes("count(*)")) return {rows:[{total:"1"}]};
    if(sql.includes("product_variant_images")) return {rows:[{product_id:"synthetic",asset_id:"cover"}]};
    if(sql.includes("select p.product_id")) return {rows:[{product_id:"synthetic",sku:"SKU",name:"Draft",status:"Draft",base_unit_price_vnd:"150000",updated_at:new Date("2026-01-01T00:00:00Z"),current_version:1}]};
    return {rows:[]};
  },release(){}}));
  return calls;
}
test("S16: anonymous and non-SalesAdmin users cannot access product data",async t=>{
  const calls=database(t,"Sales");
  assert.equal((await staffCatalog(request("",null))).status,401);
  assert.equal((await staffCatalog(request())).status,403);
  assert.ok(!calls.some(call=>call.sql.includes("select p.product_id")));
  assert.ok(!calls.some(call=>call.sql.includes("weavelink_catalog_admin")));
});
test("S16: SalesAdmin can read filtered current products with parameterized input",async t=>{
  const calls=database(t,"SalesAdmin");
  const response=await staffCatalog(request("?status=Draft&q=shirt&category=Polo&page=2&page_size=10"));
  assert.equal(response.status,200);
  const data=await response.json(); assert.equal(data.products[0].base_unit_price_vnd,150000);
  const page=calls.find(call=>call.sql.includes("select p.product_id"));
  assert.deepEqual(page.values,["Draft","shirt","Polo",10,10]);
  assert.deepEqual(data.status_counts,{Draft:1,Published:4}); assert.deepEqual(data.categories,["Polo"]);
  assert.doesNotMatch(page.sql,/product_images/);
  assert.equal(data.products[0].cover_asset_id,"cover");
  const covers=calls.filter(c=>c.sql.includes("product_variant_images"));
  assert.equal(covers.length,1);
  assert.deepEqual(covers[0].values,[["synthetic"]]);
  assert.doesNotMatch(covers[0].sql,/p\.status='Published'/);
  assert.ok(calls.findIndex(call=>call.sql.includes("resolve_session")) < calls.findIndex(call=>call.sql.includes("weavelink_catalog_admin")));
});
test("S16: invalid filters and backend errors do not expose data",async t=>{
  database(t,"SalesAdmin");
  assert.equal((await staffCatalog(request("?status=Secret"))).status,422);
  assert.equal((await staffCatalog(request("?category="+"a".repeat(121)))).status,422);
  assert.equal((await staffCatalog(request("?page=0"))).status,400);
  assert.equal((await staffCatalog(request("?role=SalesAdmin"))).status,400);
  assert.equal((await staffCatalog(request("?sort=unknown"))).status,400);
});
test("Sales product list is always limited to Published products, whatever status is requested",async t=>{
  const calls=database(t,"Sales");
  assert.equal((await publishedStaffCatalog(request("?status=Draft&q=shirt"))).status,200);
  const page=calls.find(call=>call.sql.includes("select p.product_id"));
  const cover=calls.findIndex(call=>call.sql.includes("product_variant_images")),readOnly=calls.findIndex(call=>call.sql==="set transaction read only");
  assert.ok(readOnly>=0&&readOnly<cover); assert.match(calls[cover].sql,/p\.status='Published'/);
  assert.match(calls[cover].sql,/product_variant_images vi join app_private\.assets using\(asset_id\)/);
  assert.match(calls[cover].sql,/product_images i join app_private\.assets using\(asset_id\)/);
  assert.match(page.sql,/p\.status='Published'/); assert.equal(page.values[0],"Published");
  database(t,"SystemAdmin"); assert.equal((await publishedStaffCatalog(request())).status,403);
  assert.equal((await publishedStaffCatalog(request("",null))).status,401);
});
