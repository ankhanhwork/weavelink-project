import type {PoolClient} from "pg";
import {DesignError} from "../design/model.ts";
import {recordOrderEvent} from "./events.ts";
import {cancelOrder} from "./cancellation.ts";
import {canCancelOrder,type OrderState} from "./model.ts";
import {sampleResponseDue,today} from "../production/batch.ts";
import {loadRules} from "../production/batch-store.ts";

// Owner decision 2026-12-18 (MFG-06/MFG-07): a Customer cancels on their own only while Dony has done nothing chargeable.
// Otherwise the Customer sends a request, Sales Admin approves or rejects it, and when fees are due the cancellation only
// succeeds once the Customer pays them within 1 working day; if not, the request lapses and the order continues.
type Order={order_id:string;status:OrderState;version:number;customer_id:string;sample_choice?:string|null};

const EARLY:OrderState[]=["AwaitingDigitalApproval","DigitalDesignApproved"];
const NOTE=/^[\s\S]{1,500}$/;

async function capturedVnd(client:PoolClient,orderId:string){
 return Number((await client.query("select coalesce(sum(amount_vnd),0) as n from app_private.payment_attempts where order_id=$1 and status='Succeeded' and purpose in ('DEPOSIT','BALANCE')",[orderId])).rows[0].n);
}
export async function cancellationFeeVnd(client:PoolClient,orderId:string){
 return Number((await client.query("select app_private.cancellation_fee_vnd($1) as fee",[orderId])).rows[0]?.fee??0);
}
export async function hasApprovedCancellation(client:PoolClient,orderId:string){
 return (await client.query("select 1 from app_private.cancellation_requests where order_id=$1 and status='Approved'",[orderId])).rowCount!>0;
}
export async function hasOpenCancellation(client:PoolClient,orderId:string){
 return (await client.query("select 1 from app_private.cancellation_requests where order_id=$1 and status in ('Pending','Approved')",[orderId])).rowCount!>0;
}

/** Customer: cancel at once when nothing chargeable happened, otherwise file a request for Sales Admin. */
export async function submitCancellation(client:PoolClient,actor:string,order:Order,reason:string){
 if(!canCancelOrder(order.status))throw new DesignError(409,"CANCEL_NOT_ALLOWED","This order can no longer be cancelled because production has started or the order is closed.");
 if(await hasOpenCancellation(client,order.order_id))throw new DesignError(409,"CANCEL_REQUEST_OPEN","A cancellation request is already open for this order.");
 const [captured,fee]=await Promise.all([capturedVnd(client,order.order_id),cancellationFeeVnd(client,order.order_id)]);
 const free=captured===0&&fee===0&&(EARLY.includes(order.status)||(order.status==="PendingContract"&&order.sample_choice==="Skipped"));
 if(free)return cancelOrder(client,actor,order,reason);
 const r=(await client.query("insert into app_private.cancellation_requests(order_id,requested_by_user_id,reason,fee_vnd) values($1,$2,$3,$4) returning request_id",[order.order_id,actor,reason,fee])).rows[0];
 await recordOrderEvent(client,actor,order.order_id,"CancellationRequested",{request_id:r.request_id,reason,fee_vnd:fee,captured_vnd:captured});
 return {order_id:order.order_id,status:order.status,version:Number(order.version),cancellation_request:{request_id:r.request_id,status:"Pending",fee_vnd:fee}};
}

/** Customer: withdraw an open request; an unpaid fee attempt is closed. */
export async function withdrawCancellation(client:PoolClient,actor:string,order:Order){
 const r=(await client.query("select request_id from app_private.cancellation_requests where order_id=$1 and status in ('Pending','Approved') for update",[order.order_id])).rows[0];
 if(!r)throw new DesignError(409,"NO_OPEN_CANCEL_REQUEST","There is no open cancellation request for this order.");
 await client.query("update app_private.cancellation_requests set status='Withdrawn',resolved_at=now() where request_id=$1",[r.request_id]);
 await client.query("update app_private.payment_attempts set status='Failed',settled_at=now() where order_id=$1 and purpose='SERVICE_FEE' and status='Pending'",[order.order_id]);
 await recordOrderEvent(client,actor,order.order_id,"CancellationWithdrawn",{request_id:r.request_id});
 return {order_id:order.order_id,status:order.status,version:Number(order.version)};
}

