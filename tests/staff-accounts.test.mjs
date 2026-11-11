import {test} from "node:test";
import assert from "node:assert/strict";
import {createRequire} from "node:module";
import {inviteStaff,listStaff,updateStaff,deleteStaff,invitation,staffFields} from "../apps/staff/src/lib/staff-accounts.ts";
import {hashPassword,tokenHash} from "../packages/auth/src/security.ts";
import {invitationToken} from "../packages/auth/src/verification.ts";

const require=createRequire(new URL("../packages/auth/package.json",import.meta.url)),{Pool}=require("pg");
const actor="f2a48478-cf95-5a4c-8914-242e2187b4d7",staffId="373cff83-d172-576c-b055-c0d04653d0e7";
process.env.DATABASE_URL="postgresql://weavelink_web:synthetic@db.example.invalid/postgres";
process.env.STAFF_ORIGIN="https://staff.example.invalid";
process.env.AUTH_TOKEN_DERIVATION_KEY="a".repeat(64);
delete process.env.RESEND_API_KEY;
const request=(path,{method="GET",body,origin=process.env.STAFF_ORIGIN,key}={})=>new Request(process.env.STAFF_ORIGIN+path,{method,
 headers:{Cookie:`__Host-weavelink_staff=${"b".repeat(64)}`,Origin:origin,"Content-Type":"application/json",...(key?{"Idempotency-Key":key}:{})},...(body?{body:JSON.stringify(body)}:{})});

function mockDb(t,{role="SystemAdmin",fail,lookup}={}){
 const calls=[];
 t.mock.method(Pool.prototype,"connect",async()=>({async query(sql,args){calls.push({sql,args});
  if(sql.includes("resolve_session"))return{rows:[{user_id:actor,capability:role}]};
  if(fail&&sql.includes("staff_admin_"))throw Object.assign(new Error(fail.slice(6)),{code:fail.slice(0,5)});
  if(sql.includes("staff_admin_invite"))return{rows:[{r:{staff_account_id:staffId,invitation_id:args[6],status:"Invited"}}]};
  if(sql.includes("staff_admin_"))return{rows:[{r:{staff_accounts:[],total:0}}]};
  if(sql.includes("staff_invitation_lookup"))return{rows:lookup?[lookup]:[]};
  if(sql.includes("password_hash from app_private.users"))return{rows:[{password_hash:lookup?.stored}]};
  return{rows:[]};},release(){}}));
 return calls;
}

test("S48 is System Admin only and never runs a staff command for other roles",async t=>{
 const calls=mockDb(t,{role:"SalesAdmin"}),response=await listStaff(request("/api/system/staff"));
 assert.equal(response.status,403);assert.equal((await response.json()).error.code,"FORBIDDEN");
 assert.ok(!calls.some(c=>c.sql.includes("staff_admin_")));
});

test("invite requires same origin and an idempotency key, and validates internal roles only",async t=>{
 const calls=mockDb(t),body={full_name:"Synthetic Person",work_email:"person@example.invalid",role:"Sales"};
 assert.equal((await inviteStaff(request("/api/system/staff",{method:"POST",body,origin:"https://evil.invalid",key:crypto.randomUUID()}))).status,403);
 assert.equal((await inviteStaff(request("/api/system/staff",{method:"POST",body}))).status,400);
 const bad=await inviteStaff(request("/api/system/staff",{method:"POST",body:{...body,role:"Customer"},key:crypto.randomUUID()}));
 assert.equal(bad.status,422);assert.ok((await bad.json()).error.field_errors.role);
 assert.ok(!calls.some(c=>c.sql.includes("staff_admin_invite")));
});

test("invite stores only the derived token hash and reports undelivered mail as queued",async t=>{
 const calls=mockDb(t),key=crypto.randomUUID();
 const response=await inviteStaff(request("/api/system/staff",{method:"POST",key,body:{full_name:" Synthetic Person ",work_email:" Person@Example.invalid ",role:"SalesAdmin"}}));
 const out=await response.json(),call=calls.find(c=>c.sql.includes("staff_admin_invite"));
 assert.equal(response.status,201);assert.equal(out.delivery_status,"Pending");
 assert.deepEqual(call.args.slice(1,2),[key]);assert.deepEqual(call.args.slice(3,6),["Synthetic Person","person@example.invalid","SalesAdmin"]);
 assert.equal(call.args[7],tokenHash(invitationToken(call.args[6])));
 assert.ok(!call.args.includes(invitationToken(call.args[6])),"raw token must never reach the database");
});

test("database guard codes become the documented API errors",async t=>{
 mockDb(t,{fail:"WL409:LAST_ADMIN"});
 const response=await updateStaff(request(`/api/system/staff/${staffId}`,{method:"PATCH",body:{expected_version:1,role:"Sales"}}),staffId),body=await response.json();
 assert.equal(response.status,409);assert.equal(body.error.code,"LAST_ADMIN");assert.match(body.error.request_id,/^[0-9a-f-]{36}$/);
});

test("update rejects disallowed fields and Deleted status; delete needs a key and confirmation",async t=>{
 const calls=mockDb(t);
 assert.equal((await updateStaff(request(`/api/system/staff/${staffId}`,{method:"PATCH",body:{expected_version:1,company:"X"}}),staffId)).status,422);
 assert.equal((await updateStaff(request(`/api/system/staff/${staffId}`,{method:"PATCH",body:{expected_version:1,status:"Deleted"}}),staffId)).status,422);
 assert.equal((await deleteStaff(request(`/api/system/staff/${staffId}/delete`,{method:"POST",body:{expected_version:1,confirmation:"a@example.invalid"}}),staffId)).status,400);
 assert.equal((await updateStaff(request("/api/system/staff/not-a-uuid",{method:"PATCH",body:{expected_version:1,role:"Sales"}}),"not-a-uuid")).status,404);
 assert.ok(!calls.some(c=>c.sql.includes("staff_admin_")));
 assert.throws(()=>staffFields({full_name:"",work_email:"x",role:"Owner"},true),e=>e.status===422&&Object.keys(e.fields).length===3);
});

test("invitation acceptance: new identity sets a 12+ character password; existing identity must prove its password",async t=>{
 const token="c".repeat(64);
 let calls=mockDb(t,{lookup:{email:"new@example.invalid",full_name:"New",role:"Sales",has_password:false,user_id:actor}});
 const short=await invitation(request("/api/staff/invitation",{method:"POST",body:{token,action:"accept",password:"short",confirmation:"short"}}));
 assert.equal(short.status,422);assert.ok((await short.json()).error.field_errors.password);
 const ok=await invitation(request("/api/staff/invitation",{method:"POST",body:{token,action:"accept",password:"long enough secret",confirmation:"long enough secret"}}));
 assert.equal(ok.status,200);assert.match(calls.find(c=>c.sql.includes("staff_accept_invitation")).args[1],/^scrypt\$/);
 t.mock.restoreAll();
 calls=mockDb(t,{lookup:{email:"buyer@example.invalid",full_name:"Buyer",role:"Sales",has_password:true,user_id:actor,stored:await hashPassword("existing password")}});
 assert.equal((await invitation(request("/api/staff/invitation",{method:"POST",body:{token,action:"accept",password:"wrong password!"}}))).status,401);
 assert.equal((await invitation(request("/api/staff/invitation",{method:"POST",body:{token,action:"accept",password:"existing password"}}))).status,200);
 assert.equal(calls.filter(c=>c.sql.includes("staff_accept_invitation")).at(-1).args[1],undefined);
});
