type Event={event_type:string;created_at:string;design_version_id?:string|null;cycle?:number|null};
export type WaitingOrder={order_id:string;created_at:string;status:string;design_version_id:string;current_sample_cycle:number;events:Event[]};
const terminal=new Set(['Completed','Cancelled']);
const eventsByState:Record<string,string[]>={AwaitingDigitalApproval:['OrderCreated','SampleRevisionRequested'],DigitalDesignApproved:['DigitalDesignApproved'],SampleInPreparation:['SampleStarted'],SampleShipped:['SampleDispatched'],PendingContract:['SampleApproved'],AwaitingDeposit:['ContractSigned'],Confirmed:['DemoPaymentSucceeded'],InProduction:['ProductionStarted'],Shipped:['OrderShipped'],DeliveredAwaitingBalance:['CustomerReceiptConfirmed']};
const median=(values:number[])=>{if(!values.length)return null;values.sort((a,b)=>a-b);const n=values.length;return n%2?values[(n-1)/2]:(values[n/2-1]+values[n/2])/2;};

/** Current inventory uses every observed cohort order, never the conversion-eligible subset. */
export function orderWaiting(orders:WaitingOrder[],observedUntil:string){
 const cutoff=Date.parse(observedUntil);if(!Number.isFinite(cutoff))throw Error('INVALID_WAIT_CUTOFF');
 const seen=new Set<string>();
 const rows=orders.map(order=>{
  if(seen.has(order.order_id)||!Number.isFinite(Date.parse(order.created_at))||Date.parse(order.created_at)>cutoff)throw Error('INVALID_WAIT_ORDER');
  seen.add(order.order_id);
  const allowed=eventsByState[order.status],events=order.events.filter(e=>Date.parse(e.created_at)>=Date.parse(order.created_at)&&Date.parse(e.created_at)<=cutoff);
  const resets=events.filter(e=>e.event_type==='SampleRevisionRequested');
  const latestReset=Math.max(-Infinity,...resets.map(e=>Date.parse(e.created_at)));
  const candidates=events.filter(e=>allowed?.includes(e.event_type)&&Date.parse(e.created_at)>=latestReset&&
   (e.event_type!=='OrderCreated'||order.current_sample_cycle===1)&&
   (e.event_type!=='SampleRevisionRequested'||Number(e.cycle)+1===order.current_sample_cycle)&&
   (e.event_type!=='DigitalDesignApproved'||e.design_version_id===order.design_version_id));
  // Sample start/dispatch events lack cycle IDs in the existing producer; require reset evidence for later cycles.
  const hasCycle=order.current_sample_cycle===1||resets.some(e=>Number(e.cycle)+1===order.current_sample_cycle);
  const entered=hasCycle&&candidates.length?Math.max(...candidates.map(e=>Date.parse(e.created_at))):null;
  const age=entered===null||terminal.has(order.status)?null:(cutoff-entered)/1000;
  return {order_id:order.order_id,created_at:order.created_at,status:order.status,entered_at:age===null?null:new Date(entered!).toISOString(),open_wait_seconds:age,coverage:terminal.has(order.status)?'Terminal':!allowed?'Timing unavailable for this state':age===null?'Missing current-cycle evidence':'Complete'};
 });
 const groups=[...new Set(rows.map(r=>r.status))].sort().map(status=>{
  const selected=rows.filter(r=>r.status===status),ages=selected.flatMap(r=>r.open_wait_seconds===null?[]:[r.open_wait_seconds]);
  return {status,count:selected.length,terminal:terminal.has(status),timed_count:ages.length,unknown_wait_count:terminal.has(status)?0:selected.length-ages.length,median_seconds:median(ages),min_seconds:ages.length?Math.min(...ages):null,max_seconds:ages.length?Math.max(...ages):null};
 });
 return {summary:{unit:'orders',observed_until:observedUntil,total:rows.length,groups},rows};
}