/** Sales Admin: approve or reject the Customer's request. Caller holds the order row lock. */
export async function decideCancellation(client:PoolClient,actor:string,order:Order,requestId:unknown,decision:unknown,note:unknown){
 if(typeof requestId!=="string"||(decision!=="approve"&&decision!=="reject"))throw new DesignError(422,"INVALID_INPUT","Choose a cancellation request and approve or reject it.");
 const text=typeof note==="string"?note.trim():"";
 if(decision==="reject"&&!NOTE.test(text))throw new DesignError(422,"REASON_REQUIRED","Explain why the cancellation is rejected (1–500 characters).");
 const req=(await client.query("select request_id,reason from app_private.cancellation_requests where request_id=$1 and order_id=$2 and status='Pending' for update",[requestId,order.order_id])).rows[0];
 if(!req)throw new DesignError(409,"REQUEST_NOT_PENDING","This cancellation request is no longer waiting for a decision.");
 if(decision==="reject"){
  await client.query("update app_private.cancellation_requests set status='Rejected',decided_by_user_id=$2,decided_at=now(),decision_note=$3,resolved_at=now() where request_id=$1",[requestId,actor,text]);
  await recordOrderEvent(client,actor,order.order_id,"CancellationRejected",{request_id:requestId,note:text});
  return {order_id:order.order_id,status:order.status,version:Number(order.version)};
 }
 if(!canCancelOrder(order.status))throw new DesignError(409,"CANCEL_NOT_ALLOWED","This order can no longer be cancelled because production has started or the order is closed.");
 const [captured,fee]=await Promise.all([capturedVnd(client,order.order_id),cancellationFeeVnd(client,order.order_id)]);
 // With a deposit the fees are kept out of the refund (never below 1 VND, refunds must be positive); without one the Customer pays them first.
 if(captured>0||fee===0){
  const retained=captured>0?Math.min(fee,captured-1):0;
  const done=await cancelOrder(client,actor,order,req.reason,false,retained);
  await client.query("update app_private.cancellation_requests set status='Completed',fee_vnd=$2,retained_from_deposit_vnd=$3,decided_by_user_id=$4,decided_at=now(),resolved_at=now() where request_id=$1",[requestId,fee,retained,actor]);
  await recordOrderEvent(client,actor,order.order_id,"CancellationApproved",{request_id:requestId,fee_vnd:fee,retained_from_deposit_vnd:retained});
  return done;
 }
 const due=sampleResponseDue(today(),await loadRules(client));
 const created=(await client.query("select app_private.create_service_fee($1) as fee",[order.order_id])).rows[0]?.fee;
 if(created===null||created===undefined)throw new DesignError(409,"FEE_NOT_AVAILABLE","The service fee could not be created for this order.");
 await client.query("update app_private.cancellation_requests set status='Approved',fee_vnd=$2,pay_due_at=$3,decided_by_user_id=$4,decided_at=now() where request_id=$1",[requestId,Number(created),due,actor]);
 await recordOrderEvent(client,actor,order.order_id,"CancellationApproved",{request_id:requestId,fee_vnd:Number(created),pay_due_at:due});
 return {order_id:order.order_id,status:order.status,version:Number(order.version),cancellation_request:{request_id:requestId,status:"Approved",fee_vnd:Number(created),pay_due_at:due}};
}

/** Called when the service fee of an approved request is paid: the cancellation now succeeds. */
export async function completeCancellation(client:PoolClient,actor:string,order:Order){
 const r=(await client.query("select request_id,reason,fee_vnd from app_private.cancellation_requests where order_id=$1 and status='Approved' for update",[order.order_id])).rows[0];
 if(!r)return false;
 await cancelOrder(client,actor,order,r.reason,false,0);
 await client.query("update app_private.cancellation_requests set status='Completed',resolved_at=now() where request_id=$1",[r.request_id]);
 return true;
}
