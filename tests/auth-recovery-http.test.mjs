import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { test } from "node:test";
import { requestPasswordReset, resetPassword } from "../packages/auth/src/recovery-http.ts";
import { tokenHash } from "../packages/auth/src/security.ts";

const require=createRequire(new URL("../packages/auth/package.json",import.meta.url));
const { Pool }=require("pg");
process.env.DATABASE_URL="postgresql://weavelink_web:synthetic-only@db.example.invalid/postgres";
process.env.STOREFRONT_ORIGIN="https://storefront.example.invalid";
process.env.STAFF_ORIGIN="https://staff.example.invalid";
process.env.SUPABASE_URL="https://auth-test.supabase.co";
process.env.SUPABASE_PUBLISHABLE_KEY="sb_publishable_synthetic";
process.env.SUPABASE_AUTH_SECRET_KEY="sb_secret_synthetic";
const authId="00000000-0000-4000-8000-000000000009";
const appUser={user_id:"00000000-0000-4000-8000-000000000001",auth_user_id:authId,full_name:"Synthetic User"};
const request=(path,portal="Customer",body,origin=portal==="Customer"?process.env.STOREFRONT_ORIGIN:process.env.STAFF_ORIGIN)=>new Request(`${portal==="Customer"?process.env.STOREFRONT_ORIGIN:process.env.STAFF_ORIGIN}/api/auth/${path}`,{
  method:"POST",headers:{Origin:origin,"Content-Type":"application/json"},body:JSON.stringify(body)});

const state = "a".repeat(64);
function database(t,{user=appUser,allowed=true,portal=null,expired=false}={}) {
  const calls=[];
  let consumed=false;
  t.mock.method(Pool.prototype,"connect",async()=>({
    async query(sql,values=[]) {
      calls.push({sql,values});
      if(sql.includes("reserve_verification_request"))return {rows:[{allowed}]};
      if(sql.includes("from app_private.users u left join app_private.staff_accounts"))return {rows:user?[user]:[]};
      if(sql.includes("from app_private.password_recovery_requests"))return {rows:!expired&&!consumed&&(!portal||values[1]===portal)&&(!values[2]||values[2]===tokenHash(state))?[{}]:[]};
      if(sql.includes("set consumed_at"))consumed=true;
      if(sql.includes("update app_private.users set auth_user_id"))return {rows:[],rowCount:1};
      if(sql.includes("update app_private.sessions"))return {rows:[],rowCount:2};
      return {rows:[]};
    },release(){},
  }));
  return calls;
}

function mockAuth(t,{sentAt=new Date().toISOString()}={}) {
  const calls=[];
  t.mock.method(globalThis,"fetch",async(url,init)=>{
    calls.push({url:String(url),method:init.method,body:init.body});
    if(String(url).endsWith("/verify"))return JSON.parse(init.body).token==="123456"&&JSON.parse(init.body).type==="recovery"
      ?Response.json({access_token:"synthetic-code-access-token",user:{id:authId,email:"demo@example.invalid"}}):new Response("{}",{status:403});
    if(String(url).includes("/recover?redirect_to="))return new Response(null,{status:200});
    if(String(url).endsWith("/user")&&init.method==="GET")return Response.json({id:authId,email:"demo@example.invalid",email_confirmed_at:"2026-11-09T00:00:00Z",recovery_sent_at:sentAt});
    if(String(url).endsWith("/user")&&init.method==="PUT")return Response.json({id:authId,email:"demo@example.invalid"});
    if(String(url).includes("/logout?scope=global"))return new Response(null,{status:204});
    throw new Error(`Unexpected Auth request: ${url}`);
  });
  return calls;
}

