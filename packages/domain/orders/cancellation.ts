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
export async function requestRefunds(client:PoolClient,actor:string,orderId:string,retainVnd=0){
 const [payments,refunds]=await Promise.all([
  client.query("select payment_attempt_id,status,amount_vnd,purpose from app_private.payment_attempts where order_id=$1",[orderId]),
  client.query("select payment_attempt_id,status from app_private.order_refunds where order_id=$1",[orderId])]);
 const due=refundsDue(payments.rows,refunds.rows);
 let left=retainVnd;
 for(const d of due){
  // Fees kept from the deposit (cancellation approved after a deposit): the refund is reduced, never below 1 VND.
  let amount=d.amount_vnd;
  if(left>0&&payments.rows.find(p=>p.payment_attempt_id===d.payment_attempt_id)?.purpose==="DEPOSIT"){const cut=Math.min(left,amount-1);amount-=cut;left-=cut;}
  const refund=(await client.query("insert into app_private.order_refunds(order_id,payment_attempt_id,amount_vnd,requested_by_user_id) values($1,$2,$3,$4) returning refund_id",[orderId,d.payment_attempt_id,amount,actor])).rows[0];
  await recordOrderEvent(client,actor,orderId,"RefundRequested",{refund_id:refund.refund_id,payment_attempt_id:d.payment_attempt_id,amount_vnd:amount,...(amount<d.amount_vnd?{retained_vnd:d.amount_vnd-amount}:{}),mode:"Demo"});
 }
 if(!due.length)await releaseDesignFee(client,orderId);
 return due;
}

// Owner decision 2026-12-18: when the Customer decides not to order before any payment was captured, the design service fee and
// the paid-sample fee become due on their own (when they continue, both stay inside the contract total). Sales Admin charges it only
// when the Customer is at fault (e.g. no answer to a delivered sample); other staff cancellations never charge.
export async function chargeServiceFee(client:PoolClient,actor:string,orderId:string){
 const fee=(await client.query("select app_private.create_service_fee($1) as fee",[orderId])).rows[0]?.fee;
 if(fee===null||fee===undefined)return null;
 await recordOrderEvent(client,actor,orderId,"ServiceFeeDue",{amount_vnd:Number(fee)});
 return Number(fee);
}

// Caller must hold the order row lock (select ... for update) and have checked actor authority and expected version.
export async function cancelOrder(client:PoolClient,actor:string,order:{order_id:string;status:OrderState;version:number;customer_id?:string},reason:string,chargeFee=false,retainVnd=0){
 if(!canCancelOrder(order.status))throw new DesignError(409,"CANCEL_NOT_ALLOWED","This order can no longer be cancelled because production has started or the order is closed.");
 await client.query("update app_private.orders set status='Cancelled',cancelled_at=now(),cancelled_by_user_id=$2,cancellation_reason=$3,cancelled_from_status=status,version=version+1,updated_at=now() where order_id=$1",[order.order_id,actor,reason]);
 // Any cancellation settles an open request; a fee nobody should pay anymore is closed (a deliberate charge keeps its attempt).
 await client.query("update app_private.cancellation_requests set status='Completed',resolved_at=now() where order_id=$1 and status in ('Pending','Approved')",[order.order_id]);
 if(!chargeFee)await client.query("update app_private.payment_attempts set status='Failed',settled_at=now() where order_id=$1 and purpose='SERVICE_FEE' and status='Pending'",[order.order_id]);
 // MFG-10 BR-007: release an unstarted run membership and invalidate the run's lock for Admin revalidation.
 const released=(await client.query("select app_private.release_production_assignment($1) as batch_id",[order.order_id])).rows[0]?.batch_id??null;
 // MFG-10 v5.0: a cancelled order leaves its batch.
 await leaveBatch(client,order.order_id);
 const voided=(await client.query("update app_private.order_contracts set status='Voided',voided_at=now() where order_id=$1 and status in ('Ready','Signed') returning contract_id",[order.order_id])).rows.map(r=>r.contract_id);
 await recordOrderEvent(client,actor,order.order_id,"OrderCancelled",{reason,prior_status:order.status,voided_contract_ids:voided,...(released?{released_batch_id:released}:{})});
 // The fee is created before refunds so a charged design fee is never released to another order.
 if(chargeFee)await chargeServiceFee(client,actor,order.order_id);
 const refunds=await requestRefunds(client,actor,order.order_id,retainVnd);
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
