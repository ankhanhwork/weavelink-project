import {test} from "node:test";
import assert from "node:assert/strict";
import {createRequire} from "node:module";
import {requestFieldErrors,requestInput,requestPrefill,canCancelRequest} from "../packages/domain/design/request.ts";
import {submitRequest,cancelRequest,readRequest,listRequests,reviewSharedDesign} from "../apps/storefront/src/lib/design-requests.ts";
import {triageRequests} from "../apps/staff/src/lib/design-request-triage.ts";
import {safeReturnTo} from "../packages/auth/src/security.ts";
const require=createRequire(new URL("../packages/auth/package.json",import.meta.url)),{Pool}=require("pg");
const actor=crypto.randomUUID(),product=crypto.randomUUID(),pv=crypto.randomUUID(),id=crypto.randomUUID(),asset=crypto.randomUUID();
process.env.DATABASE_URL="postgresql://weavelink_web:synthetic@db.example.invalid/postgres";
process.env.STOREFRONT_ORIGIN="https://store.example.invalid";
const cookie="__Host-weavelink_customer="+"a".repeat(64),staffCookie="__Host-weavelink_staff="+"b".repeat(64);
const input={product_id:product,buyer_type:"Individual",requirements:"Synthetic garment design request",requested_deadline:"2026-11-03",attachment_ids:[asset],contact_phone:"0900000000",contact_email:"buyer@synthetic.invalid"};
const req=(body,path="/api/design-requests",session=cookie,key=crypto.randomUUID())=>new Request("https://store.example.invalid"+path,{method:body?"POST":"GET",headers:{Origin:"https://store.example.invalid",Cookie:session,"Content-Type":"application/json","Idempotency-Key":key},...(body?{body:JSON.stringify(body)}:{})});
function db(t,override=()=>undefined){const calls=[];t.mock.method(Pool.prototype,"connect",async()=>({async query(sql,args){calls.push({sql,args});const custom=override(sql,args);if(custom!==undefined)return {rows:custom};if(sql.includes("resolve_session"))return {rows:[{user_id:actor,capability:"Customer"}]};if(sql.includes("as today"))return {rows:[{today:"2026-10-31"}]};if(sql.includes("for share of p"))return {rows:[{product_id:product,product_version_id:pv}]};if(sql.includes("as colors"))return {rows:[{}]};if(sql.startsWith("select asset_id"))return {rows:[{asset_id:asset}]};if(sql.startsWith("insert into app_private.outbox_events"))return {rows:[{outbox_event_id:crypto.randomUUID()}]};if(sql.startsWith("select state,version"))return {rows:[{state:"Submitted",version:1,assignee_staff_id:null}]};if(sql.includes("count(*)::integer as total"))return {rows:[{total:0}]};return {rows:[]};},release(){}}));return calls;}
test("Request fields use calendar dates, Unicode character bounds, distinct owned references and no client fee/actor",()=>{
 assert.equal(requestInput(input,"2026-10-31").requested_deadline,"2026-11-03");
 assert.equal(requestInput({...input,requirements:"😀".repeat(20)},"2026-10-31").requirements.length,40);
 for(const extra of [{requested_deadline:"2026-11-02"},{requested_deadline:"2027-02-29"},{requirements:"   "},{contact_phone:undefined},{contact_phone:""},{contact_email:undefined},{contact_email:"not-an-email"},{requirements:"x".repeat(5001)},{attachment_ids:[asset,asset]},{attachment_ids:Array.from({length:6},()=>crypto.randomUUID())},{fee_vnd:0},{customer_id:actor}])assert.throws(()=>requestInput({...input,...extra},"2026-10-31"));
 assert.equal(requestInput({...input,requested_deadline:"2028-02-29"},"2028-02-26").requested_deadline,"2028-02-29");
 for(const state of ["Submitted","UnderReview","FeeProposed","Approved"])assert.ok(canCancelRequest(state,null));
 for(const state of ["Assigned","InProgress","Delivered","Cancelled","Rejected"])assert.ok(!canCancelRequest(state,null));
 assert.ok(!canCancelRequest("Approved",id));
});
test("Submission commits request, reference, admin outbox/notice and retry result together without fees or assignment",async t=>{
 const calls=db(t),response=await submitRequest(req(input));assert.equal(response.status,200);const result=await response.json();assert.equal(result.state,"Submitted");assert.equal(result.fee_vnd,null);assert.equal(result.version,1);
 assert.ok(calls.some(c=>c.sql.startsWith("insert into app_private.notifications")));
 assert.ok(calls.some(c=>c.sql.startsWith("insert into app_private.design_request_assets")));
 assert.equal(calls.find(c=>c.sql.startsWith("insert into app_private.design_requests")).args[1],actor);
 assert.ok(!calls.some(c=>/insert into app_private.(orders|payments|designs)\b/.test(c.sql)));assert.equal(calls.at(-1).sql,"commit");
});
test("Notice failure rolls back submission; foreign/malformed inputs never persist a request",async t=>{
 const calls=db(t,sql=>{if(sql.startsWith("insert into app_private.notifications"))throw new Error("Outage");});
 assert.equal((await submitRequest(req(input))).status,503);assert.equal(calls.at(-1).sql,"rollback");
 const before=calls.filter(c=>c.sql.startsWith("insert into app_private.design_requests")).length;
 assert.equal((await submitRequest(req({...input,customer_id:actor}))).status,422);
 assert.equal((await submitRequest(req(input,"/api/design-requests",""))).status,401);
 assert.equal(calls.filter(c=>c.sql.startsWith("insert into app_private.design_requests")).length,before);
});
test("Exact replay bypasses changed rules, changed key payload conflicts and foreign references roll back",async t=>{
 let replay={same:true,result:{request_id:id,state:"Submitted"}},foreign=false;
 const calls=db(t,sql=>sql.includes("select payload=")?(replay?[replay]:[]):sql.startsWith("select asset_id")&&foreign?[]:undefined);
 assert.deepEqual(await(await submitRequest(req(input))).json(),replay.result);assert.ok(!calls.some(c=>c.sql.includes("for share of p")));
 replay.same=false;assert.equal((await submitRequest(req(input))).status,409);replay=null;foreign=true;
 assert.equal((await submitRequest(req(input))).status,422);assert.ok(!calls.some(c=>c.sql.startsWith("insert into app_private.design_requests")));
});
test("Request detail resolves its owned request to the design before recording an S26 approval",async t=>{
 const design=crypto.randomUUID(),calls=db(t,sql=>sql.includes("select d.design_id from app_private.designs")?[{design_id:design}]:sql.includes("review_shared_design")?[{result:{design_id:design,decision:"Approved"}}]:undefined);
 const response=await reviewSharedDesign(req({action:"approve",expected_version:1},`/api/design-requests/${id}/review`),id);
 assert.equal(response.status,200);
 const lookup=calls.find(c=>c.sql.includes("select d.design_id from app_private.designs"));
 assert.deepEqual(lookup.args,[id,actor]);
 const review=calls.find(c=>c.sql.includes("review_shared_design"));
 assert.equal(review.args[1],design);
});
test("Cancellation locks the same request, rejects assignment/stale state and records once; already Cancelled replays",async t=>{
 let state="Submitted",version=1,assigned=null;
 const calls=db(t,sql=>sql.startsWith("select state,version")?[{state,version,assignee_staff_id:assigned}]:undefined);
 assert.equal((await cancelRequest(req({expected_version:1}),id)).status,200);assert.ok(calls.some(c=>c.sql.endsWith("for update")));
 const writes=calls.filter(c=>c.sql.startsWith("update app_private.design_requests")).length;
 version=2;assert.equal((await cancelRequest(req({expected_version:1}),id)).status,409);
 version=1;assigned=crypto.randomUUID();assert.equal((await cancelRequest(req({expected_version:1}),id)).status,409);
 assigned=null;state="Rejected";assert.equal((await cancelRequest(req({expected_version:1}),id)).status,409);
 state="Cancelled";version=2;assert.equal((await cancelRequest(req({expected_version:1}),id)).status,200);
 assert.equal(calls.filter(c=>c.sql.startsWith("update app_private.design_requests")).length,writes);
});
test("Owned detail/list enforce safe IDs and filters, and Admin triage denies Customer and Sales",async t=>{
 let capability="Customer";const calls=db(t,sql=>sql.includes("resolve_session")?[{user_id:actor,capability}]:undefined);
 assert.equal((await readRequest(req(null),id)).status,404);
 assert.equal((await listRequests(req(null,"/api/designs?tab=requested"))).status,200);
 assert.equal((await listRequests(req(null,"/api/designs?tab=requested&customer_id="+actor))).status,422);
 for(const filter of ["status=Draft","status=Saved","status=Submitted&status=Cancelled"]){
  assert.equal((await listRequests(req(null,"/api/designs?tab=requested&"+filter))).status,422);
 }
 assert.equal((await listRequests(req(null,"/api/designs?tab=requested&status=Cancelled"))).status,200);
 for(const role of ["Customer","Sales","SystemAdmin"]){capability=role;assert.equal((await triageRequests(req(null,"/api/admin/design-requests",staffCookie))).status,403);}
 capability="SalesAdmin";assert.equal((await triageRequests(req(null,"/api/admin/design-requests",staffCookie))).status,200);
 assert.ok(calls.some(c=>c.sql==="set local role weavelink_design_admin"));
 for(const path of [`/design-requests/new?product_id=${product}`,`/design-requests/${id}`,"/designs?tab=requested&status=Submitted"])assert.equal(safeReturnTo(path,"Customer"),path);
 for(const path of [`/design-requests/${id}?customer_id=${actor}`,`/design-requests/new?product_id=${product}&product_id=${product}`,"//evil.invalid/design-requests/new"])assert.equal(safeReturnTo(path,"Customer"),"/catalog");
 assert.equal(safeReturnTo(`/admin/design-requests?request_id=${id}`,"Staff"),`/admin/design-requests?request_id=${id}`);
 const detailReturn=`/design-requests/${id}?${new URLSearchParams({return_to:`/designs?tab=requested&page=2&status=Submitted&product_id=${product}`})}`;
 assert.equal(safeReturnTo(detailReturn,"Customer"),detailReturn);
 assert.equal(safeReturnTo("/admin/design-requests?role=SalesAdmin","Staff"),"/admin/orders");
});
// Owner decision 2026-12-19: design changes are discussed by phone or Zalo, not on the website.
test("S26 no longer accepts revision requests or attachments",async t=>{
 const design=crypto.randomUUID(),calls=db(t,sql=>sql.includes("select d.design_id from app_private.designs")?[{design_id:design}]:sql.includes("review_shared_design")?[{result:{design_id:design}}]:undefined);
 for(const body of [{action:"revision",expected_version:1,feedback:{change_request_text:"Please change the collar color."}},{action:"approve",expected_version:1,attachment_ids:[crypto.randomUUID()]}])
  assert.equal((await reviewSharedDesign(req(body,`/api/design-requests/${id}/review`),id)).status,422);
 assert.ok(!calls.some(c=>c.sql.includes("review_shared_design")));
});

