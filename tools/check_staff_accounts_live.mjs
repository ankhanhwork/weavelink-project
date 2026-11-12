// Live localhost check for S48 / MFG-03 against the development database (leaves one synthetic Deleted staff record).
// Needs the Staff app on STAFF_ORIGIN and DEMO_SYSTEM_ADMIN_PASSWORD / DEMO_SALES_ADMIN_PASSWORD (or DEMO_STAFF_PASSWORD) / AUTH_TOKEN_DERIVATION_KEY in .env.
import {readFileSync} from "node:fs";
import {createHmac,randomUUID} from "node:crypto";
import assert from "node:assert/strict";

const env=Object.fromEntries(readFileSync(new URL("../.env",import.meta.url),"utf8").split(/\r?\n/).filter(l=>/^[A-Z0-9_]+=/.test(l)).map(l=>[l.slice(0,l.indexOf("=")),l.slice(l.indexOf("=")+1).replace(/\s+#.*$/,"").trim().replace(/^["']|["']$/g,"")]));
const origin=env.STAFF_ORIGIN;
const send=async(path,{method="GET",body,cookie,key}={})=>{const r=await fetch(origin+path,{method,headers:{Origin:origin,"Content-Type":"application/json",...(cookie?{Cookie:cookie}:{}),...(key?{"Idempotency-Key":key}:{})},...(body?{body:JSON.stringify(body)}:{})});
  return {status:r.status,cookie:(r.headers.get("set-cookie")||"").split(";")[0],body:await r.json().catch(()=>null)};};
const login=async(email,password)=>{const r=await send("/api/auth/login",{method:"POST",body:{email,password}});return r.status===200?{cookie:r.cookie,return_to:r.body.return_to}:{status:r.status};};

const admin=await login("demo.user03@example.invalid",env.DEMO_SYSTEM_ADMIN_PASSWORD);
assert.equal(admin.return_to,"/system/staff","System Admin lands on S48");
const salesAdmin=await login("demo.user01@example.invalid",env.DEMO_SALES_ADMIN_PASSWORD??env.DEMO_STAFF_PASSWORD);
if(salesAdmin.cookie)assert.equal((await send("/api/system/staff",{cookie:salesAdmin.cookie})).status,403,"Sales Admin cannot open S48");
else console.log(`SKIP Sales Admin denial: demo Sales Admin sign-in returned ${salesAdmin.status}`);

const list=await send("/api/system/staff?status=Active",{cookie:admin.cookie});
assert.equal(list.status,200);assert.ok(list.body.staff_accounts.every(s=>s.status==="Active"));
const me=list.body.staff_accounts.find(s=>s.work_email==="demo.user03@example.invalid");
const self=await send(`/api/system/staff/${me.staff_account_id}`,{method:"PATCH",cookie:admin.cookie,body:{expected_version:me.version,role:"Sales"}});
assert.equal(self.body.error.code,"LAST_ADMIN");

const email=`staff.check.${Date.now()}@example.invalid`,key=randomUUID(),invite={full_name:"Synthetic Live Check",work_email:email,role:"Sales"};
const created=await send("/api/system/staff",{method:"POST",cookie:admin.cookie,key,body:invite});
assert.equal(created.status,201);assert.equal(created.body.status,"Invited");
const replay=await send("/api/system/staff",{method:"POST",cookie:admin.cookie,key,body:invite});
assert.equal(replay.body.staff_account_id,created.body.staff_account_id,"idempotent replay");
console.log(`invite delivery: ${created.body.delivery_status}`);

const token=createHmac("sha256",Buffer.from(env.AUTH_TOKEN_DERIVATION_KEY,"hex")).update(`StaffInvitation:Staff:${created.body.invitation_id}`).digest("hex");
assert.equal((await send("/api/staff/invitation",{method:"POST",body:{token,action:"lookup"}})).body.email,email);
const password=randomUUID();
assert.equal((await send("/api/staff/invitation",{method:"POST",body:{token,action:"accept",password,confirmation:password}})).status,200);
assert.equal((await send("/api/staff/invitation",{method:"POST",body:{token,action:"accept",password,confirmation:password}})).status,409,"single use");
const staff=await login(email,password);
assert.equal((await send("/api/auth/session",{cookie:staff.cookie})).body.capability,"Sales");

let row=(await send(`/api/system/staff/${created.body.staff_account_id}`,{cookie:admin.cookie})).body;
row=(await send(`/api/system/staff/${row.staff_account_id}`,{method:"PATCH",cookie:admin.cookie,body:{expected_version:row.version,status:"Suspended"}})).body;
assert.equal(row.status,"Suspended");
assert.equal((await send("/api/auth/session",{cookie:staff.cookie})).status,401,"suspension revokes the session");
const stale=await send(`/api/system/staff/${row.staff_account_id}`,{method:"PATCH",cookie:admin.cookie,body:{expected_version:row.version-1,status:"Active"}});
assert.equal(stale.body.error.code,"VERSION_CONFLICT");
row=(await send(`/api/system/staff/${row.staff_account_id}`,{method:"PATCH",cookie:admin.cookie,body:{expected_version:row.version,status:"Active"}})).body;
const wrong=await send(`/api/system/staff/${row.staff_account_id}/delete`,{method:"POST",cookie:admin.cookie,key:randomUUID(),body:{expected_version:row.version,confirmation:"someone@example.invalid"}});
assert.equal(wrong.body.error.code,"CONFIRMATION_MISMATCH");
const removed=await send(`/api/system/staff/${row.staff_account_id}/delete`,{method:"POST",cookie:admin.cookie,key:randomUUID(),body:{expected_version:row.version,confirmation:email}});
assert.equal(removed.body.status,"Deleted");
assert.ok([401,429].includes((await login(email,password)).status),"deleted staff cannot sign in");
for(const c of [admin.cookie,salesAdmin.cookie].filter(Boolean))await send("/api/auth/logout",{method:"POST",cookie:c});
console.log("PASS S48: System Admin landing, role gate, last-admin guard, idempotent invite, single-use acceptance, suspend/revoke, stale version, confirmed soft delete");
