import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { test } from "node:test";
import { catalogResponse, productResponse, imageResponse } from "../apps/storefront/src/lib/catalog-http.ts";
const require=createRequire(new URL("../packages/auth/package.json",import.meta.url));
const {Pool}=require("pg");
process.env.DATABASE_URL="postgresql://weavelink_web:synthetic@db.example.invalid/postgres";
const uuid="00000000-0000-4000-8000-000000000001";
function database(t,fail=false) {
  t.mock.method(Pool.prototype,"connect",async()=>({async query(sql){
    if(fail)throw new Error("private database error");
    if(sql.includes("select distinct"))return {rows:[{category:"Sơ mi"}]};
    if(sql.includes("count(*)"))return {rows:[{total:"0"}]};
    return {rows:[]};
  },release(){}}));
}
test("FR-001: catalog returns correct empty result and rejects invalid filters",async t=>{
  database(t);
  const response=await catalogResponse(new Request("https://store.example.invalid/api/catalog"));
  assert.equal(response.status,200);
  assert.deepEqual((await response.json()).products,[]);
  assert.match(response.headers.get("cache-control"),/no-store/);
  assert.equal((await catalogResponse(new Request("https://store.example.invalid/api/catalog?category=unknown"))).status,422);
  assert.equal((await catalogResponse(new Request("https://store.example.invalid/api/catalog?sort=unknown"))).status,400);
});
test("FR-002: unknown product and inaccessible image return 404",async t=>{
  database(t);
  assert.equal((await productResponse(uuid)).status,404);
  assert.equal((await productResponse("invalid")).status,404);
  assert.equal((await imageResponse(uuid)).status,404);
  assert.equal((await imageResponse("../secret")).status,404);
});
test("Dependency failures return a safe 503",async t=>{
  database(t,true);
  const response=await catalogResponse(new Request("https://store.example.invalid/api/catalog"));
  assert.equal(response.status,503);
  assert.doesNotMatch(await response.text(),/private database error|postgresql|DATABASE_URL/);
});
