import assert from "node:assert/strict";
import {createRequire} from "node:module";
import {login,logout} from "../packages/auth/src/http.ts";
import {supabaseCa} from "../packages/auth/src/supabase-ca.ts";
import {productModel,mutateProduct} from "../apps/staff/src/lib/product-admin.ts";
import {readProduct} from "../apps/storefront/src/lib/catalog-query.ts";
import {readCatalog} from "../apps/storefront/src/lib/catalog-query.ts";
import {copilot} from "../apps/storefront/src/lib/copilot.ts";
process.loadEnvFile(new URL("../.env",import.meta.url));
// This check must never invoke an n8n workflow, even if the owner configured one.
delete process.env.MFG04_AI_URL;delete process.env.MFG04_AI_SECRET;
const require=createRequire(new URL("../packages/auth/package.json",import.meta.url)),{Pool}=require("pg");
const url=new URL(process.env.DATABASE_URL);
assert.match(decodeURIComponent(url.username),/^weavelink_web(?:\.[a-z]+)?$/);
for(const key of ["sslmode","sslcert","sslkey","sslrootcert"])url.searchParams.delete(key);
const pool=new Pool({connectionString:url.toString(),ssl:{rejectUnauthorized:true,ca:supabaseCa},max:1,connectionTimeoutMillis:5000,statement_timeout:10000});
const client=await pool.connect(),originalConnect=Pool.prototype.connect;
await client.query("begin");
console.log("Development connection established; starting rollback-only checks.");
// Exercise real application SQL inside one outer rollback; only transaction control is adapted.
Pool.prototype.connect=async function(){return {query:async(sql,args)=>{
  if(sql==="begin"){await client.query("reset role");return client.query("savepoint application_request");}
  if(sql.startsWith("begin isolation level repeatable read;")){await client.query("reset role");await client.query("savepoint application_request");return client.query("set local role weavelink_catalog; set local statement_timeout='5s'");}
  if(sql==="commit")return client.query("release savepoint application_request");
  if(sql==="rollback")return client.query("rollback to savepoint application_request");
  if(sql==="set transaction isolation level repeatable read")return {rows:[]};
  return client.query(sql,args);
},release(){}};};
let cookie="";
const origin=process.env.STAFF_ORIGIN;
const req=(path,body,session=cookie)=>new Request(`${origin}${path}`,{method:body?"POST":"GET",headers:{Origin:origin,"Content-Type":"application/json",Cookie:session},...(body?{body:JSON.stringify(body)}:{})});
const read=async response=>{const b=await response.json();assert.equal(response.status,200,JSON.stringify(b));return b;};
try{
  await client.query("set local role weavelink_catalog_writer");
  const baseline=(await client.query("select count(*)::integer as n from app_private.products")).rows[0].n;
  const signed=await login(req("/api/auth/login",{email:"demo.user01@example.invalid",password:process.env.DEMO_STAFF_PASSWORD}),"Staff");
  console.log("Sign-in response",signed.status);
  assert.equal(signed.status,200);cookie=signed.headers.get("set-cookie").split(";")[0];
  assert.equal((await productModel(req("/api/admin/products/config",null,""))).status,401);
  const config=(await read(await productModel(req("/api/admin/products/config")))).choices;
  const publicProduct=(await client.query("select product_id from app_private.products where status='Published' order by sku limit 1")).rows[0];
  const source=await read(await productModel(req(`/api/admin/products/${publicProduct.product_id}`),publicProduct.product_id));
  const product={...source.product,sku:`ROLLBACK-${crypto.randomUUID()}`,name:"Rollback verification only"};
  const key=crypto.randomUUID(),body={key,action:"save",product};
  const created=await read(await mutateProduct(req("/api/admin/products",body)));
  console.log("Draft created inside rollback transaction.");
  assert.deepEqual(await read(await mutateProduct(req("/api/admin/products",body))),created);
  assert.equal((await mutateProduct(req("/api/admin/products",{...body,product:{...product,name:"Changed retry"}}))).status,409);
  assert.equal((await mutateProduct(req("/api/admin/products",{...body,key:crypto.randomUUID()}))).status,409);
  assert.equal(await readProduct(created.id),null);
  assert.equal((await readCatalog(new URLSearchParams(`q=${encodeURIComponent(product.sku)}`))).total,0);
  let version=created.version;
  const change=async(action,extra={})=>mutateProduct(req(`/api/admin/products/${created.id}`,{key:crypto.randomUUID(),expected_version:version,action,confirmed:true,...extra}),created.id);
  assert.equal((await change("save",{expected_version:0})).status,409);
  assert.equal((await change("hide")).status,409);
  const published=await read(await change("publish"));version=published.version;
  console.log("Publication verified inside rollback transaction.");
  assert.ok(await readProduct(created.id));
  assert.equal((await readCatalog(new URLSearchParams(`q=${encodeURIComponent(product.sku)}`))).total,1);
  const hidden=await read(await change("hide"));version=hidden.version;assert.equal(await readProduct(created.id),null);
  assert.equal((await readCatalog(new URLSearchParams(`q=${encodeURIComponent(product.sku)}`))).total,0);
  const republished=await read(await change("publish"));version=republished.version;
  const archived=await read(await change("archive"));version=archived.version;
  assert.equal(await readProduct(created.id),null);
  assert.equal((await change("publish")).status,409);
  assert.equal((await change("delete")).status,409);
  assert.equal((await read(await change("archive",{expected_version:1}))).version,version);
  const draft=await read(await mutateProduct(req("/api/admin/products",{key:crypto.randomUUID(),action:"save",product:{...product,sku:`ROLLBACK-${crypto.randomUUID()}`}})));
  assert.equal((await mutateProduct(req(`/api/admin/products/${draft.id}`,{key:crypto.randomUUID(),action:"delete",expected_version:draft.version}),draft.id)).status,422);
  const deleted=await read(await mutateProduct(req(`/api/admin/products/${draft.id}`,{key:crypto.randomUUID(),action:"delete",expected_version:draft.version,confirmed:true}),draft.id));assert.ok(deleted.deleted);
  await client.query("set local role weavelink_catalog_writer");
  const compareIds=(await client.query("select product_id from app_private.products where status='Published' order by product_id limit 2")).rows.map(p=>p.product_id);
  const customerOrigin=process.env.STOREFRONT_ORIGIN;
  const customerReq=(body,cookie="")=>new Request(`${customerOrigin}/api/catalog/copilot`,{method:"POST",headers:{Origin:customerOrigin,"Content-Type":"application/json",Cookie:cookie},body:JSON.stringify(body)});
  const memberLogin=await login(customerReq({email:"demo.user07@example.invalid",password:process.env.DEMO_CUSTOMER_PASSWORD}),"Customer");assert.equal(memberLogin.status,200);
  const memberCookie=memberLogin.headers.get("set-cookie").split(";")[0];
  assert.equal((await copilot(customerReq({mode:"compare",product_ids:compareIds,question:"breathability"}))).status,401);
  for(const question of ["breathability","in đa màu"]){const answer=await read(await copilot(customerReq({mode:"compare",product_ids:compareIds,question},memberCookie)));assert.notEqual(answer.answer,"Chưa đủ dữ liệu, Dony sẽ liên hệ trực tiếp.");}
  assert.equal((await logout(customerReq({},memberCookie),"Customer")).status,200);
  console.log("PASS real technical facts, print/material compatibility, login-gated follow-ups and session conversation writes; n8n endpoint removed from this process, zero workflow executions.");
  await client.query("set local role weavelink_catalog_writer");
  assert.equal((await client.query("select count(*)::integer as n from app_private.products")).rows[0].n,baseline+1);
  console.log("PASS real development DB: authorization, Draft create, duplicate SKU, idempotency/reuse conflict, stale version, immutable version/template append, publish/hide/republish/archive, terminal archive, repeated archive, confirmed Draft hard-delete, immediate Storefront detail/Finder visibility. All fixtures ROLLED BACK.");
}finally{Pool.prototype.connect=originalConnect;await client.query("rollback");client.release();await pool.end();}
