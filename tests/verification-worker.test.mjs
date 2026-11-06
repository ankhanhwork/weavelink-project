import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { test } from "node:test";
import { runVerificationWorker } from "../packages/auth/src/verification-worker.ts";
import { verificationToken } from "../packages/auth/src/verification.ts";
import { tokenHash } from "../packages/auth/src/security.ts";
const require=createRequire(new URL("../packages/auth/package.json",import.meta.url));
const {Pool}=require("pg");
process.env.DATABASE_URL="postgresql://weavelink_web:synthetic@db.example.invalid/postgres";
process.env.AUTH_TOKEN_DERIVATION_KEY="a".repeat(64);
process.env.OUTBOX_WORKER_SECRET="b".repeat(64);
process.env.RESEND_API_KEY="synthetic-key";
process.env.RESEND_FROM="Demo <onboarding@resend.dev>";
process.env.STOREFRONT_ORIGIN="https://store.example.invalid";
const tokenId="00000000-0000-4000-8000-000000000001";
const eventId="00000000-0000-4000-8000-000000000002";
const leaseId="00000000-0000-4000-8000-000000000003";
const call=(secret=process.env.OUTBOX_WORKER_SECRET)=>new Request("https://staff.example.invalid/api/internal/verification-mail",{method:"POST",headers:{Authorization:`Bearer ${secret}`}});
function mockDatabase(t,valid=true){
  const calls=[];
  t.mock.method(Pool.prototype,"connect",async()=>({async query(sql,values=[]){
    calls.push({sql,values});
    if(sql.includes("claim_verification_mail"))return {rows:[{outbox_event_id:eventId,lease_id:leaseId,attempt:1,token_id:tokenId,token_hash:valid?tokenHash(verificationToken(tokenId)):"0".repeat(64),recipient:"synthetic@example.invalid"}]};
    if(sql.includes("finish_verification_mail"))return {rows:[{finished:true}]};
    return {rows:[]};
  },release(){}}));
  return calls;
}
test("Worker sends a single verification message with an idempotency key then completes its lease",async t=>{
  const calls=mockDatabase(t);
  t.mock.method(globalThis,"fetch",async(url,init)=>{
    assert.equal(url,"https://api.resend.com/emails");
    assert.equal(init.headers["Idempotency-Key"],`verification/${eventId}`);
    const body=JSON.parse(init.body);
    assert.equal(body.to[0],"synthetic@example.invalid");
    assert.match(body.html,/\/verify-email#token=/);
    return new Response("{}",{status:200});
  });
  const response=await runVerificationWorker(call());
  assert.equal(response.status,200);
  assert.ok(calls.some(row=>row.sql==="set local role weavelink_mailer"));
  assert.deepEqual(calls.find(row=>row.sql.includes("finish_verification_mail")).values,[eventId,leaseId,true]);
  assert.doesNotMatch(await response.text(),/synthetic-key|synthetic@example|token=/);
});
test("Unauthorized worker request never accesses database or provider",async t=>{
  const calls=mockDatabase(t);
  t.mock.method(globalThis,"fetch",async()=>{throw new Error("must not send");});
  assert.equal((await runVerificationWorker(call("wrong"))).status,403);
  assert.equal(calls.length,0);
});
test("Provider failure or mismatched token schedules a retry without leaking details",async t=>{
  const calls=mockDatabase(t);
  t.mock.method(globalThis,"fetch",async()=>new Response("private provider error",{status:500}));
  const response=await runVerificationWorker(call());
  assert.equal(response.status,503);
  assert.deepEqual(calls.find(row=>row.sql.includes("finish_verification_mail")).values,[eventId,leaseId,false]);
  assert.doesNotMatch(await response.text(),/private provider error|synthetic-key/);
});
