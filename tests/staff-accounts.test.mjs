import {test} from "node:test";
import assert from "node:assert/strict";
import {createRequire} from "node:module";
import {inviteStaff,listStaff,updateStaff,deleteStaff,invitation,staffFields} from "../apps/staff/src/lib/staff-accounts.ts";
import {tokenHash} from "../packages/auth/src/security.ts";
import {deliverStaffInvitation} from "../packages/auth/src/verification-worker.ts";
import {invitationToken} from "../packages/auth/src/verification.ts";

const require=createRequire(new URL("../packages/auth/package.json",import.meta.url)),{Pool}=require("pg");
const actor="f2a48478-cf95-5a4c-8914-242e2187b4d7",staffId="373cff83-d172-576c-b055-c0d04653d0e7";
process.env.DATABASE_URL="postgresql://weavelink_web:synthetic@db.example.invalid/postgres";
process.env.STAFF_ORIGIN="https://staff.example.invalid";
process.env.AUTH_TOKEN_DERIVATION_KEY="a".repeat(64);
process.env.SUPABASE_URL="https://auth-test.supabase.co";process.env.SUPABASE_PUBLISHABLE_KEY="sb_publishable_synthetic";process.env.SUPABASE_AUTH_SECRET_KEY="sb_secret_synthetic";
const request=(path,{method="GET",body,origin=process.env.STAFF_ORIGIN,key}={})=>new Request(process.env.STAFF_ORIGIN+path,{method,
 headers:{Cookie:`__Host-weavelink_staff=${"b".repeat(64)}`,Origin:origin,"Content-Type":"application/json",...(key?{"Idempotency-Key":key}:{})},...(body?{body:JSON.stringify(body)}:{})});

function mockDb(t,{role="SystemAdmin",fail,lookup,linked=false}={}){
 const calls=[];
 t.mock.method(Pool.prototype,"connect",async()=>({async query(sql,args){calls.push({sql,args});
  if(sql.includes("resolve_session"))return{rows:[{user_id:actor,capability:role}]};
  if(fail&&sql.includes("staff_admin_"))throw Object.assign(new Error(fail.slice(6)),{code:fail.slice(0,5)});
  if(sql.includes("staff_admin_invite"))return{rows:[{r:{staff_account_id:staffId,invitation_id:args[6],status:"Invited"}}]};
  if(sql.includes("staff_admin_"))return{rows:[{r:{staff_accounts:[],total:0}}]};
  if(sql.includes("staff_invitation_lookup"))return{rows:lookup?[lookup]:[]};
  if(sql.includes("claim_staff_invitation_mail"))return{rows:lookup?.mail?[lookup.mail]:[]};
  if(sql.includes("auth_user_id is not null"))return{rows:linked?[{}]:[]};
  return{rows:[]};},release(){}}));
 return calls;
}

test("S48 is System Admin only and never runs a staff command for other roles",async t=>{
 const calls=mockDb(t,{role:"SalesAdmin"}),response=await listStaff(request("/api/system/staff"));
 assert.equal(response.status,403);assert.equal((await response.json()).error.code,"FORBIDDEN");
 assert.ok(!calls.some(c=>c.sql.includes("staff_admin_")));
});

