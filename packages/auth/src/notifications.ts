import "server-only";
import type {PoolClient} from "pg";
import {withAuthConnection} from "./database.ts";
import {failure,headers,originFor,readBody} from "./http.ts";
import {readSessionToken,sameOrigin,tokenHash} from "./security.ts";
import type {Portal} from "./security.ts";
const uuid=/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i;
type Actor={user_id:string;capability:string};
async function recipient(request:Request,portal:Portal,operation:(client:PoolClient,actor:Actor)=>Promise<Response>){
  const token=readSessionToken(request.headers.get("cookie"),portal);
  if(!token)return failure(401,"AUTHENTICATION_REQUIRED","Please sign in.");
  try{return await withAuthConnection(async client=>{
    const actor=(await client.query("select user_id,capability from app_private.resolve_session($1,$2)",[tokenHash(token),portal])).rows[0] as Actor|undefined;
    if(!actor)return failure(401,"AUTHENTICATION_REQUIRED","Your session has ended. Sign in again.");
    await client.query("set local role weavelink_notifications");
    await client.query("select set_config('app.notice_user',$1,true),set_config('app.notice_capability',$2,true)",[actor.user_id,actor.capability]);
    return operation(client,actor);
  });}catch{return failure(503,"NOTIFICATIONS_UNAVAILABLE","Notifications are temporarily unavailable. Try again.");}
}
// Only news the reader did not cause or has to act on is shown; everything else stays stored but hidden (old rows too).
const lateEvents=["Thiết kế số đã được duyệt.","Khách hàng đã xác nhận hợp đồng demo.","Đã ghi nhận xác nhận nhận hàng.","Yêu cầu hoàn tiền mô phỏng đã được tạo.","Thanh toán mô phỏng chưa thành công.","Đơn hàng của bạn vừa được cập nhật."];
const customerHidden={titles:["Design request review"],types:["SalesAssignment","SystemConfigActivated"],bodies:[...lateEvents,
  "Đơn hàng mới đã được tạo.","Dony bắt đầu chuẩn bị mẫu vật.","Mẫu vật đã được duyệt.","Khách hàng yêu cầu chỉnh sửa mẫu.","Báo giá mẫu mới đã được xác nhận.","Thanh toán mô phỏng đã thành công.",
  "Dony đã lên lịch sản xuất cho đơn hàng của bạn.","Kế hoạch sản xuất của đơn hàng đã được chốt.","Dony đã duyệt kế hoạch sản xuất riêng cho đơn hàng của bạn.","Khách hàng gửi yêu cầu huỷ đơn.","Khách hàng đã rút yêu cầu huỷ đơn."]};
const staffHiddenTypes=["DesignRequestCancelled","SystemConfigActivated"];
// Cancel notices written by the database point at a screen that does not exist; the order or request screen holds the action.
const screenRoute=(route:unknown)=>typeof route==="string"?route.replace(/^\/admin\/cancellations\?order=/,"/admin/orders/").replace(/^\/admin\/cancellations\?request=/,"/admin/design-requests?request_id="):route;
function targetId(stored:unknown,portal:Portal,actor:Actor){
  const route=screenRoute(stored);
  if(typeof route!=="string"||route.length>200)return null;
  if(portal==="Staff"&&(actor.capability==="Sales"||actor.capability==="SalesAdmin")){const m=route.match(/^\/consultant\/pipeline\?lead=([a-f0-9-]{36})$/i);if(m)return ["pipeline",m[1]];}
  // The design review page checks ownership itself.
  if(portal==="Customer"&&actor.capability==="Customer"){const d=route.match(/^\/designs\/([a-f0-9-]{36})\?tab=feedback$/i);if(d)return ["designs",d[1]];const m=route.match(/^\/(design-requests|orders)\/([a-f0-9-]{36})$/i);return m?[m[1],m[2]]:null;}
  if(portal==="Staff"&&actor.capability==="SalesAdmin"){const m=route.match(/^\/admin\/(design-requests\?request_id=|orders\/|production-planning\?order=)([a-f0-9-]{36})$/i);return m?[m[1],m[2]]:null;}
  return null;
}
// Staff inbox. Order steps that Dony staff perform themselves are not news to them, and every other update of one order
// shares a single row (newest first). Rows stay in the table; this only shapes what the Staff bell shows.
const staffOrderTitle="Đơn hàng cần theo dõi";
const staffOwnSteps=[...lateEvents,"Hợp đồng demo đã sẵn sàng để xem.","Đã tự động xác nhận nhận hàng sau 3 ngày kể từ khi Dony xác minh giao hàng.","Báo giá vòng mẫu mới đang chờ xác nhận.","Hoàn tiền mô phỏng đã thành công.","Đơn đã đóng. Phí thiết kế và phí mẫu cần được thanh toán.","Yêu cầu huỷ đơn đã được duyệt.","Yêu cầu huỷ đơn bị từ chối. Mở đơn để xem lý do.","Đơn của bạn không còn may chung đợt. Mở đơn để xem chi tiết.","Dony bắt đầu chuẩn bị mẫu vật.","Mẫu vật đã được gửi.","Dony sẽ làm lại mẫu theo trao đổi với khách hàng.","Đơn hàng đã bắt đầu sản xuất.","Đơn hàng đã được gửi đi.","Kế hoạch sản xuất của đơn hàng đã được chốt.","Dony đã lên lịch sản xuất cho đơn hàng của bạn.","Dony đã ghi nhận chứng từ giao hàng."];
const staffGroups=`with mine as (select n.*,case when n.title=$2 then n.target_route else n.notification_id::text end as grp
    from app_private.notifications n where n.recipient_user_id=$1 and not (n.title=$2 and n.body=any($3::text[])) and not (n.type=any($4::text[]))),
  latest as (select distinct on (grp) *,count(*) over(partition by grp) as size,count(*) filter(where read_at is null) over(partition by grp) as unread_in
    from mine order by grp,created_at desc,notification_id desc)`;
