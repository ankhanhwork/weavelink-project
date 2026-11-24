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

let salesCookie;
try {
  const before=(await send("/api/system/configuration",{cookie})).body;
  assert.equal(before.backup.available,false);
  const sales=await send("/api/auth/login",{method:"POST",body:{email:"demo.user01@example.invalid",password:env.DEMO_STAFF_PASSWORD}});
  assert.equal(sales.status,200);
  salesCookie=sales.cookie;
  for(const path of ["/api/system/configuration","/api/system/logs"])assert.equal((await send(path,{cookie:salesCookie})).status,403);
  const changed={...before.values,company_phone:"+84900000000",company_address:"Synthetic acceptance address",design_service_fee_vnd:before.values.design_service_fee_vnd+1000};
  const save=(version,values,current_password)=>send("/api/system/configuration",{method:"PUT",cookie,body:{expected_version:version,values,current_password}});
  assert.equal((await save(before.version,changed,"not the password")).status,401);
  const saved=await save(before.version,changed,password);
  assert.equal(saved.status,200);
  try {
    assert.equal(saved.body.version,before.version+1);
    assert.equal((await save(before.version,before.values,password)).body.error.code,"VERSION_CONFLICT");
    const page=await (await fetch(store+"/contact")).text();
    assert.ok(page.includes("tel:+84900000000")&&page.includes(changed.company_address),"public contact values");
    const triage=await send("/api/admin/design-requests",{cookie:salesCookie});
    assert.equal(triage.body.suggested_fee_vnd,changed.design_service_fee_vnd);
    const logs=await send("/api/system/logs?action=ConfigUpdate&target_type=SystemConfig",{cookie});
    assert.equal(logs.status,200);
    assert.deepEqual(logs.body.events[0].details.keys.slice().sort(),Object.keys(changed).filter(k=>changed[k]!==before.values[k]).sort());
    assert.ok(!JSON.stringify(logs.body).match(/password|token/i));
    assert.equal((await send("/api/system/logs?severity=DEBUG",{cookie})).status,422);
  } finally {
    const restored=await save(saved.body.version,before.values,password);
    assert.equal(restored.status,200,"restore the original configuration");
    assert.deepEqual(restored.body.values,before.values);
  }
} finally {
  if(salesCookie)await send("/api/auth/logout",{method:"POST",cookie:salesCookie});
  await send("/api/auth/logout",{method:"POST",cookie});
}
console.log("PASS S49/S50: reauthentication, version conflict, public contacts, suggested fee, audit keys, role checks, original values restored");
