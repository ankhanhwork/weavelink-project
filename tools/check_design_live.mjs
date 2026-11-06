import assert from "node:assert/strict";
import {createRequire} from "node:module";
import {login} from "../packages/auth/src/http.ts";
import {supabaseCa} from "../packages/auth/src/supabase-ca.ts";
import {workspace,saveDesign,readDesign,gallery} from "../apps/storefront/src/lib/design-server.ts";
process.loadEnvFile(new URL("../.env",import.meta.url));
const require=createRequire(new URL("../packages/auth/package.json",import.meta.url)),{Pool}=require("pg");
const url=new URL(process.env.DATABASE_URL);
assert.match(decodeURIComponent(url.username),/^weavelink_web(?:\.[a-z]+)?$/);
if(url.hostname.endsWith(".pooler.supabase.com")&&url.port==="5432")url.port="6543";
for(const k of ["sslmode","sslcert","sslkey","sslrootcert"])url.searchParams.delete(k);
const pool=new Pool({connectionString:url.toString(),ssl:{rejectUnauthorized:true,ca:supabaseCa},max:1,connectionTimeoutMillis:5000,statement_timeout:10000});
const client=await pool.connect(),original=Pool.prototype.connect;
try{
 const preflight=(await client.query("select to_regclass('app_private.designs') is not null as schema_ready,exists(select 1 from pg_roles where rolname='weavelink_design') as role_ready")).rows[0];
 console.log(JSON.stringify({check:"MFG-05 live preflight",...preflight}));
 assert.ok(preflight.schema_ready&&preflight.role_ready,"Apply the reviewed MFG-05 migration before live acceptance.");
 await client.query("begin");
 Pool.prototype.connect=async()=>({async query(sql,args){
  if(sql==="begin"){await client.query("reset role");return client.query("savepoint design_request");}
  if(sql==="commit"){await client.query("set constraints all immediate");await client.query("set constraints all deferred");return client.query("release savepoint design_request");}
  if(sql==="rollback")return client.query("rollback to savepoint design_request");
  return client.query(sql,args);
 },release(){}});
 const origin=process.env.STOREFRONT_ORIGIN;let cookie="";
 const req=(path,body,key)=>new Request(`${origin}${path}`,{method:body?"POST":"GET",headers:{Origin:origin,Cookie:cookie,"Content-Type":"application/json",...(key?{"Idempotency-Key":key}:{})},...(body?{body:JSON.stringify(body)}:{})});
 await client.query("set local role weavelink_auth");
 const baseline=(await client.query("select count(*)::integer n from app_private.users")).rows[0].n;
 const email=process.env.MFG05_TEST_CUSTOMER_EMAIL;
 assert.ok(email?.endsWith("@example.invalid")&&process.env.DEMO_CUSTOMER_PASSWORD,"Configure a synthetic Customer email and existing ignored demo password for live checks.");
 const signed=await login(req("/api/auth/login",{email,password:process.env.DEMO_CUSTOMER_PASSWORD}),"Customer");
 assert.equal(signed.status,200,"Synthetic Customer login must succeed.");cookie=signed.headers.get("set-cookie").split(";")[0];
 await client.query("set local role weavelink_catalog");
 const product=(await client.query("select p.product_id from app_private.products p join app_private.product_versions v on v.product_id=p.product_id and v.version=p.current_version where p.status='Published' and exists(select 1 from app_private.print_areas a where a.product_version_id=v.product_version_id) order by p.product_id limit 1")).rows[0];
 assert.ok(product,"A Published product with printable areas is required.");
 const modelResponse=await workspace(req(`/api/designs/workspace?product_id=${product.product_id}`));assert.equal(modelResponse.status,200);
 const {rules}=await modelResponse.json(),method=rules.methods.find(m=>m.compatible_materials?.some(s=>rules.materials.includes(s)));
 assert.ok(method,"A confirmed compatible print method is required.");
 const body={product_id:rules.product_id,product_version_id:rules.product_version_id,expected_version:0,configuration:{color:rules.colors[0],material:method.compatible_materials.find(s=>rules.materials.includes(s)),print_method:method.id,placements:[]}},key=crypto.randomUUID();
 const first=await saveDesign(req("/api/designs",body,key));assert.equal(first.status,200);const saved=await first.json();
 const replay=await saveDesign(req("/api/designs",body,key));assert.equal(replay.status,200);assert.deepEqual(await replay.json(),saved);
 assert.equal((await saveDesign(req("/api/designs",{...body,expected_version:1},key))).status,409);
 const secondBody={...body,design_id:saved.design_id,expected_version:1};
 const second=await saveDesign(req("/api/designs",secondBody,crypto.randomUUID()));assert.equal(second.status,200);assert.equal((await second.json()).version,2);
 assert.equal((await saveDesign(req("/api/designs",secondBody,crypto.randomUUID()))).status,409);
 const reopened=await readDesign(req(`/api/designs/${saved.design_id}?version=1`),saved.design_id);assert.equal(reopened.status,200);assert.equal((await reopened.json()).design.version,1);
 assert.equal((await readDesign(req("/api/designs"),crypto.randomUUID())).status,404);
 assert.equal((await gallery(req("/api/designs?tab=saved"))).status,200);
 await client.query("set local role weavelink_auth");assert.equal((await client.query("select count(*)::integer n from app_private.users")).rows[0].n,baseline);
 console.log(JSON.stringify({check:"MFG-05 real SQL/API",save:true,replay:true,stale:true,reopen_history:true,other_id_404:true,gallery:true,scope:"rollback-only; no Storage upload, concurrency or visual acceptance"}));
}finally{
 Pool.prototype.connect=original;
 await client.query("rollback").catch(()=>{});client.release();await pool.end();
}
