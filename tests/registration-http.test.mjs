import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { test } from "node:test";
import { register, resendVerification, verifyEmail } from "../packages/auth/src/verification-http.ts";
const require=createRequire(new URL("../packages/auth/package.json",import.meta.url));
const { Pool }=require("pg");
process.env.DATABASE_URL="postgresql://weavelink_web:synthetic-only@db.example.invalid/postgres";
process.env.STOREFRONT_ORIGIN="https://storefront.example.invalid";
process.env.SUPABASE_URL="https://auth-test.supabase.co";
process.env.SUPABASE_PUBLISHABLE_KEY="sb_publishable_synthetic";
process.env.SUPABASE_AUTH_SECRET_KEY="sb_secret_synthetic";
const body={full_name:" Synthetic Customer ",email:" DEMO@example.invalid ",password:"synthetic password",confirmation:"synthetic password",role:"SystemAdmin"};
const request=(value,origin=process.env.STOREFRONT_ORIGIN)=>new Request(`${process.env.STOREFRONT_ORIGIN}/api/auth/register`,{
  method:"POST",headers:{Origin:origin,"Content-Type":"application/json"},body:JSON.stringify(value),
});
function database(t,{allowed=true,valid=true,fail=false,existing=null,pending=null}={}) {
  const calls=[];
  t.mock.method(Pool.prototype,"connect",async()=>({
    async query(sql,values=[]) {
      calls.push({sql,values});
      if(fail && sql.includes("register_customer_auth"))throw new Error("private database failure");
      if(sql.includes("reserve_registration_request"))return {rows:[{allowed}]};
      if(sql.includes("reserve_verification_request"))return {rows:[{allowed}]};
      if(sql.includes("select auth_user_id, active, customer_capability"))return {rows:existing?[existing]:[]};
      if(sql.includes("select user_id, auth_user_id, full_name"))return {rows:pending?[pending]:[]};
      if(sql.includes("register_customer_auth"))return {rows:[]};
      if(sql.includes("update app_private.users set auth_user_id"))return {rows:[],rowCount:1};
      if(sql.includes("update app_private.users set auth_user_id=$1, verified_at"))return {rows:valid?[{user_id:"synthetic-user-id"}]:[],rowCount:valid?1:0};
      return {rows:[]};
    },release(){},
  }));
  return calls;
}
function mockAuth(t,{confirmed=false,created=true}={}) {
  const calls=[];
  t.mock.method(globalThis,"fetch",async(url,init)=>{
    calls.push({url:String(url),method:init.method,body:init.body});
    if(String(url).includes("/signup?")){
      const user={id:"00000000-0000-4000-8000-000000000009",email:"demo@example.invalid",email_confirmed_at:confirmed?"2026-11-09T00:00:00Z":null,identities:created?[{identity_id:"synthetic"}]:[]};
      // Real Supabase: confirmation pending returns the bare user; an auto-confirmed signup wraps it in a session.
      return Response.json(confirmed?{access_token:"synthetic-access-token",user}:user);
    }
    if(String(url).includes("/token?grant_type=password"))return Response.json({access_token:"synthetic-access-token",user:{id:"00000000-0000-4000-8000-000000000009",email:"demo@example.invalid"}});
    if(String(url).includes("/logout?scope=local"))return new Response(null,{status:204});
    if(String(url).includes("/resend?type=signup"))return new Response(null,{status:200});
    if(String(url).endsWith("/verify"))return JSON.parse(init.body).token==="123456"&&JSON.parse(init.body).type==="email"
      ?Response.json({access_token:"synthetic-code-access-token",user:{id:"00000000-0000-4000-8000-000000000009",email:"demo@example.invalid"}}):new Response("{}",{status:403});
    if(String(url).endsWith("/user"))return Response.json({id:"00000000-0000-4000-8000-000000000009",email:"demo@example.invalid",email_confirmed_at:"2026-11-09T00:00:00Z"});
    if(String(url).includes("/logout?scope=global"))return new Response(null,{status:204});
    if(String(url).includes("/admin/users/"))return new Response(null,{status:204});
    if(String(url).includes("/admin/users"))return Response.json({id:"00000000-0000-4000-8000-000000000009",email:"demo@example.invalid",email_confirmed_at:null});
    throw new Error(`Unexpected Auth request: ${url}`);
  });
  return calls;
}

