import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { test } from "node:test";
import { readCatalog, readProduct } from "../apps/storefront/src/lib/catalog-query.ts";
const require=createRequire(new URL("../packages/auth/package.json",import.meta.url));
const { Pool }=require("pg");
process.env.DATABASE_URL="postgresql://weavelink_web:synthetic@db.example.invalid/postgres";

test("FR-001: read catalog as a restricted role with safe filtering and counts even on an empty page",async t=>{
  const calls=[];
  t.mock.method(Pool.prototype,"connect",async()=>({async query(sql,values=[]){
    calls.push({sql,values});
    if(sql.includes("select distinct category"))return {rows:[{category:"Sơ mi"}]};
    if(sql.includes("select distinct size_label"))return {rows:[{size_label:"M"}]};
    if(sql.includes("select distinct color_label"))return {rows:[{color_label:"Black"}]};
    if(sql.includes("count(*)"))return {rows:[{total:"3"}]};
    if(sql.includes("select p.product_id"))return {rows:[]};
    return {rows:[]};
  },release(){}}));
  const result=await readCatalog(new URLSearchParams("category=S%C6%A1+mi&page=2&page_size=2&sort=unit_price_vnd"));
  assert.deepEqual(result,{products:[],total:3,page:2,pageSize:2,categories:["Sơ mi"],sizes:["M"],colors:["Black"]});
  assert.ok(calls.some(call=>call.sql==="set local role weavelink_catalog"));
  assert.ok(calls.some(call=>call.sql==="set transaction isolation level repeatable read"));
  const page=calls.find(call=>call.sql.includes("select p.product_id"));
  assert.deepEqual(page.values,["Sơ mi",null,null,null,2,2]);
  assert.match(page.sql,/v\.base_unit_price_vnd/);
  assert.ok(calls.some(call=>call.sql==="commit"));
});
test("FR-001/002: VND stays integer; detail excludes unpublished or malformed IDs",async t=>{
  let queries=0;
  t.mock.method(Pool.prototype,"connect",async()=>({async query(sql){
    queries++;
    if(sql.includes("select distinct"))return {rows:[]};
    if(sql.includes("count(*)"))return {rows:[{total:"1"}]};
    if(sql.includes("select p.product_id") && sql.includes("limit"))return {rows:[{base_unit_price_vnd:"100000"}]};
    if(sql.includes("select p.product_id"))return {rows:[]};
    return {rows:[]};
  },release(){}}));
  assert.equal((await readCatalog(new URLSearchParams())).products[0].base_unit_price_vnd,100000);
  const before=queries;
  assert.equal(await readProduct("not-a-uuid"),null);
  assert.equal(queries,before);
  assert.equal(await readProduct("00000000-0000-4000-8000-000000000001"),null);
});
test("FR-002: published detail carries supported options and safe image references",async t=>{
  let statement="";
  t.mock.method(Pool.prototype,"connect",async()=>({async query(sql){
    if(sql.includes("select p.product_id")) {
      statement=sql;
      return {rows:[{base_unit_price_vnd:"100000",sizes:["M"],colors:["Black"],
        materials:[{label:"Cotton",surcharge_vnd:"20000"}],options:[{type:"PrintSide",value:"Front",surcharge_vnd:"5000"}],
        tiers:[{from:1,to:49,unit_price_vnd:"90000"}],safe_image_ids:["00000000-0000-4000-8000-000000000002"]}]};
    }
    return {rows:[]};
  },release(){}}));
  const detail=await readProduct("00000000-0000-4000-8000-000000000001");
  assert.equal(detail.base_unit_price_vnd,100000);
  assert.equal(detail.materials[0].surcharge_vnd,20000);
  assert.equal(detail.options[0].surcharge_vnd,5000);
  assert.equal(detail.tiers[0].unit_price_vnd,90000);
  assert.deepEqual(detail.sizes,["M"]);
  assert.match(statement,/join app_private\.assets/);
  assert.match(statement,/p\.status='Published'/);
});
test("FR-001: unknown category cannot broaden the database query",async t=>{
  const calls=[];
  t.mock.method(Pool.prototype,"connect",async()=>({async query(sql){
    calls.push(sql); return {rows:sql.includes("select distinct")?[{category:"Sơ mi"}]:[]};
  },release(){}}));
  await assert.rejects(readCatalog(new URLSearchParams("category=unknown")),{status:422});
  assert.ok(calls.includes("rollback"));
  assert.ok(!calls.some(sql=>sql.includes("select p.product_id")));
});


test("FR-003: search and option constraints apply to count and page using parameters",async t=>{
  const calls=[];
  t.mock.method(Pool.prototype,"connect",async()=>({async query(sql,values=[]){
    calls.push({sql,values});
    if(sql.includes("select distinct category"))return {rows:[{category:"Polo"}]};
    if(sql.includes("select distinct size_label"))return {rows:[{size_label:"M"}]};
    if(sql.includes("select distinct color_label"))return {rows:[{color_label:"Black"}]};
    if(sql.includes("count(*)"))return {rows:[{total:"0"}]};
    return {rows:[]};
  },release(){}}));
  await readCatalog(new URLSearchParams("q=polo&category=Polo&size=M&color=Black"));
  const count=calls.find(call=>call.sql.includes("count(*)"));
  const page=calls.find(call=>call.sql.includes("select p.product_id"));
  assert.deepEqual(count.values,["Polo","polo","M","Black"]);
  assert.deepEqual(page.values,["Polo","polo","M","Black",20,0]);
  assert.match(count.sql,/p.status='Published'/);
  assert.match(count.sql,/product_sizes/); assert.match(count.sql,/product_colors/);
});
