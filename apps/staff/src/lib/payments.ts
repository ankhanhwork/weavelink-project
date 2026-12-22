import "server-only";
import {headers,originFor,readBody} from "@weavelink/auth/server";
import {sameOrigin} from "@weavelink/auth/security";
import {errorResponse} from "./product-admin.ts";
import {ProductError,uuid} from "./product-input.ts";
import {orderAuthorized} from "./order-operations.ts";
import {replay,remember} from "./production-planning.ts";
import {DesignError} from "../../../../packages/domain/design/model.ts";
import {maskedReference,reconciliationSummary,settlePaymentAttempt} from "../../../../packages/domain/orders/payments.ts";

// S41/S42 (MFG-06 FR-005, US-5): Sales Admin views DEPOSIT/BALANCE attempts and their refunds, and manually reconciles
// a Pending attempt with the verified simulated provider result. Pending attempts are never counted as received.
const statuses=["Pending","Succeeded","Failed"],refundStatuses=["None","Pending","Succeeded","Failed"],sorts:Record<string,string>={created_at:"a.created_at",amount_vnd:"a.amount_vnd",status:"a.status"};
const admin=(role:string)=>{if(role!=="SalesAdmin")throw new ProductError(403,"FORBIDDEN","Sales Admin access is required.");};
const day=(v:string|null)=>v&&/^\d{4}-\d{2}-\d{2}$/.test(v)&&!Number.isNaN(Date.parse(v))?v:null;
const refundOf=`(select r.status from app_private.order_refunds r where r.payment_attempt_id=a.payment_attempt_id order by r.requested_at desc limit 1)`;

export async function paymentsList(request:Request){try{return await orderAuthorized(request,async(client,_actor,role)=>{admin(role);
 const q=new URL(request.url).searchParams,purpose=q.get("purpose"),status=q.get("status"),refund=q.get("refund_status"),from=q.get("date_from"),to=q.get("date_to"),sort=q.get("sort")??"created_at",text=q.get("q")?.trim().slice(0,40)||null;
 const page=Math.max(1,Math.min(1000,Number(q.get("page"))||1)),size=[20,50].includes(Number(q.get("page_size")))?Number(q.get("page_size")):20;
 const fields:Record<string,string>={};
 if(purpose&&purpose!=="DEPOSIT"&&purpose!=="BALANCE"&&purpose!=="SERVICE_FEE")fields.purpose="Choose DEPOSIT, BALANCE or SERVICE_FEE.";
 if(status&&!statuses.includes(status))fields.status="Choose a listed status.";
 if(refund&&!refundStatuses.includes(refund))fields.refund_status="Choose a listed refund status.";
 if((from&&!day(from))||(to&&!day(to)))fields.date="Use YYYY-MM-DD dates.";else if(from&&to&&to<from)fields.date="The end date must be on or after the start date.";
 if(!sorts[sort])fields.sort="Sort by created_at, amount_vnd or status.";
 if(Object.keys(fields).length)throw new ProductError(422,"INVALID_FILTER","Fix the highlighted filters.",fields);
 // Dates are Asia/Ho_Chi_Minh calendar days: inclusive start, end day included (exclusive next midnight).
 const where=`where ($1::text is null or a.purpose=$1) and ($2::text is null or a.status=$2)
   and ($3::text is null or coalesce(${refundOf},'None')=$3)
   and ($4::date is null or a.created_at>=($4::date::timestamp at time zone 'Asia/Ho_Chi_Minh')) and ($5::date is null or a.created_at<(($5::date+1)::timestamp at time zone 'Asia/Ho_Chi_Minh'))
   and ($6::text is null or o.order_number ilike '%'||$6||'%' or a.payment_attempt_id::text ilike $6||'%')`,args=[purpose||null,status||null,refund||null,from||null,to||null,text];
 const rows=await client.query(`select a.payment_attempt_id,a.order_id,o.order_number,o.status order_status,a.purpose,a.amount_vnd,a.status,a.created_at,a.settled_at,a.reconciled_at,coalesce(${refundOf},'None') refund_status
   from app_private.payment_attempts a join app_private.orders o using(order_id) ${where} order by ${sorts[sort]} desc,a.payment_attempt_id limit ${size} offset ${(page-1)*size}`,args);
 const count=await client.query(`select count(*)::integer n from app_private.payment_attempts a join app_private.orders o using(order_id) ${where}`,args);
 return Response.json({payments:rows.rows.map(r=>({...r,amount_vnd:Number(r.amount_vnd),provider_reference:maskedReference(r.payment_attempt_id)})),total:count.rows[0].n,page,page_size:size},{headers});
});}catch(e){return errorResponse(e);}}