async function staffPage(client:PoolClient,actor:Actor,unreadOnly:boolean,page:number){
  const base=[actor.user_id,staffOrderTitle,staffOwnSteps,staffHiddenTypes];
  const counts=(await client.query(`${staffGroups} select count(*)::integer as total,count(*) filter(where unread_in>0)::integer as unread from latest`,base)).rows[0];
  const rows=(await client.query(`${staffGroups} select l.notification_id,
      case when l.type='DesignFeeAccepted' then 'Design fee accepted' else coalesce(o.order_number||' · '||o.buyer_legal_name,l.title) end as title,
      case when l.type='DesignFeeAccepted' then 'The Customer accepted the design fee. Work on the design can start.' else l.body end as body,
      l.target_route,l.email_delivery_state,l.created_at,case when l.unread_in=0 then l.read_at end as read_at,(l.size-1)::integer as earlier
    from latest l left join app_private.orders o on l.title=$2 and '/admin/orders/'||o.order_id::text=l.target_route
    where $5::boolean=false or l.unread_in>0 order by l.created_at desc,l.notification_id desc limit 20 offset $6`,[...base,unreadOnly,(page-1)*20])).rows;
  return {counts,rows};
}
// Reading or opening the row of an order reads all of that order's updates.
async function markStaffGroup(client:PoolClient,actor:Actor,id:string){
  await client.query(`update app_private.notifications u set read_at=now() from app_private.notifications n
    where n.notification_id=$1 and n.recipient_user_id=$2 and n.title=$3 and u.recipient_user_id=$2 and u.title=$3 and u.target_route=n.target_route and u.read_at is null`,[id,actor.user_id,staffOrderTitle]);
}
/** The code that tells the reader which order or design request a notification is about. */
export function notificationReference(target:string[]|null,orderNumber?:string){
  if(!target)return null;
  const [kind,id]=target;
  if(kind==="designs")return null;
  if(kind.startsWith("design-requests"))return `YC-${id.slice(0,8).toUpperCase()}`;
  return kind==="pipeline"?`KH-${id.slice(0,8).toUpperCase()}`:orderNumber??null;
}
export async function notificationList(request:Request,portal:Portal){
  const p=new URL(request.url).searchParams,page=Number(p.get("page")??1),unread=p.get("unread");
  if([...p.keys()].some(k=>!["page","unread"].includes(k)||p.getAll(k).length!==1)||!Number.isInteger(page)||page<1||page>10000||(unread!==null&&unread!=="1"))return failure(422,"INVALID_FILTER","Choose All or Unread and a valid page.");
  return recipient(request,portal,async(client,actor)=>{
    const customerShown="not (title=any($2::text[]) or type=any($3::text[]) or body=any($4::text[]))";
    const customerArgs=[actor.user_id,customerHidden.titles,customerHidden.types,customerHidden.bodies];
    const {counts,rows}=portal==="Staff"?await staffPage(client,actor,unread==="1",page):{
      counts:(await client.query(`select count(*)::integer as total,count(*) filter(where read_at is null)::integer as unread from app_private.notifications where recipient_user_id=$1 and ${customerShown}`,customerArgs)).rows[0],
      rows:(await client.query(`select notification_id,title,body,target_route,email_delivery_state,created_at,read_at
      from app_private.notifications where recipient_user_id=$1 and ${customerShown} and ($5::boolean=false or read_at is null)
      order by created_at desc,notification_id desc limit 20 offset $6`,[...customerArgs,unread==="1",(page-1)*20])).rows};
    const targets=rows.map(n=>targetId(n.target_route,portal,actor)).filter((target):target is [string,string]=>!!target&&uuid.test(target[1]));
    const requestIds=targets.filter(([kind])=>kind==="design-requests"||kind.startsWith("design-requests?")).map(([,id])=>id);
    const orderIds=targets.filter(([kind])=>kind==="orders"||kind==="orders/"||kind==="production-planning?order=").map(([,id])=>id);
    const allowed=new Set<string>(targets.filter(([kind])=>kind==="designs").map(([,id])=>id));
    const leadIds=targets.filter(([kind])=>kind==="pipeline").map(([,id])=>id);
    if(leadIds.length)(await client.query("select consultation_id as id from app_private.sales_consultations where consultation_id=any($1::uuid[])",[leadIds])).rows.forEach(r=>allowed.add(r.id));
    if(requestIds.length)(await client.query("select design_request_id as id from app_private.design_requests where design_request_id=any($1::uuid[])",[requestIds])).rows.forEach(r=>allowed.add(r.id));
    const numbers=new Map<string,string>();
    if(orderIds.length)(await client.query("select order_id as id,order_number from app_private.orders where order_id=any($1::uuid[])",[orderIds])).rows.forEach(r=>{allowed.add(r.id);numbers.set(r.id,r.order_number);});
    return Response.json({notifications:rows.map(({target_route,...n})=>{const target=targetId(target_route,portal,actor),number=numbers.get(target?.[1]??"");
      // The grouped Staff order row already starts its title with the order number.
      return {...n,reference:number&&String(n.title).startsWith(number)?null:notificationReference(target,number),can_open:allowed.has(target?.[1]??"")};}),total:unread==="1"?counts.unread:counts.total,unread:counts.unread,page,page_size:20},{headers});
  });
}
export async function notificationMark(request:Request,portal:Portal){
  try{if(!sameOrigin(request.headers.get("origin"),originFor(portal)))return failure(403,"ORIGIN_DENIED","This request is not allowed.");}catch{return failure(503,"NOTIFICATIONS_UNAVAILABLE","Notifications are temporarily unavailable.");}
  let body:Record<string,unknown>;try{body=await readBody(request,1024);}catch{return failure(400,"INVALID_REQUEST","Use a bounded JSON object.");}
  // {all:true} marks every own unread notice read (same idempotent read_at write, scoped to the session owner).
  const all=Object.keys(body).length===1&&body.all===true;
  if(!all&&(Object.keys(body).length!==1||typeof body.notification_id!=="string"||!uuid.test(body.notification_id)))return failure(422,"INVALID_NOTIFICATION","Choose a notification UUID.");
  return recipient(request,portal,async(client,actor)=>{
    if(all){const {rowCount}=await client.query("update app_private.notifications set read_at=now() where recipient_user_id=$1 and read_at is null",[actor.user_id]);return Response.json({marked:rowCount??0},{headers});}
    const row=(await client.query("update app_private.notifications set read_at=coalesce(read_at,now()) where notification_id=$1 and recipient_user_id=$2 returning notification_id,read_at",[body.notification_id,actor.user_id])).rows[0];
    if(row&&portal==="Staff")await markStaffGroup(client,actor,body.notification_id as string);
    return row?Response.json(row,{headers}):failure(404,"NOT_FOUND","Notification not found.");
  });
}
export async function notificationOpen(request:Request,id:string,portal:Portal){
  if(!uuid.test(id))return failure(404,"NOT_FOUND","Notification not found.");
  const response=await recipient(request,portal,async(client,actor)=>{
    const row=(await client.query("select target_route from app_private.notifications where notification_id=$1 and recipient_user_id=$2",[id,actor.user_id])).rows[0];
    const target=targetId(row?.target_route,portal,actor);
    if(!target||!uuid.test(target[1])||!(target[0]==="designs"||(await client.query(target[0]==="pipeline"?"select consultation_id from app_private.sales_consultations where consultation_id=$1":target[0].startsWith("design-requests")?"select design_request_id from app_private.design_requests where design_request_id=$1":"select order_id from app_private.orders where order_id=$1",[target[1]])).rows[0]))return failure(404,"NOT_FOUND","This notification target is unavailable or no longer accessible.");
    // S13: opening a notification is what marks it read.
    await client.query("update app_private.notifications set read_at=coalesce(read_at,now()) where notification_id=$1 and recipient_user_id=$2",[id,actor.user_id]);
    if(portal==="Staff")await markStaffGroup(client,actor,id);
    return new Response(null,{status:303,headers:{...headers,Location:originFor(portal)+screenRoute(row.target_route)}});
  });
  if(portal==="Staff"&&response.status===401&&request.headers.get("accept")?.includes("text/html")){
    const path=`/api/notifications/${id}/open`;
    return new Response(null,{status:303,headers:{...headers,Location:`/staff/login?return_to=${encodeURIComponent(path)}`}});
  }
  return response;
}
