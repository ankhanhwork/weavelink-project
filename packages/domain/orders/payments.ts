import type {PoolClient} from "pg";
import {DesignError} from "../design/model.ts";
import {recordOrderEvent} from "./events.ts";
import {requestRefunds} from "./cancellation.ts";
import {readinessCalendar} from "../production/planning.ts";
import {completeCancellation,hasApprovedCancellation} from "./cancellation-requests.ts";

// MFG-06 FR-005 / BR-006: the one settlement path for a simulated provider result, used by the Customer demo checkout
// (S40) and by Sales Admin manual reconciliation (S42). Caller holds the order and attempt row locks.
export async function settlePaymentAttempt(client:PoolClient,actor:string,o:Record<string,any>,a:Record<string,any>,outcome:"Succeeded"|"Failed",reconciliation?:{note:string}){
 if(a.status!=="Pending")throw new DesignError(409,"PAYMENT_ALREADY_SETTLED","This demo payment attempt is already settled.");
 const id=o.order_id as string,late=o.status==="Cancelled"&&a.purpose==="DEPOSIT";
 if((a.purpose==="DEPOSIT"&&((o.status!=="AwaitingDeposit"&&!late)||!o.contract_signed_at))||(a.purpose==="BALANCE"&&(o.status!=="DeliveredAwaitingBalance"||!o.received_at))||(a.purpose==="SERVICE_FEE"&&o.status!=="Cancelled"&&!(await hasApprovedCancellation(client,id))))throw new DesignError(409,"PAYMENT_NOT_AVAILABLE","The order has not passed the payment approval gates.");
 if(reconciliation)await client.query("update app_private.payment_attempts set status=$2,settled_at=now(),reconciled_by_user_id=$3,reconciled_at=now(),reconciliation_note=$4 where payment_attempt_id=$1",[a.payment_attempt_id,outcome,actor,reconciliation.note]);
 else await client.query("update app_private.payment_attempts set status=$2,settled_at=now() where payment_attempt_id=$1",[a.payment_attempt_id,outcome]);
 if(!late&&outcome==="Succeeded"&&a.purpose==="DEPOSIT"){await client.query("update app_private.orders set status='Confirmed',accepted_deposit_vnd=$2,balance_due_vnd=contract_total_vnd-$2,version=version+1,updated_at=now() where order_id=$1",[id,a.amount_vnd]);
  // MFG-10 BR-002: the verified deposit is the last readiness gate; freeze the flexible calendar once.
  if(o.merge_opt_in){const c=readinessCalendar(new Date());await client.query("insert into app_private.production_readiness(order_id,production_ready_at,readiness_day_1,last_waiting_date,wait_end_exclusive_at,production_window_first_date,earliest_completion_date,production_due_date,production_due_end_exclusive_at,calendar_version,waiting_workdays,production_window_min_workdays,production_window_max_workdays) values($1,now(),$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12) on conflict(order_id) do nothing",[id,c.readiness_day_1,c.last_waiting_date,c.wait_end_exclusive_at,c.production_window_first_date,c.earliest_completion_date,c.production_due_date,c.production_due_end_exclusive_at,c.calendar_version,c.waiting_workdays,c.production_window_min_workdays,c.production_window_max_workdays]);}}
 else if(outcome==="Succeeded"&&a.purpose==="SERVICE_FEE"&&o.status!=="Cancelled")await completeCancellation(client,actor,o as never);
 else if(outcome==="Succeeded"&&a.purpose==="BALANCE")await client.query("update app_private.orders set status='Completed',version=version+1,updated_at=now() where order_id=$1",[id]);
 await recordOrderEvent(client,actor,id,outcome==="Succeeded"?"DemoPaymentSucceeded":"DemoPaymentFailed",{purpose:a.purpose,amount_vnd:Number(a.amount_vnd),attempt_id:a.payment_attempt_id,...(reconciliation?{source:"ManualReconciliation",note:reconciliation.note}:{})});
 if(late&&outcome==="Succeeded"){await recordOrderEvent(client,actor,id,"LateDepositReceived",{amount_vnd:Number(a.amount_vnd),attempt_id:a.payment_attempt_id});await requestRefunds(client,actor,id);}
 return late?"Cancelled":outcome==="Succeeded"?a.purpose==="DEPOSIT"?"Confirmed":a.purpose==="SERVICE_FEE"?"Cancelled":"Completed":o.status as string;
}

/** S42 reconciliation panel: integer VND received, refunded and still to refund for one attempt. */
export function reconciliationSummary(a:{status:string;amount_vnd:number|string},refunds:{status:string;amount_vnd:number|string}[],orderCancelled:boolean,retainedVnd=0){
 const received=a.status==="Succeeded"?Number(a.amount_vnd):0,refunded=refunds.filter(r=>r.status==="Succeeded").reduce((n,r)=>n+Number(r.amount_vnd),0);
 return {received_vnd:received,refunded_vnd:refunded,outstanding_refund_vnd:orderCancelled?Math.max(0,received-retainedVnd-refunded):0};
}
/** Simulated payments have no provider secret; show a stable demo reference with only its last 4 characters. */
export const maskedReference=(attemptId:string)=>`SIM••••••${attemptId.replace(/-/g,"").slice(-4).toUpperCase()}`;