export async function paymentDetail(request:Request,id:string){try{if(!uuid.test(id))throw new ProductError(404,"NOT_FOUND","Payment not found.");return await orderAuthorized(request,async(client,_actor,role)=>{admin(role);
 const a=(await client.query("select a.*,u.full_name reconciled_by from app_private.payment_attempts a left join app_private.users u on u.user_id=a.reconciled_by_user_id where a.payment_attempt_id=$1",[id])).rows[0];if(!a)throw new ProductError(404,"NOT_FOUND","Payment not found.");
 const order=await client.query("select order_id,order_number,status,version,buyer_legal_name,buyer_type,cancelled_at from app_private.orders where order_id=$1",[a.order_id]);
 const refunds=await client.query("select refund_id,amount_vnd,status,requested_at,settled_at,failure_reason from app_private.order_refunds where payment_attempt_id=$1 order by requested_at",[id]);
 // Timeline: this attempt's own events plus the order's cancellation, which decides whether a refund is owed.
 const events=await client.query("select event_type,details,created_at from app_private.order_events where order_id=$1 and (details->>'attempt_id'=$2 or details->>'payment_attempt_id'=$2 or event_type in ('OrderCancelled','RefundSucceeded','RefundFailed')) order by created_at",[a.order_id,id]);
 const o=order.rows[0],retained=a.purpose==="DEPOSIT"?Number((await client.query("select coalesce(sum(retained_from_deposit_vnd),0) as n from app_private.cancellation_requests where order_id=$1 and status='Completed'",[a.order_id])).rows[0].n):0,summary=reconciliationSummary(a,refunds.rows,o.status==="Cancelled"&&a.purpose!=="SERVICE_FEE",retained);
 return Response.json({payment:{...a,amount_vnd:Number(a.amount_vnd),provider_reference:maskedReference(a.payment_attempt_id)},order:o,refunds:refunds.rows.map(r=>({...r,amount_vnd:Number(r.amount_vnd)})),events:events.rows,summary,
  can_reconcile:a.status==="Pending",can_request_refund:o.status==="Cancelled"&&summary.outstanding_refund_vnd>0&&!refunds.rows.some(r=>r.status==="Pending")},{headers});
});}catch(e){return errorResponse(e);}}

export async function paymentAction(request:Request,id:string){try{
 if(!sameOrigin(request.headers.get("origin"),originFor("Staff")))throw new ProductError(403,"ORIGIN_DENIED","This request is not allowed.");if(!uuid.test(id))throw new ProductError(404,"NOT_FOUND","Payment not found.");
 return await orderAuthorized(request,async(client,actor,role)=>{admin(role);
  const key=request.headers.get("Idempotency-Key");if(!key||!uuid.test(key))throw new ProductError(422,"INVALID_KEY","Supply a UUID Idempotency-Key.");
  const b=await readBody(request,4096),payload={id,body:b},old=await replay(client,actor,key,payload);if(old)return Response.json(old,{headers});
  if(b.action!=="reconcile")throw new ProductError(422,"INVALID_ACTION","Choose a supported payment action.");
  const note=typeof b.note==="string"?b.note.trim():"";
  if((b.outcome!=="Succeeded"&&b.outcome!=="Failed")||note.length<1||note.length>500)throw new ProductError(422,"INVALID_RECONCILIATION","Choose the verified result and give a 1–500 character note.",{...(b.outcome!=="Succeeded"&&b.outcome!=="Failed"?{outcome:"Choose Succeeded or Failed."}:{}),...(note.length<1||note.length>500?{note:"Describe how the result was verified (1–500 characters)."}:{})});
  // Lock order before attempt, the same order the Customer checkout uses, so the two paths cannot interleave.
  const orderId=(await client.query("select order_id from app_private.payment_attempts where payment_attempt_id=$1",[id])).rows[0]?.order_id;if(!orderId)throw new ProductError(404,"NOT_FOUND","Payment not found.");
  const o=(await client.query("select * from app_private.orders where order_id=$1 for update",[orderId])).rows[0];
  // The reconcile policy only exposes Pending rows to FOR UPDATE, so a missing row here means it was already settled.
  const a=(await client.query("select * from app_private.payment_attempts where payment_attempt_id=$1 for update",[id])).rows[0];
  if(!a)throw new ProductError(409,"PAYMENT_ALREADY_SETTLED","This payment attempt is already settled. Reload the transaction.");
  let next:string;try{next=await settlePaymentAttempt(client,actor,o,a,b.outcome,{note});}catch(e){if(e instanceof DesignError)throw new ProductError(e.status,e.code,e.message);throw e;}
  const result={payment_attempt_id:id,status:b.outcome,order_status:next};
  await remember(client,actor,key,payload,result);return Response.json(result,{headers});
 });
}catch(e){return errorResponse(e);}}
