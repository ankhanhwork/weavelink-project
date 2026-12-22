import {test} from "node:test";
import assert from "node:assert/strict";
import {createRequire} from "node:module";
import {activateAccount,requestPasswordReset} from "../packages/auth/src/recovery-http.ts";

// MFG-01 FR-014 (US-7, S59): the owner of an account Dony added from the Sales pipeline sets a password.
const {Pool}=createRequire(new URL("../packages/auth/package.json",import.meta.url))("pg");
process.env.DATABASE_URL="postgresql://weavelink_web:synthetic@db.example.invalid/postgres";
process.env.STOREFRONT_ORIGIN="https://store.example.invalid";process.env.STAFF_ORIGIN="https://staff.example.invalid";
process.env.SUPABASE_URL="https://auth-test.supabase.co";process.env.SUPABASE_PUBLISHABLE_KEY="sb_publishable_synthetic";process.env.SUPABASE_AUTH_SECRET_KEY="sb_secret_synthetic";
const id="00000000-0000-4000-8000-000000000009",email="lead@example.invalid",password="a synthetic passphrase";
const request=(body,origin=process.env.STOREFRONT_ORIGIN)=>new Request(`${process.env.STOREFRONT_ORIGIN}/api/auth/activate`,{method:"POST",headers:{Origin:origin,"Content-Type":"application/json"},body:JSON.stringify(body)});
function mock(t,{pending=true,code="123456"}={}){
 const calls={sql:[],http:[]};
 t.mock.method(Pool.prototype,"connect",async()=>({release(){},async query(sql,values=[]){calls.sql.push({sql,values});
  if(sql.includes("reserve_verification_request"))return {rows:[{allowed:true}]};
  return {rows:pending&&sql.includes("invited_at is not null")?[{user_id:id}]:[]};}}));
 t.mock.method(globalThis,"fetch",async(url,init)=>{calls.http.push({url:String(url),method:init.method,body:init.body});
  if(String(url).endsWith("/verify"))return JSON.parse(init.body).token===code?Response.json({access_token:"link-session",user:{id,email}}):new Response("{}",{status:403});
  if(String(url).endsWith("/user")&&(init.method??"GET")==="GET")return Response.json({id,email});
  return Response.json({id,email});});
 return calls;
}
const activated=calls=>calls.sql.some(c=>c.sql.includes("set verified_at"));

test("The emailed link sets the password, activates the account once and closes the link session",async t=>{
 const calls=mock(t),r=await activateAccount(request({access_token:"link-session",password,confirmation:password}));
 assert.equal(r.status,200);assert.deepEqual(await r.json(),{email});assert.ok(activated(calls));
 assert.ok(calls.http.some(c=>c.url.endsWith("/user")&&c.method==="PUT"&&JSON.parse(c.body).password===password));
 assert.ok(calls.http.some(c=>c.url.includes("/logout")));
});
test("The 6-digit code works like the link, and a wrong code changes nothing",async t=>{
 const calls=mock(t);
 assert.equal((await activateAccount(request({email,code:"123456",password,confirmation:password}))).status,200);assert.ok(activated(calls));
 calls.sql.length=0;
 const wrong=await activateAccount(request({email,code:"000000",password,confirmation:password}));
 assert.equal(wrong.status,409);assert.equal((await wrong.json()).error.code,"INVALID_TOKEN");assert.ok(!activated(calls));
});
test("An account that is already active, closed or not invited cannot be activated",async t=>{
 const calls=mock(t,{pending:false}),r=await activateAccount(request({access_token:"link-session",password,confirmation:password}));
 assert.equal(r.status,409);assert.ok(!activated(calls));assert.ok(!calls.http.some(c=>c.method==="PUT"));
 const lookup=calls.sql.find(c=>c.sql.includes("invited_at is not null")).sql;
 for(const rule of ["customer_capability","active","closed_at is null","verified_at is null"])assert.ok(lookup.includes(rule),rule);
});
test("Short or different passwords and another origin are refused before any lookup",async t=>{
 const calls=mock(t);
 for(const body of [{password:"short",confirmation:"short"},{password,confirmation:password+"x"}])assert.equal((await activateAccount(request({access_token:"link-session",...body}))).status,422);
 assert.equal((await activateAccount(request({access_token:"link-session",password,confirmation:password},"https://other.example.invalid"))).status,403);
 assert.equal(calls.sql.length,0);assert.equal(calls.http.length,0);
});
test("Asking for a reset on an account that was never activated sends the activation link again",async t=>{
 const calls=mock(t);
 const r=await requestPasswordReset(new Request(`${process.env.STOREFRONT_ORIGIN}/api/auth/forgot-password`,{method:"POST",headers:{Origin:process.env.STOREFRONT_ORIGIN,"Content-Type":"application/json"},body:JSON.stringify({email})}),"Customer");
 assert.ok(r.status<300,String(r.status));
 assert.ok(calls.http.some(c=>decodeURIComponent(c.url).includes("redirect_to=https://store.example.invalid/activate")));
});
