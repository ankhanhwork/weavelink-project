type Event={event_type:string;created_at:string;design_version_id?:string|null;cycle?:number|null};
export type WaitingOrder={order_id:string;created_at:string;status:string;design_version_id:string;current_sample_cycle:number;events:Event[]};
const terminal=new Set(['Completed','Cancelled']);
const eventsByState:Record<string,string[]>={AwaitingDigitalApproval:['OrderCreated','SampleRevisionRequested'],DigitalDesignApproved:['DigitalDesignApproved'],SampleInPreparation:['SampleStarted'],SampleShipped:['SampleDispatched'],PendingContract:['SampleApproved','ContractGenerated'],AwaitingDeposit:['ContractSigned'],Confirmed:['DemoPaymentSucceeded'],InProduction:['ProductionStarted'],Shipped:['OrderShipped'],DeliveredAwaitingBalance:['CustomerReceiptConfirmed','ReceiptAutoConfirmed']};
const responsible:Record<string,string>={OrderCreated:'Customer · digital approval',DigitalDesignApproved:'Dony · prepare sample',SampleStarted:'Dony · preparing sample',SampleDispatched:'Carrier · sample in transit (receipt unconfirmed)',SampleApproved:'Dony · prepare contract',ContractGenerated:'Customer · review and sign',ContractSigned:'Customer · deposit',ProductionStarted:'Dony · production',OrderShipped:'Carrier · shipment',CustomerReceiptConfirmed:'Customer · balance',ReceiptAutoConfirmed:'Customer · balance'};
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
  const latest=hasCycle?candidates.reduce<Event|null>((last,e)=>!last||Date.parse(e.created_at)>=Date.parse(last.created_at)?e:last,null):null;
  // Generating or replacing a contract changes who acts next, while the order remains PendingContract.
  const entry=order.status==='PendingContract'&&hasCycle?candidates.find(e=>e.event_type==='SampleApproved'):latest;
  const entered=entry?Date.parse(entry.created_at):null;
  const age=entered===null||terminal.has(order.status)?null:(cutoff-entered)/1000;
  const source=latest?.event_type??null;
  // A cycle begins at order creation or the preceding revision decision.
  const cycleSeconds=(cycle:number|null|undefined,end:string)=>{
   if(!cycle||cycle<1)return null;
   const starts=cycle===1?[order.created_at]:resets.filter(e=>e.cycle===cycle-1).map(e=>e.created_at);
   if(starts.length!==1)return null;
   const seconds=(Date.parse(end)-Date.parse(starts[0]))/1000;
   return seconds>=0?seconds:null;
  };
  const approval=events.find(e=>e.event_type==='SampleApproved'&&e.cycle===order.current_sample_cycle&&e.design_version_id===order.design_version_id);
  const approval_seconds=approval?(Date.parse(approval.created_at)-Date.parse(order.created_at))/1000:null;
  const approved_cycle_seconds=approval?cycleSeconds(approval.cycle,approval.created_at):null;
  const revisions=resets.map(e=>({cycle:e.cycle??null,requested_at:e.created_at,cycle_seconds:cycleSeconds(e.cycle,e.created_at)}));
  return {source,responsible:source?responsible[source]??null:null,cycle:order.current_sample_cycle,revisions,approval_seconds,approved_cycle_seconds,order_id:order.order_id,created_at:order.created_at,status:order.status,entered_at:age===null?null:new Date(entered!).toISOString(),open_wait_seconds:age,coverage:terminal.has(order.status)?'Terminal':!allowed?'Timing unavailable for this state':age===null?'Missing current-cycle evidence':'Complete'};
 });
 const groups=[...new Set(rows.map(r=>r.status))].sort().map(status=>{
  const selected=rows.filter(r=>r.status===status),ages=selected.flatMap(r=>r.open_wait_seconds===null?[]:[r.open_wait_seconds]);
  return {status,count:selected.length,terminal:terminal.has(status),timed_count:ages.length,unknown_wait_count:terminal.has(status)?0:selected.length-ages.length,median_seconds:median(ages),min_seconds:ages.length?Math.min(...ages):null,max_seconds:ages.length?Math.max(...ages):null};
 });
 const approvals=rows.flatMap(r=>r.approval_seconds===null?[]:[r.approval_seconds]);
 return {summary:{unit:'orders',observed_until:observedUntil,total:rows.length,groups,approval_median_seconds:median(approvals),approval_sample_size:approvals.length},rows};
}
