import {test} from "node:test";
import assert from "node:assert/strict";
import {createRequire} from "node:module";
import {readConfiguration,saveConfiguration,searchLogs,configValues} from "../apps/staff/src/lib/system-ops.ts";

const require=createRequire(new URL("../packages/auth/package.json",import.meta.url)),{Pool}=require("pg");
const actor="f2a48478-cf95-5a4c-8914-242e2187b4d7";
process.env.DATABASE_URL="postgresql://weavelink_web:synthetic@db.example.invalid/postgres";
process.env.STAFF_ORIGIN="https://staff.example.invalid";
delete process.env.SUPABASE_AUTH_SECRET_KEY;process.env.SUPABASE_URL="https://auth-test.supabase.co";process.env.SUPABASE_PUBLISHABLE_KEY="sb_publishable_synthetic";
const request=(path,{method="GET",body,origin=process.env.STAFF_ORIGIN}={})=>new Request(process.env.STAFF_ORIGIN+path,{method,
 headers:{Cookie:`__Host-weavelink_staff=${"b".repeat(64)}`,Origin:origin,"Content-Type":"application/json"},...(body?{body:JSON.stringify(body)}:{})});
const values={design_service_fee_vnd:250000,company_phone:"090 189 3234",company_address:" Synthetic address "};

const authId="00000000-0000-4000-8000-000000000009";
function mockDb(t,{role="SystemAdmin",fail}={}){
 t.mock.method(globalThis,"fetch",async(url,init)=>String(url).includes("/token?")
  ?(JSON.parse(init.body).password==="current password"?Response.json({access_token:"session",user:{id:authId,email:"admin@example.invalid"}}):new Response("{}",{status:400}))
  :new Response(null,{status:204}));
 const calls=[];
 t.mock.method(Pool.prototype,"connect",async()=>({async query(sql,args){calls.push({sql,args});
  if(sql.includes("resolve_session"))return{rows:[{user_id:actor,capability:role}]};
  if(sql.includes("auth_user_id from app_private.users"))return{rows:[{email:"admin@example.invalid",auth_user_id:authId}]};
  if(fail&&sql.includes("app_private.system_config_save"))throw Object.assign(new Error(fail.slice(6)),{code:fail.slice(0,5)});
  if(sql.includes("system_config_"))return{rows:[{r:{version:2,values:{}}}]};
  if(sql.includes("audit_search"))return{rows:[{r:{events:[],total:0,actions:[]}}]};
  return{rows:[]};},release(){}}));
 return calls;
}

test("S49/S50 are System Admin only",async t=>{
 const calls=mockDb(t,{role:"SalesAdmin"});
 assert.equal((await readConfiguration(request("/api/system/configuration"))).status,403);
 assert.equal((await searchLogs(request("/api/system/logs"))).status,403);
 assert.ok(!calls.some(c=>c.sql.includes("system_config_")||c.sql.includes("audit_search")));
});

test("configuration reports secrets as status only and backup as unavailable",async t=>{
 mockDb(t);
 const body=await (await readConfiguration(request("/api/system/configuration"))).json();
 assert.equal(body.backup.available,false);
 assert.ok(!("providers" in body)&&!("references" in body),"no provider bindings");
 assert.ok(!Object.hasOwn(body.policies,"shipping_vnd"));
 assert.ok(!JSON.stringify(body).includes("re_"),"no provider key material");
});

test("save normalises values, requires the current password and rejects fixed or unknown keys",async t=>{
 let calls=mockDb(t);
 assert.equal((await saveConfiguration(request("/api/system/configuration",{method:"PUT",body:{expected_version:1,values,current_password:"wrong password!"}}))).status,401);
 assert.ok(!calls.some(c=>c.sql.includes("system_config_save")));
 assert.equal((await saveConfiguration(request("/api/system/configuration",{method:"PUT",body:{expected_version:1,values:{...values,shipping_vnd:-1},current_password:"current password"}}))).status,422);
 assert.equal((await saveConfiguration(request("/api/system/configuration",{method:"PUT",origin:"https://evil.invalid",body:{expected_version:1,values,current_password:"current password"}}))).status,403);
 const ok=await saveConfiguration(request("/api/system/configuration",{method:"PUT",body:{expected_version:1,values,current_password:"current password"}}));
 assert.equal(ok.status,200);
 assert.deepEqual(calls.find(c=>c.sql.includes("system_config_save")).args[2],{design_service_fee_vnd:250000,company_phone:"0901893234",company_address:"Synthetic address"});
 t.mock.restoreAll();calls=mockDb(t,{fail:"WL409:VERSION_CONFLICT"});
 const stale=await saveConfiguration(request("/api/system/configuration",{method:"PUT",body:{expected_version:1,values,current_password:"current password"}}));
 assert.equal(stale.status,409);assert.equal((await stale.json()).error.code,"VERSION_CONFLICT");
});

test("configuration values are validated field by field",()=>{
 assert.throws(()=>configValues({design_service_fee_vnd:0,company_phone:"call me",company_address:"x".repeat(251)}),e=>e.status===422&&Object.keys(e.fields).length===3);
 assert.deepEqual(configValues({design_service_fee_vnd:1,company_phone:"",company_address:""}),{design_service_fee_vnd:1,company_phone:null,company_address:null});
});

test("log search defaults to 30 days and rejects unsupported filters and ranges over a year",async t=>{
 const calls=mockDb(t);
 assert.equal((await searchLogs(request("/api/system/logs"))).status,200);
 const args=calls.find(c=>c.sql.includes("audit_search")).args;
 assert.ok(Math.abs(Date.now()-30*86400000-new Date(args[7]))<1000);assert.ok(new Date(args[8])>Date.now());assert.deepEqual(args.slice(9),[1,25,null]);
 assert.equal((await searchLogs(request(`/api/system/logs?target_id=${actor}&buyer_organization_id=${actor}`))).status,200);
 const filtered=calls.filter(c=>c.sql.includes("audit_search")).at(-1);assert.equal(filtered.args[5],actor);assert.equal(filtered.args[11],actor);
 for(const q of ["buyer_organization_id=bad","severity=DEBUG","from=2025-01-01T00:00:00Z&to=2026-06-01T00:00:00Z","page_size=101","target_id=abc","password=x","from=2026-02-01T00:00:00Z&to=2026-01-01T00:00:00Z"])
  assert.equal((await searchLogs(request(`/api/system/logs?${q}`))).status,422,q);
});

test("S49 accepts zero shipping and an optional public email, and no provider references",async t=>{
 assert.equal(configValues({...values,shipping_vnd:0}).shipping_vnd,0);
 assert.equal(configValues({...values,company_email:" public@example.invalid "}).company_email,"public@example.invalid");
 assert.equal(configValues({...values,company_email:""}).company_email,null);
 for(const company_email of ["public","a b@example.invalid",`${"x".repeat(250)}@a.vn`,5])assert.throws(()=>configValues({...values,company_email}),e=>"company_email" in e.fields);
 mockDb(t);
 assert.equal((await saveConfiguration(request("/api/system/configuration",{method:"PUT",body:{expected_version:1,values:{...values,smtp_secret_reference:null},current_password:"current password"}}))).status,422);
});
