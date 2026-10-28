import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { test } from "node:test";
import { register, resendVerification, verifyEmail } from "../packages/auth/src/verification-http.ts";
const require=createRequire(new URL("../packages/auth/package.json",import.meta.url));
const { Pool }=require("pg");
process.env.DATABASE_URL="postgresql://weavelink_web:synthetic-only@db.example.invalid/postgres";
process.env.STOREFRONT_ORIGIN="https://storefront.example.invalid";
process.env.AUTH_TOKEN_DERIVATION_KEY="a".repeat(64);
const body={full_name:" Synthetic Customer ",email:" DEMO@example.invalid ",password:"synthetic password",confirmation:"synthetic password",role:"SystemAdmin"};
const request=(value,origin=process.env.STOREFRONT_ORIGIN)=>new Request(`${process.env.STOREFRONT_ORIGIN}/api/auth/register`,{
  method:"POST",headers:{Origin:origin,"Content-Type":"application/json"},body:JSON.stringify(value),
});
function database(t,{allowed=true,valid=true,fail=false}={}) {
  const calls=[];
  t.mock.method(Pool.prototype,"connect",async()=>({
    async query(sql,values=[]) {
      calls.push({sql,values});
      if(fail && sql.includes("register_customer"))throw new Error("private database failure");
      if(sql.includes("reserve_registration_request"))return {rows:[{allowed}]};
      if(sql.includes("reserve_verification_request"))return {rows:[{allowed}]};
      if(sql.includes("confirm_email_verification"))return {rows:[{verified:valid}]};
      return {rows:[]};
    },release(){},
  }));
  return calls;
}
test("US-1: registration queues atomically and returns no identity, password or verification token",async t=>{
  const calls=database(t);
  const response=await register(request(body));
  assert.equal(response.status,202);
  const payload=await response.text();
  assert.doesNotMatch(payload,/demo@example|synthetic password|token|user_id/i);
  assert.equal(response.headers.get("set-cookie"),null);
  assert.match(response.headers.get("cache-control"),/no-store/);
  const operation=calls.find(call=>call.sql.includes("register_customer"));
  assert.equal(operation.values[0],"demo@example.invalid");
  assert.equal(operation.values[1],"Synthetic Customer");
  assert.match(operation.values[2],/^scrypt\$/);
  assert.equal(operation.values.length,5);
  assert.ok(calls.some(call=>call.sql==="commit"));
  const duplicate=await register(request(body));
  assert.equal(duplicate.status,202);
  assert.equal(await duplicate.text(),payload);
});
test("Registration rate denial does not create a user or queue email",async t=>{
  const calls=database(t,{allowed:false});
  assert.equal((await register(request(body))).status,429);
  assert.ok(!calls.some(call=>call.sql.includes("register_customer")));
});
test("US-1: CSRF, confirmation mismatch and malformed JSON never reach persistence",async t=>{
  const calls=database(t);
  assert.equal((await register(request(body,"https://evil.invalid"))).status,403);
  assert.equal((await register(request({...body,confirmation:"different"}))).status,422);
  const malformed=new Request(`${process.env.STOREFRONT_ORIGIN}/api/auth/register`,{method:"POST",headers:{Origin:process.env.STOREFRONT_ORIGIN,"Content-Type":"application/json"},body:"{"});
  assert.equal((await register(malformed)).status,400);
  assert.equal(calls.length,0);
});
test("US-1: resend is generic and account/IP limited; verification is purpose-bound and replay-safe",async t=>{
  database(t);
  assert.equal((await resendVerification(request({email:body.email}))).status,202);
  assert.equal((await verifyEmail(request({token:"f".repeat(64)}))).status,200);
  database(t,{valid:false});
  assert.equal((await verifyEmail(request({token:"f".repeat(64)}))).status,409);
  const calls=database(t,{allowed:false});
  assert.equal((await resendVerification(request({email:body.email}))).status,429);
  assert.ok(!calls.some(call=>call.sql.includes("queue_email_verification")));
});
test("US-1: transaction failure rolls back and returns a safe retryable dependency error",async t=>{
  const calls=database(t,{fail:true});
  const response=await register(request(body));
  assert.equal(response.status,503);
  assert.doesNotMatch(await response.text(),/private database failure|synthetic password|postgresql/);
  assert.ok(calls.some(call=>call.sql==="rollback"));
});
