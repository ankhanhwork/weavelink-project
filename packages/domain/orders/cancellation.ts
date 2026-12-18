import "server-only";
import type {PoolClient} from "pg";
import {DesignError} from "../design/model.ts";
import {recordOrderEvent} from "./events.ts";
import {leaveBatch} from "../production/batch-store.ts";
import {canCancelOrder,refundsDue,type OrderState} from "./model.ts";

// MFG-06 BR-013 / MFG-07 US-2, shared by the Customer (S35) and Sales Admin (S37) cancellation paths.
export function cancellationReason(value:unknown){
 const reason=typeof value==="string"?value.trim():"";
 if(reason.length<1||reason.length>500)throw new DesignError(422,"CANCELLATION_REASON_REQUIRED","Give a cancellation reason of 1–500 characters.");
 return reason;
}

// The database releases only when the order is Cancelled and every captured payment has a Succeeded refund.
async function releaseDesignFee(client:PoolClient,orderId:string){await client.query("select app_private.release_cancelled_design_fee($1)",[orderId]);}

// Requests a full simulated refund for each captured payment not yet refunded (or whose refund failed),
// then frees the design-fee allocation once every captured payment has been refunded (BR-008).
export async function requestRefunds(client:PoolClient,actor:string,orderId:string){
 const [payments,refunds]=await Promise.all([
  client.query("select payment_attempt_id,status,amount_vnd,purpose from app_private.payment_attempts where order_id=$1",[orderId]),
  client.query("select payment_attempt_id,status from app_private.order_refunds where order_id=$1",[orderId])]);
 const due=refundsDue(payments.rows,refunds.rows);
 for(const d of due){
  const refund=(await client.query("insert into app_private.order_refunds(order_id,payment_attempt_id,amount_vnd,requested_by_user_id) values($1,$2,$3,$4) returning refund_id",[orderId,d.payment_attempt_id,d.amount_vnd,actor])).rows[0];
  await recordOrderEvent(client,actor,orderId,"RefundRequested",{refund_id:refund.refund_id,payment_attempt_id:d.payment_attempt_id,amount_vnd:d.amount_vnd,mode:"Demo"});
 }
 if(!due.length)await releaseDesignFee(client,orderId);
 return due;
}

// Owner decision 2026-12-18: when the Customer decides not to order before any payment was captured, the design service fee and
// the paid-sample fee become due on their own (when they continue, both stay inside the contract total). Staff cancellations never charge.
export async function chargeServiceFee(client:PoolClient,actor:string,orderId:string){
 const o=(await client.query("select customer_id,design_fee_vnd,sample_fee_vnd from app_private.orders where order_id=$1",[orderId])).rows[0];
 const fee=Number(o?.design_fee_vnd??0)+Number(o?.sample_fee_vnd??0);
 if(!o||o.customer_id!==actor||fee<1)return null;
 if((await client.query("select 1 from app_private.payment_attempts where order_id=$1 and status='Succeeded'",[orderId])).rowCount)return null;
 const a=(await client.query("insert into app_private.payment_attempts(order_id,customer_id,purpose,amount_vnd) values($1,$2,'SERVICE_FEE',$3) returning payment_attempt_id",[orderId,actor,fee])).rows[0];
 await recordOrderEvent(client,actor,orderId,"ServiceFeeDue",{amount_vnd:fee,design_fee_vnd:Number(o.design_fee_vnd),sample_fee_vnd:Number(o.sample_fee_vnd),attempt_id:a.payment_attempt_id});
 return fee;
}

// Caller must hold the order row lock (select ... for update) and have checked actor authority and expected version.
export async function cancelOrder(client:PoolClient,actor:string,order:{order_id:string;status:OrderState;version:number},reason:string){
 if(!canCancelOrder(order.status))throw new DesignError(409,"CANCEL_NOT_ALLOWED","This order can no longer be cancelled because production has started or the order is closed.");
 await client.query("update app_private.orders set status='Cancelled',cancelled_at=now(),cancelled_by_user_id=$2,cancellation_reason=$3,cancelled_from_status=status,version=version+1,updated_at=now() where order_id=$1",[order.order_id,actor,reason]);
 // MFG-10 BR-007: release an unstarted run membership and invalidate the run's lock for Admin revalidation.
 const released=(await client.query("select app_private.release_production_assignment($1) as batch_id",[order.order_id])).rows[0]?.batch_id??null;
 // MFG-10 v5.0: a cancelled order leaves its batch.
 await leaveBatch(client,order.order_id);
 const voided=(await client.query("update app_private.order_contracts set status='Voided',voided_at=now() where order_id=$1 and status in ('Ready','Signed') returning contract_id",[order.order_id])).rows.map(r=>r.contract_id);
 await recordOrderEvent(client,actor,order.order_id,"OrderCancelled",{reason,prior_status:order.status,voided_contract_ids:voided,...(released?{released_batch_id:released}:{})});
 const refunds=await requestRefunds(client,actor,order.order_id);
 await chargeServiceFee(client,actor,order.order_id);
 return {order_id:order.order_id,status:"Cancelled",version:Number(order.version)+1,refund_requests:refunds.length};
}

// Sales Admin records the simulated provider outcome of one Pending refund; payment is never contacted.
export async function settleRefund(client:PoolClient,actor:string,orderId:string,refundId:unknown,outcome:unknown,failure:unknown){
 const reason=typeof failure==="string"?failure.trim():"";
 if(typeof refundId!=="string"||(outcome!=="Succeeded"&&outcome!=="Failed")||(outcome==="Failed"&&(reason.length<1||reason.length>500)))throw new DesignError(422,"INVALID_REFUND_OUTCOME","Choose a refund and a simulated outcome; a failure needs a 1–500 character reason.");
 const refund=(await client.query("select refund_id,status,amount_vnd from app_private.order_refunds where refund_id=$1 and order_id=$2 for update",[refundId,orderId])).rows[0];
 if(!refund)throw new DesignError(404,"NOT_FOUND","Refund not found.");
 if(refund.status!=="Pending")throw new DesignError(409,"REFUND_ALREADY_SETTLED","This refund already has an outcome. Reload the order.");
 await client.query("update app_private.order_refunds set status=$2,settled_at=now(),settled_by_user_id=$3,failure_reason=$4 where refund_id=$1",[refundId,outcome,actor,outcome==="Failed"?reason:null]);
 await recordOrderEvent(client,actor,orderId,outcome==="Succeeded"?"RefundSucceeded":"RefundFailed",{refund_id:refundId,amount_vnd:Number(refund.amount_vnd),mode:"Demo",...(outcome==="Failed"?{failure_reason:reason}:{})});
 if(outcome==="Succeeded")await releaseDesignFee(client,orderId);
}
