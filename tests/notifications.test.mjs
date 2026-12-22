import {test} from "node:test";
import assert from "node:assert/strict";
import {createRequire} from "node:module";
import {notificationList,notificationMark,notificationOpen} from "../packages/auth/src/notifications.ts";
import {safeReturnTo} from "../packages/auth/src/security.ts";
import {readFileSync} from "node:fs";
import {translate} from "../packages/auth/src/vi-translate.ts";
const require=createRequire(new URL("../packages/auth/package.json",import.meta.url)),{Pool}=require("pg");
const actor=crypto.randomUUID(),notice=crypto.randomUUID(),requestId=crypto.randomUUID(),readAt="2026-10-30T00:00:00.000Z";
process.env.DATABASE_URL="postgresql://weavelink_web:synthetic@db.example.invalid/postgres";
process.env.STOREFRONT_ORIGIN="https://store.example.invalid";process.env.STAFF_ORIGIN="https://staff.example.invalid";
const request=(portal="Customer",body,path="/api/notifications",origin)=>new Request((portal==="Customer"?process.env.STOREFRONT_ORIGIN:process.env.STAFF_ORIGIN)+path,{method:body?"POST":"GET",headers:{Cookie:`__Host-weavelink_${portal.toLowerCase()}=`+"a".repeat(64),Origin:origin??(portal==="Customer"?process.env.STOREFRONT_ORIGIN:process.env.STAFF_ORIGIN),"Content-Type":"application/json"},...(body?{body:JSON.stringify(body)}:{})});
function db(t,{role="Customer",visible=true,route=`/design-requests/${requestId}`,session=true,owned=true}={}){const calls=[];t.mock.method(Pool.prototype,"connect",async()=>({async query(sql,args){calls.push({sql,args});if(sql.includes("resolve_session"))return {rows:session?[{user_id:actor,capability:role}]:[]};if(sql.startsWith("select count(*)"))return {rows:[{total:1,unread:1}]};if(sql.startsWith("select notification_id,title"))return {rows:[{notification_id:notice,title:"Synthetic notice",body:"No payment",target_route:route,email_delivery_state:"Pending",created_at:readAt,read_at:null}]};if(sql.startsWith("with mine as"))return {rows:sql.includes("count(*)::integer as total")?[{total:1,unread:1}]:[{notification_id:notice,title:"Synthetic notice",body:"No payment",target_route:route,email_delivery_state:"Pending",created_at:readAt,read_at:null,earlier:0}]};if(sql.startsWith("select target_route"))return {rows:owned?[{target_route:route}]:[]};if(sql.startsWith("select design_request_id"))return {rows:visible?[{id:requestId}]:[]};if(sql.startsWith("select order_id from app_private.orders"))return {rows:visible?[{order_id:requestId}]:[]};if(sql.startsWith("select order_id as id"))return {rows:visible?[{id:requestId}]:[]};if(sql.startsWith("update app_private.notifications"))return {rows:owned?[{notification_id:notice,read_at:readAt}]:[]};return {rows:[]};},release(){}}));return calls;}
test("Inbox denies guests/revoked sessions and arbitrary recipient, duplicate or unbounded filters",async t=>{
 for(const [portal,back] of [["Customer","/catalog?q=polo"],["Staff",`/admin/design-requests?request_id=${requestId}`],["Staff","/"]]){const url=`/notifications?${new URLSearchParams({return_to:back})}`;assert.equal(safeReturnTo(url,portal),url);}
 for(const back of ["https://evil.invalid/","//evil.invalid/","/notifications?return_to=/"]){const url=`/notifications?${new URLSearchParams({return_to:back})}`;assert.equal(safeReturnTo(url,"Customer"),"/catalog");}
 const calls=db(t,{session:false});assert.equal((await notificationList(new Request("https://store.example.invalid/api/notifications"),"Customer")).status,401);
 assert.equal((await notificationList(request(),"Customer")).status,401);
 for(const query of ["recipient_user_id="+actor,"page=0","page=10001","page=1&page=2","unread=true"])assert.equal((await notificationList(request("Customer",null,"/api/notifications?"+query),"Customer")).status,422);
 assert.ok(!calls.some(c=>c.sql==="set local role weavelink_notifications"));
});
test("Inbox derives recipient, batches target reauthorization, exposes no stored target URL and counts unread",async t=>{
 const calls=db(t);const r=await notificationList(request("Customer",null,"/api/notifications?unread=1"),"Customer");assert.equal(r.status,200);const b=await r.json();assert.equal(b.unread,1);assert.equal(b.notifications[0].can_open,true);assert.ok(!("target_route" in b.notifications[0]));
 assert.deepEqual(calls.find(c=>c.sql.includes("set_config('app.notice_user'")).args,[actor,"Customer"]);
 const list=calls.find(c=>c.sql.startsWith("select notification_id,title"));assert.equal(list.args[0],actor);assert.deepEqual(list.args.slice(-2),[true,0]);assert.ok(list.args[1].includes("Design request review")&&list.args[2].includes("SalesAssignment")&&list.args[3].includes("Đơn hàng mới đã được tạo."));assert.ok(!list.args[3].includes("Mẫu vật đã được gửi.")&&!list.args[3].includes("Đơn hàng đã được gửi đi.")&&!list.args[3].includes("Yêu cầu huỷ đơn đã được duyệt."));assert.equal(calls.filter(c=>c.sql.startsWith("select design_request_id")).length,1);
});
test("Order notification targets are owner-scoped and open only on the matching portal",async t=>{
 await t.test("Customer order",async t=>{db(t,{route:`/orders/${requestId}`});const r=await notificationOpen(request(),notice,"Customer");assert.equal(r.status,303);assert.equal(r.headers.get("location"),`https://store.example.invalid/orders/${requestId}`);});
 await t.test("Staff order",async t=>{db(t,{role:"SalesAdmin",route:`/admin/orders/${requestId}`});const r=await notificationOpen(request("Staff"),notice,"Staff");assert.equal(r.status,303);assert.equal(r.headers.get("location"),`https://staff.example.invalid/admin/orders/${requestId}`);});
});
test("Old Admin targets disappear for Sales after role change; missing and arbitrary targets are hidden",async t=>{
 const calls=db(t,{role:"Sales",route:`/admin/design-requests?request_id=${requestId}`});
 const b=await(await notificationList(request("Staff"),"Staff")).json();assert.equal(b.notifications[0].can_open,false);
 assert.equal((await notificationOpen(request("Staff"),notice,"Staff")).status,404);assert.ok(!calls.some(c=>c.sql.startsWith("select design_request_id")));
});
test("Open rechecks current target access and safely redirects only an owned request or current SalesAdmin triage",async t=>{
 await t.test("Customer owned",async t=>{db(t);const r=await notificationOpen(request(),notice,"Customer");assert.equal(r.status,303);assert.equal(r.headers.get("location"),`https://store.example.invalid/design-requests/${requestId}`);});
 for(const settings of [{visible:false},{owned:false},{route:"https://evil.invalid/"},{route:"//evil.invalid/"},{route:`/design-requests/${requestId}?role=Admin`}])await t.test(JSON.stringify(settings),async t=>{db(t,settings);assert.equal((await notificationOpen(request(),notice,"Customer")).status,404);});
 await t.test("Opening marks the owned notice read",async t=>{
  const calls=db(t);assert.equal((await notificationOpen(request(),notice,"Customer")).status,303);
  assert.deepEqual(calls.find(c=>c.sql.startsWith("update app_private.notifications"))?.args,[notice,actor]);
 });
 await t.test("A refused target stays unread",async t=>{
  const calls=db(t,{visible:false});assert.equal((await notificationOpen(request(),notice,"Customer")).status,404);
  assert.ok(!calls.some(c=>c.sql.startsWith("update app_private.notifications")));
 });
 await t.test("Admin",async t=>{db(t,{role:"SalesAdmin",route:`/admin/design-requests?request_id=${requestId}`});assert.equal((await notificationOpen(request("Staff"),notice,"Staff")).status,303);});
});
test("Opening an old Staff notification in a browser resumes that exact notification after sign-in",async()=>{
 const req=new Request("https://staff.example.invalid/api/notifications/"+notice+"/open",{headers:{Accept:"text/html"}});
 const response=await notificationOpen(req,notice,"Staff");
 assert.equal(response.status,303);
 assert.equal(response.headers.get("location"),"/staff/login?return_to="+encodeURIComponent(`/api/notifications/${notice}/open`));
});
test("Mark-read rejects foreign origin/client read_at, derives owner and preserves an existing read timestamp",async t=>{
 const calls=db(t);assert.equal((await notificationMark(request("Customer",{notification_id:notice},undefined,"https://evil.invalid"),"Customer")).status,403);
 assert.equal((await notificationMark(request("Customer",{notification_id:notice,read_at:readAt}),"Customer")).status,422);
 const first=await(await notificationMark(request("Customer",{notification_id:notice}),"Customer")).json();
 const second=await(await notificationMark(request("Customer",{notification_id:notice}),"Customer")).json();assert.deepEqual(first,second);
 const update=calls.find(c=>c.sql.startsWith("update app_private.notifications"));assert.ok(update.sql.includes("coalesce(read_at,now())"));assert.deepEqual(update.args,[notice,actor]);
});
test("Mark all read only updates the session owner's unread notices and rejects mixed bodies",async t=>{
 const calls=db(t);
 assert.equal((await notificationMark(request("Customer",{all:false}),"Customer")).status,422);
 assert.equal((await notificationMark(request("Customer",{all:true,notification_id:notice}),"Customer")).status,422);
 const response=await notificationMark(request("Customer",{all:true}),"Customer");assert.equal(response.status,200);
 const update=calls.find(c=>c.sql.startsWith("update app_private.notifications"));assert.ok(update.sql.includes("read_at is null"));assert.deepEqual(update.args,[actor]);
});
test("Staff inbox hides staff's own order steps, shows one row per order and reads that order together",async t=>{
 await t.test("list",async t=>{
  const calls=db(t,{role:"SalesAdmin"});assert.equal((await notificationList(request("Staff"),"Staff")).status,200);
  const grouped=calls.filter(c=>c.sql.startsWith("with mine as"));assert.equal(grouped.length,2);
  for(const c of grouped){assert.equal(c.args[0],actor);assert.equal(c.args[1],"Đơn hàng cần theo dõi");assert.ok(c.args[2].includes("Mẫu vật đã được gửi."));assert.ok(!c.args[2].includes("Mẫu vật đã được duyệt."));assert.match(c.sql,/distinct on \(grp\)/);}
 });
 await t.test("open",async t=>{
  const calls=db(t,{role:"SalesAdmin",route:`/admin/orders/${requestId}`});assert.equal((await notificationOpen(request("Staff"),notice,"Staff")).status,303);
  assert.deepEqual(calls.find(c=>c.sql.startsWith("update app_private.notifications u"))?.args,[notice,actor,"Đơn hàng cần theo dõi"]);
 });
 await t.test("customer inbox is untouched",async t=>{
  const calls=db(t);await notificationList(request(),"Customer");await notificationOpen(request(),notice,"Customer");
  assert.ok(!calls.some(c=>c.sql.startsWith("with mine as")||c.sql.startsWith("update app_private.notifications u")));
 });
});
test("Cancel notices open the order or request screen instead of the missing cancellations page",async t=>{
 for(const [stored,opened] of [[`/admin/cancellations?order=${requestId}`,`/admin/orders/${requestId}`],[`/admin/cancellations?request=${requestId}`,`/admin/design-requests?request_id=${requestId}`]])await t.test(opened,async t=>{
  db(t,{role:"SalesAdmin",route:stored});const r=await notificationOpen(request("Staff"),notice,"Staff");
  assert.equal(r.status,303);assert.equal(r.headers.get("location"),process.env.STAFF_ORIGIN+opened);
 });
});
test("Stored Vietnamese notices are readable in English and unchanged in Vietnamese",()=>{
 const source=readFileSync(new URL("../packages/domain/orders/events.ts",import.meta.url),"utf8"),notices=[...source.matchAll(/:"([^"]+)"/g)].map(m=>m[1]).filter(text=>/[À-ỹ]/.test(text));
 assert.ok(notices.length>30);
 const dynamic=["Số dư 1.234.000 VND đã quá hạn thanh toán (hạn 20/12/2026 17:00). Không phát sinh phí trễ hạn; đơn vẫn có thể thanh toán.",
  "Đơn SO-2026-0001 sắp hết hạn chờ (ngày chờ cuối 20/12/2026) mà chưa có kế hoạch may chung được duyệt. Nếu sản xuất riêng, chiết khấu 50.000 VND vẫn được giữ (ước tính −20.000 VND). Hãy xem lại trên Lập kế hoạch sản xuất.",
  "Đơn SO-2026-0001 đã hết hạn chờ (ngày chờ cuối 20/12/2026). Cần Sales Admin duyệt kế hoạch sản xuất chung hoặc riêng; đơn vẫn Confirmed và không tự chuyển. Chiết khấu giữ lại 50.000 VND (ước tính −20.000 VND); hạn tối đa 25/12/2026 không đổi.",
  "Kế hoạch sản xuất chung (Batch 7) có nguy cơ trễ hạn: đã quá ngày bắt đầu dự kiến. Hoàn thành sớm nhất 20/12/2026, hạn cam kết 18/12/2026. Hãy xem lại trên Lập kế hoạch sản xuất; hệ thống không tự đổi lịch hay bắt đầu sản xuất."];
 for(const text of ["Cập nhật đơn hàng","Đơn hàng cần theo dõi",...notices,...dynamic]){
  assert.doesNotMatch(translate(text,"en"),/[À-ỹ]/,text);
  assert.equal(translate(text,"vi"),text);
 }
 assert.match(translate(dynamic[0],"en"),/1\.234\.000 VND is overdue \(due 20\/12\/2026 17:00\)/);
});