test("Recovery is generic for unknown identities and sends only to an eligible linked account",async t=>{
  database(t,{user:null});
  const noAuth=mockAuth(t);
  const unknown=await requestPasswordReset(request("recover","Customer",{email:"nobody@example.invalid"}),"Customer");
  assert.equal(unknown.status,202);
  assert.equal(noAuth.length,0);

  database(t);
  const auth=mockAuth(t);
  const response=await requestPasswordReset(request("recover","Customer",{email:"demo@example.invalid"}),"Customer");
  assert.equal(response.status,202);
  assert.doesNotMatch(await response.text(),/demo@example|token|user_id/i);
  const recover=auth.find(call=>call.url.includes("/recover?redirect_to="));
  assert.ok(recover);
  assert.match(decodeURIComponent(recover.url),/redirect_to=https:\/\/storefront\.example\.invalid\/reset-password/);
  const issuedState=new URL(new URL(recover.url).searchParams.get("redirect_to")).searchParams.get("state");
  assert.match(issuedState,/^[0-9a-f]{64}$/);
});

test("Reset by link or by 6-digit code changes the Supabase password and revokes app sessions",async t=>{
  const calls=database(t,{portal:"Staff"});
  const auth=mockAuth(t);
  const link={access_token:"synthetic-recovery-access-token",state,password:"a new synthetic password",confirmation:"a new synthetic password"};
  const response=await resetPassword(request("reset-password","Staff",link),"Staff");
  assert.equal(response.status,200);
  assert.doesNotMatch(await response.text(),/synthetic-recovery-access-token|demo@example/);
  assert.equal(response.headers.get("set-cookie"),null);
  assert.ok(calls.some(call=>call.sql.includes("update app_private.sessions")));
  assert.ok(auth.some(call=>call.url.endsWith("/user")&&call.method==="PUT"));
  assert.ok(auth.some(call=>call.url.includes("/logout?scope=global")));
  assert.equal((await resetPassword(request("reset-password","Staff",link),"Staff")).status,409);

  database(t,{portal:"Customer"});
  const wrong=await resetPassword(request("reset-password","Customer",{email:"demo@example.invalid",code:"000000",password:"a new synthetic password",confirmation:"a new synthetic password"}),"Customer");
  assert.equal(wrong.status,409);
  const byCode=await resetPassword(request("reset-password","Customer",{email:"demo@example.invalid",code:"123456",password:"a new synthetic password",confirmation:"a new synthetic password"}),"Customer");
  assert.equal(byCode.status,200);
});

test("A reset token older than 30 minutes is rejected even though Supabase still accepts it",async t=>{
  const calls=database(t,{expired:true});
  const auth=mockAuth(t);
  const response=await resetPassword(request("reset-password","Customer",{access_token:"old",state,password:"a new synthetic password",confirmation:"a new synthetic password"}),"Customer");
  assert.equal(response.status,409);
  assert.ok(!auth.some(call=>call.method==="PUT"));
  assert.ok(!calls.some(call=>call.sql.includes("update app_private.sessions")));
});

test("A dual-portal user's code belongs to the portal that issued it and a link requires matching state",async t=>{
  database(t,{portal:"Customer"});
  const auth=mockAuth(t);
  const passwords={password:"a new synthetic password",confirmation:"a new synthetic password"};
  assert.equal((await resetPassword(request("reset-password","Staff",{email:"demo@example.invalid",code:"123456",...passwords}),"Staff")).status,409);
  assert.equal((await resetPassword(request("reset-password","Customer",{access_token:"synthetic-token",...passwords}),"Customer")).status,409);
  assert.equal((await resetPassword(request("reset-password","Customer",{access_token:"synthetic-token",state:"b".repeat(64),...passwords}),"Customer")).status,409);
  assert.ok(!auth.some(call=>call.url.endsWith("/verify")||call.method==="PUT"));
});

test("Recovery rejects CSRF, invalid input and rate-limited reset requests",async t=>{
  database(t,{allowed:false});
  const auth=mockAuth(t);
  assert.equal((await requestPasswordReset(request("recover","Customer",{email:"demo@example.invalid"}),"Customer")).status,429);
  assert.equal((await requestPasswordReset(request("recover","Customer",{email:"bad"},"https://evil.invalid"),"Customer")).status,403);
  assert.equal((await resetPassword(request("reset-password","Customer",{access_token:"x",password:"short",confirmation:"short"}),"Customer")).status,422);
  assert.equal(auth.length,0);
});