test("US-1: registration creates an Auth identity and returns no identity, password or provider token",async t=>{
  const calls=database(t);
  const auth=mockAuth(t);
  const response=await register(request(body));
  assert.equal(response.status,202);
  const payload=await response.text();
  assert.doesNotMatch(payload,/demo@example|synthetic password|token|user_id/i);
  assert.equal(response.headers.get("set-cookie"),null);
  assert.match(response.headers.get("cache-control"),/no-store/);
  const operation=calls.find(call=>call.sql.includes("register_customer_auth"));
  assert.deepEqual(operation.values,["demo@example.invalid","Synthetic Customer","00000000-0000-4000-8000-000000000009"]);
  assert.ok(auth.some(call=>call.url.includes("/signup?redirect_to=")));
  assert.ok(calls.some(call=>call.sql==="commit"));
});
test("Owner 2026-11-29: an email that is already registered is rejected as in use without Auth calls",async t=>{
  const calls=database(t,{existing:{active:true,customer_capability:true,verified_at:"2026-11-09T00:00:00Z",closed_at:null,anonymized_at:null,auth_user_id:"auth-user-id"}});
  const auth=mockAuth(t);
  const duplicate=await register(request(body));
  assert.equal(duplicate.status,409);
  const payload=await duplicate.text();
  assert.equal(JSON.parse(payload).error.code,"EMAIL_IN_USE");
  assert.doesNotMatch(payload,/demo@example|synthetic password|token|user_id/i);
  assert.equal(auth.length,0);
  assert.ok(!calls.some(call=>call.sql.includes("register_customer_auth")));
});
test("Owner 2026-11-29: a confirmed Supabase identity with a different password is reported as in use",async t=>{
  const calls=database(t);
  t.mock.method(globalThis,"fetch",async url=>{
    if(String(url).includes("/signup?"))return Response.json({id:"00000000-0000-4000-8000-000000000009",email:"demo@example.invalid",email_confirmed_at:"2026-11-09T00:00:00Z",identities:[]});
    if(String(url).includes("/token?grant_type=password"))return Response.json({error_code:"invalid_credentials"},{status:400});
    throw new Error(`Unexpected Auth request: ${url}`);
  });
  assert.equal((await register(request(body))).status,409);
  assert.ok(!calls.some(call=>call.sql.includes("register_customer_auth")));
});
test("US-1: eligible legacy pending Customer can be linked to Supabase Auth",async t=>{
  const calls=database(t,{existing:{active:true,customer_capability:true,verified_at:null,closed_at:null,anonymized_at:null,auth_user_id:null}});
  const auth=mockAuth(t);
  assert.equal((await register(request(body))).status,202);
  assert.ok(auth.some(call=>call.url.includes("/signup?redirect_to=")));
  assert.ok(calls.some(call=>call.sql.includes("register_customer_auth")));
});
test("US-1: an orphaned unconfirmed Auth identity is linked without deleting or double-resending it",async t=>{
  const calls=database(t,{existing:{active:true,customer_capability:true,verified_at:null,closed_at:null,anonymized_at:null,auth_user_id:null}});
  const auth=mockAuth(t,{created:false});
  assert.equal((await register(request(body))).status,202);
  assert.ok(calls.some(call=>call.sql.includes("register_customer_auth")));
  assert.ok(!auth.some(call=>call.method==="DELETE"||call.url.includes("/resend?type=signup")));
});
test("An existing confirmed Supabase identity proves its password before it gets a Customer profile",async t=>{
  const calls=database(t);
  const auth=mockAuth(t,{confirmed:true,created:false});
  assert.equal((await register(request(body))).status,202);
  assert.ok(calls.some(call=>call.sql.includes("register_customer_auth")));
  assert.ok(calls.some(call=>call.sql.includes("set verified_at=coalesce")));
  assert.ok(auth.some(call=>call.url.includes("/token?grant_type=password")));
  assert.ok(auth.some(call=>call.url.includes("/logout?scope=local")));
});
test("Registration rate denial does not create a user or queue email",async t=>{
  const calls=database(t,{allowed:false});
  const auth=mockAuth(t);
  assert.equal((await register(request(body))).status,429);
  assert.ok(!calls.some(call=>call.sql.includes("register_customer_auth")));
  assert.equal(auth.length,0);
});
test("US-1: CSRF, confirmation mismatch and malformed JSON never reach persistence",async t=>{
  const calls=database(t);
  assert.equal((await register(request(body,"https://evil.invalid"))).status,403);
  assert.equal((await register(request({...body,confirmation:"different"}))).status,422);
  const malformed=new Request(`${process.env.STOREFRONT_ORIGIN}/api/auth/register`,{method:"POST",headers:{Origin:process.env.STOREFRONT_ORIGIN,"Content-Type":"application/json"},body:"{"});
  assert.equal((await register(malformed)).status,400);
  assert.equal(calls.length,0);
});
test("US-1: resend is generic and account/IP limited; verification validates Supabase tokens",async t=>{
  database(t,{pending:{user_id:"synthetic-user-id",auth_user_id:"auth-user-id",full_name:"Synthetic User"}});
  const auth=mockAuth(t);
  assert.equal((await resendVerification(request({email:body.email}))).status,202);
  const verified=await verifyEmail(request({access_token:"synthetic-access-token"}));
  assert.equal(verified.status,200);
  assert.equal((await verified.json()).email,"demo@example.invalid","sign-in is pre-filled with the verified address");
  assert.ok(auth.some(call=>call.url.endsWith("/user")&&call.method==="GET"));
  assert.equal((await verifyEmail(request({email:"demo@example.invalid",code:"000000"}))).status,409);
  assert.equal((await verifyEmail(request({email:"demo@example.invalid",code:"123456"}))).status,200,"the emailed 6-digit code is equivalent to the link");
  assert.equal((await verifyEmail(request({email:"demo@example.invalid",code:"12ab"}))).status,422);
  const calls=database(t,{allowed:false});
  const deniedAuth=mockAuth(t);
  assert.equal((await resendVerification(request({email:body.email}))).status,429);
  assert.ok(!calls.some(call=>call.sql.includes("queue_email_verification")));
  assert.equal(deniedAuth.length,0);
});
test("US-1: failed identity link keeps the Auth identity so the confirmation link remains valid",async t=>{
  const calls=database(t,{fail:true});
  const auth=mockAuth(t);
  const response=await register(request(body));
  assert.equal(response.status,503);
  assert.doesNotMatch(await response.text(),/private database failure|synthetic password|postgresql/);
  assert.ok(calls.some(call=>call.sql==="rollback"));
  assert.ok(!auth.some(call=>call.method==="DELETE"&&call.url.includes("/admin/users/")));
});