test("Staff plan 1.2 / S27: committed due shows Missing, Overdue or Set only for eligible requests", async () => {
  const { committedDueState, awaitingAssessment } = await import("../packages/domain/design/request.ts");
  const now = new Date("2026-11-27T10:00:00Z");
  assert.equal(committedDueState({ state: "Submitted", committed_due_at: null }, now), "NotYet");
  assert.equal(committedDueState({ state: "FeeProposed", committed_due_at: null }, now), "NotYet");
  // Approved without a lead owner is not eligible yet, so it is neither Missing nor Overdue.
  assert.equal(committedDueState({ state: "Approved", committed_due_at: null }, now), "NotYet");
  assert.equal(committedDueState({ state: "Assigned", committed_due_at: null }, now), "Missing");
  assert.equal(committedDueState({ state: "InProgress", committed_due_at: "2026-11-27T09:59:59Z" }, now), "Overdue");
  assert.equal(committedDueState({ state: "Assigned", committed_due_at: "2026-11-20T00:00:00Z" }, now), "Overdue");
  assert.equal(committedDueState({ state: "Assigned", committed_due_at: "2026-12-01T00:00:00Z" }, now), "Set");
  for (const state of ["Delivered", "Cancelled", "Rejected"]) assert.equal(committedDueState({ state, committed_due_at: null }, now), "Closed");
  assert.deepEqual(["Submitted", "UnderReview", "FeeProposed", "Approved"].map(awaitingAssessment), [true, true, false, false]);
});

