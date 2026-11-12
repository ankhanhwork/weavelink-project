// Live localhost check for S49/S50 (MFG-12) against the dev database. Saves one configuration change and then restores
// the previous values, so two new versions, two audit events and admin notices remain. Needs both apps running.
import {readFileSync} from "node:fs";
import assert from "node:assert/strict";

const env=Object.fromEntries(readFileSync(new URL("../.env",import.meta.url),"utf8").split(/\r?\n/).filter(l=>/^[A-Z0-9_]+=/.test(l)).map(l=>[l.slice(0,l.indexOf("=")),l.slice(l.indexOf("=")+1).replace(/\s+#.*$/,"").trim().replace(/^["']|["']$/g,"")]));
const staff=env.STAFF_ORIGIN,store=env.STOREFRONT_ORIGIN,password=env.DEMO_SYSTEM_ADMIN_PASSWORD;
const send=async(path,{method="GET",body,cookie}={})=>{const r=await fetch(staff+path,{method,headers:{Origin:staff,"Content-Type":"application/json",...(cookie?{Cookie:cookie}:{})},...(body?{body:JSON.stringify(body)}:{})});
  return {status:r.status,cookie:(r.headers.get("set-cookie")||"").split(";")[0],body:await r.json().catch(()=>null)};};
const login=await send("/api/auth/login",{method:"POST",body:{email:"demo.user03@example.invalid",password}});
assert.equal(login.status,200,"System Admin sign-in");const cookie=login.cookie;

const before=(await send("/api/system/configuration",{cookie})).body;
assert.equal(before.backup.available,false);
const changed={...before.values,company_phone:"+84900000000",design_service_fee_vnd:before.values.design_service_fee_vnd+1000};
assert.equal((await send("/api/system/configuration",{method:"PUT",cookie,body:{expected_version:before.version,values:changed,current_password:"not the password"}})).status,401,"reauthentication");
const saved=await send("/api/system/configuration",{method:"PUT",cookie,body:{expected_version:before.version,values:changed,current_password:password}});
assert.equal(saved.status,200);assert.equal(saved.body.version,before.version+1);
assert.equal((await send("/api/system/configuration",{method:"PUT",cookie,body:{expected_version:before.version,values:before.values,current_password:password}})).body.error.code,"VERSION_CONFLICT");
const page=await (await fetch(`${store}/contact`)).text();
assert.ok(page.includes("tel:+84900000000")&&page.includes("090 000 0000"),"Storefront contact page shows the saved phone");

const logs=await send(`/api/system/logs?action=ConfigUpdate&target_type=SystemConfig`,{cookie});
assert.equal(logs.status,200);assert.deepEqual(logs.body.events[0].details.keys,["company_phone","design_service_fee_vnd"]);
assert.ok(!JSON.stringify(logs.body).match(/password|token/i),"no secrets in log rows");
assert.equal((await send("/api/system/logs?severity=DEBUG",{cookie})).status,422);

const restored=await send("/api/system/configuration",{method:"PUT",cookie,body:{expected_version:saved.body.version,values:before.values,current_password:password}});
assert.equal(restored.body.version,before.version+2);assert.deepEqual(restored.body.values,before.values);
await send("/api/auth/logout",{method:"POST",cookie});
console.log("PASS S49/S50: reauthenticated versioned save, stale version, Storefront contact wiring, audit search with key names only, DEBUG rejected, values restored");
