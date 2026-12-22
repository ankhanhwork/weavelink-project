import {conversionFunnel} from './funnel.ts';
type Event={event_type:string;created_at:string;design_version_id:string|null;purpose?:string|null;status?:string|null};
export type ApprovalOrder={order_id:string;created_at:string;status?:string;events:Event[]};
// MFG-11 §5.3 common order milestones after creation.
export const approvalStages=['Order created','Digital design approved','Physical sample approved','Contract ready','Contract signed','Deposit accepted','Production started','Receipt recorded','Completed'];
// Number of stages a current status proves were reached; unknown/cancelled states prove nothing beyond creation.
const reachedByStatus:Record<string,number>={AwaitingDigitalApproval:1,DigitalDesignApproved:2,SampleInPreparation:2,SampleShipped:2,PendingContract:3,AwaitingDeposit:5,Confirmed:6,InProduction:7,Shipped:7,DeliveredAwaitingBalance:8,Completed:9};
const completion=(e:Event)=>e.event_type==='ZeroBalanceCompleted'||(e.event_type==='DemoPaymentSucceeded'&&e.purpose==='BALANCE')||(e.event_type==='CustomerReceiptConfirmed'&&e.status==='Completed');
export function orderApprovalFunnel(orders:ApprovalOrder[],observation:Parameters<typeof conversionFunnel>[2]){
 return conversionFunnel(approvalStages,orderApprovalUnits(orders,observation.observed_until),observation);
}
export function orderApprovalUnits(orders:ApprovalOrder[],observedUntil:string){
 const cutoff=Date.parse(observedUntil),at=(e:Event)=>Date.parse(e.created_at);
 return orders.map(order=>{
  const events=order.events.filter(e=>at(e)<=cutoff).sort((a,b)=>at(a)-at(b));
  const digital=events.filter(e=>e.event_type==='DigitalDesignApproved'),samples=events.filter(e=>e.event_type==='SampleApproved');
  // An order without a physical sample passes that stage at the moment the sample was skipped.
  const skipped=events.filter(e=>e.event_type==='SampleSkipped');
  const sameVersion=(a:Event,b:Event)=>!!a.design_version_id&&a.design_version_id===b.design_version_id&&at(a)<=at(b);
  // A deposit after cancellation is a late receipt (MFG-06 BR-013), never an accepted-deposit conversion.
  const cancelledAt=events.find(e=>e.event_type==='OrderCancelled');
  const next=(after:string|null,match:(e:Event)=>boolean,before=Infinity)=>after===null?null:events.find(e=>match(e)&&at(e)>=Date.parse(after)&&at(e)<before)?.created_at??null;
  const chains=digital.map(d=>{
   const sample=samples.filter(s=>sameVersion(d,s))[0]?.created_at??skipped.find(s=>at(s)>=at(d))?.created_at??null;
   const ready=next(sample,e=>e.event_type==='ContractGenerated'),signed=next(ready,e=>e.event_type==='ContractSigned');
   const deposit=next(signed,e=>e.event_type==='DemoPaymentSucceeded'&&e.purpose==='DEPOSIT',cancelledAt?at(cancelledAt):Infinity);
   const production=next(deposit,e=>e.event_type==='ProductionStarted'),receipt=next(production,e=>e.event_type==='CustomerReceiptConfirmed'||e.event_type==='ReceiptAutoConfirmed');
   return {milestones:[d.created_at,sample,ready,signed,deposit,production,receipt,next(receipt,completion)]};
  });
  const reached=1+Math.max(0,...chains.map(c=>c.milestones.findIndex(m=>m===null)===-1?c.milestones.length:c.milestones.findIndex(m=>m===null)));
  // Status beyond the evidenced chain (e.g. seeded history without timeline events) is a coverage gap, not nonconversion.
  const statusGap=order.status!==undefined&&(reachedByStatus[order.status]??0)>reached;
  const coverage=!statusGap&&events.some(e=>e.event_type==='OrderCreated')&&!digital.some(e=>!e.design_version_id)&&!samples.some(s=>!digital.some(d=>sameVersion(d,s)))?'complete':'unknown';
  return {id:order.order_id,entry_at:order.created_at,coverage:coverage as 'complete'|'unknown',chains};
 });
}