test("retired Reseller Shop is not accepted on new design requests", ()=>{
  assert.equal(requestInput({...input,buyer_type:"BusinessBuyer"}).buyer_type,"BusinessBuyer");
  assert.throws(()=>requestInput({...input,buyer_type:"ResellerShop"}),{status:422});
});

test("The phone number is required, other contact fields are validated and a company name is kept only for a company",()=>{
 const extra={estimated_quantity:120,contact_phone:"0901 234 567",company_name:"  Synthetic Co  "};
 const company=requestInput({...input,...extra,buyer_type:"BusinessBuyer"},"2026-10-31");
 assert.deepEqual([company.estimated_quantity,company.contact_phone,company.company_name],[120,"0901234567","Synthetic Co"]);
 assert.equal(requestInput({...input,...extra},"2026-10-31").company_name,null);
 assert.equal(requestInput(input,"2026-10-31").estimated_quantity,null);
 assert.equal(requestInput(input,"2026-10-31").preferred_contact_time,"Anytime");
 assert.equal(requestInput({...input,preferred_contact_time:"Evening"},"2026-10-31").preferred_contact_time,"Evening");
 assert.throws(()=>requestInput({...input,preferred_contact_time:"Midnight"},"2026-10-31"),{status:422});
 for(const bad of [{estimated_quantity:0},{estimated_quantity:1.5},{contact_phone:"abc"},{contact_phone:12345678},{company_name:"x".repeat(201)}])assert.throws(()=>requestInput({...input,...bad},"2026-10-31"),{status:422});
});
test("The form marks every missing or invalid field at once, by the server's own rules",()=>{
 const good={buyer_type:"Individual",contact_phone:"0901 234 567",contact_email:" buyer@synthetic.invalid ",estimated_quantity:"",requirements:"Logo on the chest",requested_deadline:""},today="2026-10-31";
 assert.deepEqual(requestFieldErrors(good,today),{});
 assert.deepEqual(Object.keys(requestFieldErrors({...good,buyer_type:"",contact_phone:"",contact_email:"",requirements:" "},today)),["buyer_type","contact_phone","contact_email","requirements"]);
 assert.deepEqual(requestFieldErrors({...good,requested_deadline:"2026-11-03",estimated_quantity:"120"},today),{});
 for(const [field,value] of [["requested_deadline","2026-11-02"],["estimated_quantity","0"],["estimated_quantity","1.5"],["contact_phone","abc"],["contact_email","not-an-email"]])assert.deepEqual(Object.keys(requestFieldErrors({...good,[field]:value},today)),[field]);
});
test("Order pre-fill takes the source request first and never carries buyer identity to another buyer",()=>{
 const last={buyer_legal_name:"Old Co",buyer_tax_id:"123",billing_address:"Old street",phone:"0900000000",ward:"W1"};
 assert.deepEqual(requestPrefill("BusinessBuyer",last,{buyer_type:"BusinessBuyer",contact_phone:null,company_name:"Old Co"}),last);
 assert.deepEqual(requestPrefill("BusinessBuyer",last,{buyer_type:"BusinessBuyer",contact_phone:"0911111111",company_name:"New Co"}),{buyer_legal_name:"New Co",phone:"0911111111",contact_phone:"0911111111",ward:"W1"});
 // Someone else received the last order: their phone stays, only the buyer's own number follows the request.
 assert.deepEqual(requestPrefill("BusinessBuyer",{...last,contact_phone:"0922222222"},{buyer_type:"BusinessBuyer",contact_phone:"0911111111",company_name:null}),{...last,contact_phone:"0911111111"});
 assert.deepEqual(requestPrefill("BusinessBuyer",last,{buyer_type:"Individual",contact_phone:null,company_name:null}),{phone:"0900000000",ward:"W1"});
 assert.equal(requestPrefill(null,null,{buyer_type:"Individual",contact_phone:null,company_name:null}),null);
 // The email on the request fills the order contact email; an older request without one keeps the last order's.
 assert.equal(requestPrefill("Individual",{...last,contact_email:"old@synthetic.invalid"},{buyer_type:"Individual",contact_phone:null,contact_email:"new@synthetic.invalid",company_name:null}).contact_email,"new@synthetic.invalid");
 assert.equal(requestPrefill("Individual",{...last,contact_email:"old@synthetic.invalid"},{buyer_type:"Individual",contact_phone:null,contact_email:null,company_name:null}).contact_email,"old@synthetic.invalid");
 assert.equal(requestInput({...input,contact_email:"  buyer@synthetic.invalid "},"2026-10-31").contact_email,"buyer@synthetic.invalid");
});