test("Default Staff listing excludes deleted rows before pagination; Deleted is an explicit filter",async t=>{
 const calls=mockDb(t);
 assert.equal((await listStaff(request("/api/system/staff?page=2&role=Sales"))).status,200);
 const current=calls.find(c=>c.sql.includes("visible_staff"));
 assert.match(current.sql,/s\.status<>'Deleted'/);
 assert.match(current.sql,/count\(\*\) from visible_staff/);
 assert.deepEqual(current.args,[actor,"Sales",null,2,20]);
 assert.equal((await listStaff(request("/api/system/staff?status=Deleted"))).status,200);
 assert.equal(calls.find(c=>c.sql.includes("staff_admin_list")).args[2],"Deleted");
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

const authId="00000000-0000-4000-8000-000000000009";
function mockAuth(t,{email}){
 const calls=[];
 t.mock.method(globalThis,"fetch",async(url,init)=>{const path=String(url).split("/auth/v1/")[1],body=init.body?JSON.parse(init.body):{};calls.push({path,method:init.method,body});
  if(path==="verify")return body.token==="123456"&&body.type==="invite"?Response.json({access_token:"session",user:{id:authId,email}}):new Response("{}",{status:403});
  if(path==="user")return init.method==="PUT"?Response.json({id:authId,email}):Response.json({id:authId,email});
  if(path.startsWith("logout"))return new Response(null,{status:204});
  if(path.startsWith("invite"))return email==="buyer@example.invalid"?new Response("{}",{status:422}):Response.json({id:authId,email});
  if(path.startsWith("otp"))return Response.json({});
  throw new Error("Unexpected Supabase Auth request: "+path);});
 return calls;
}

test("invitation acceptance: the emailed code or link proves the email; new identities set their Supabase password",async t=>{
 const token="c".repeat(64);
 let calls=mockDb(t,{lookup:{email:"new@example.invalid",full_name:"New",role:"Sales",has_password:false,auth_user_id:null}});
 let auth=mockAuth(t,{email:"new@example.invalid"});
 const short=await invitation(request("/api/staff/invitation",{method:"POST",body:{token,action:"accept",code:"123456",password:"short",confirmation:"short"}}));
 assert.equal(short.status,422);assert.ok((await short.json()).error.field_errors.password);
 assert.ok(!auth.some(c=>c.path==="verify"),"a code is not consumed while the password is invalid");
 assert.equal((await invitation(request("/api/staff/invitation",{method:"POST",body:{token,action:"accept",code:"000000",password:"long enough secret",confirmation:"long enough secret"}}))).status,409);
 const ok=await invitation(request("/api/staff/invitation",{method:"POST",body:{token,action:"accept",code:"123456",password:"long enough secret",confirmation:"long enough secret"}}));
 assert.equal(ok.status,200);
 assert.equal(calls.find(c=>c.sql.includes("staff_accept_invitation")).args[1],authId);
 assert.deepEqual(auth.find(c=>c.path==="user"&&c.method==="PUT").body,{password:"long enough secret"});
 t.mock.restoreAll();
 calls=mockDb(t,{lookup:{email:"buyer@example.invalid",full_name:"Buyer",role:"Sales",has_password:true,auth_user_id:"00000000-0000-4000-8000-000000000001"}});
 auth=mockAuth(t,{email:"buyer@example.invalid"});
 assert.equal((await invitation(request("/api/staff/invitation",{method:"POST",body:{token,action:"accept",access_token:"session"}}))).status,409,"a different Supabase identity cannot accept");
 assert.ok(!calls.some(c=>c.sql.includes("staff_accept_invitation")));
 assert.ok(!auth.some(c=>c.method==="PUT"),"an existing identity keeps its password");
});

test("invitation delivery goes through Supabase Auth; an existing identity receives a sign-in code instead",async t=>{
 const id="00000000-0000-4000-8000-0000000000aa";
 for(const email of ["new@example.invalid","buyer@example.invalid"]){
  const calls=mockDb(t,{lookup:{mail:{outbox_event_id:id,lease_id:id,invitation_id:id,token_hash:tokenHash(invitationToken(id)),recipient:email,role:"Sales"}}}),auth=mockAuth(t,{email});
  assert.equal(await deliverStaffInvitation(id),"Delivered");
  assert.equal(calls.find(c=>c.sql.includes("finish_staff_invitation_mail")).args[2],true);
  assert.ok(auth[0].path.startsWith("invite?redirect_to="+encodeURIComponent(`${process.env.STAFF_ORIGIN}/staff/invitation?token=${invitationToken(id)}`)));
  assert.equal(auth.some(c=>c.path.startsWith("otp")),email==="buyer@example.invalid");
  t.mock.restoreAll();
 }
});

test("an already linked invitee goes straight to the sign-in code on resend",async t=>{
 const id="00000000-0000-4000-8000-0000000000ab",email="buyer@example.invalid";
 mockDb(t,{linked:true,lookup:{mail:{outbox_event_id:id,lease_id:id,invitation_id:id,token_hash:tokenHash(invitationToken(id)),recipient:email}}});
 const calls=mockAuth(t,{email});
 assert.equal(await deliverStaffInvitation(id),"Delivered");
 assert.equal(calls.length,1);
 assert.ok(calls[0].path.startsWith("otp?"));
 assert.equal(calls[0].body.create_user,false);
});
