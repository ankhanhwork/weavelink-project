import 'server-only';
import {withOrdersConnection} from '@weavelink/auth/orders-db';
import {failure,headers} from '@weavelink/auth/server';
import {salesAdmin} from './analytics-export.ts';
import {ExportRequestError} from '../../../../packages/domain/analytics/export-request.ts';
import {reportingWindow} from '../../../../packages/domain/analytics/reporting-window.ts';
import {journeyFunnel} from '../../../../packages/domain/analytics/journey-funnel.ts';
import {approvalExportRows} from '../../../../packages/domain/analytics/funnel-export.ts';
import {orderWaiting} from '../../../../packages/domain/analytics/waiting.ts';
import {paymentAttemptsSql} from './analytics-payment-attempts.ts';
import {uuid} from './product-input.ts';
const waitingSql=`coalesce((select jsonb_agg(jsonb_build_object('order_id',o.order_id,'created_at',o.created_at,'status',o.status,'design_version_id',o.design_version_id,'current_sample_cycle',o.current_sample_cycle,'events',
     (select coalesce(jsonb_agg(jsonb_build_object('event_type',e.event_type,'created_at',e.created_at,'design_version_id',e.details->>'design_version_id','cycle',e.details->'cycle','purpose',e.details->>'purpose','status',e.details->>'status') order by e.created_at,e.event_id),'[]'::jsonb)
      from app_private.order_events e where e.order_id=o.order_id and e.created_at<=statement_timestamp() and e.event_type in ('OrderCreated','DigitalDesignApproved','SampleApproved','SampleRevisionRequested','SampleStarted','SampleDispatched','ContractGenerated','ContractSigned','DemoPaymentSucceeded','ProductionStarted','OrderShipped','CustomerReceiptConfirmed','ReceiptAutoConfirmed','ZeroBalanceCompleted','OrderCancelled'))
    ) order by o.created_at,o.order_id) from linked_orders o),'[]'::jsonb) waiting_orders`;
export async function analyticsIntents(request:Request){
 try{
  const actor=await salesAdmin(request),q=new URL(request.url).searchParams,id=q.get('result_id');
  const allowed=['result_id','unit','template','start_date','end_date','observation_mode','follow_up_days','product_id'];
  if([...q.keys()].some(k=>!allowed.includes(k)||q.getAll(k).length!==1))return failure(422,'INVALID_FILTER','Choose supported filters once each.');
  if(q.has('result_id')&&(!id||!uuid.test(id)||[...q.keys()].length!==1))return failure(422,'INVALID_RESULT','Use one saved result.');
  const productId=q.get('product_id')?.toLowerCase()??null;
  if(productId!==null&&!uuid.test(productId))return failure(422,'INVALID_PRODUCT','Choose a captured product.');
  const unit=q.get('unit')??'journey',template=q.get('template')??'self_design',mode=q.get('observation_mode')??'as_of',days=Number(q.get('follow_up_days'));
  if(!['journey','product_entry'].includes(unit)||!['self_design','existing_design_checkout','design_service'].includes(template)||(unit==='product_entry'&&template!=='self_design'))return failure(422,'INVALID_TEMPLATE','Choose a supported unit and template.');
  if(!['as_of','fixed_follow_up'].includes(mode)||(mode==='fixed_follow_up'?(!/^\d{1,3}$/.test(q.get('follow_up_days')??'')||days<1||days>366):q.has('follow_up_days')))return failure(422,'INVALID_OBSERVATION','Choose an observation mode and 1â€“366 days for fixed follow-up.');
  let window:ReturnType<typeof reportingWindow>|undefined;
  if(!id)try{window=reportingWindow(new Date(),{start_date:q.get('start_date')??undefined,end_date:q.get('end_date')??undefined});}catch{return failure(422,'INVALID_RANGE','Choose a period within the supported reporting window.');}
  return await withOrdersConnection(async client=>{
   await client.query("select set_config('app.order_actor',$1,true),set_config('app.order_role','SalesAdmin',true)",[actor.user_id]);
   if(id){const row=(await client.query("select result_id,generated_at,expires_at,payload from app_private.analytics_results where result_id=$1 and expires_at>statement_timestamp() and payload->>'kind'='intent_funnel'",[id])).rows[0];return row?Response.json({...row.payload,...row,payload:undefined,replayed:true},{headers}):failure(410,'RESULT_UNAVAILABLE','This intent report expired or is unavailable.');}
   const service=template==='design_service';
   const products=(await client.query(service?`select distinct on (p.product_id) p.product_id,p.name from app_private.product_versions p where p.product_id in (select (f->>'product_id')::uuid from jsonb_array_elements(app_private.analytics_service_journeys(statement_timestamp()-interval '366 days',statement_timestamp()+interval '1 day',null)) f) order by p.product_id,p.version desc`:`select distinct on (p.product_id) p.product_id,p.name from app_private.product_versions p where p.product_id in (
    select product_id from app_private.analytics_product_entries union select product_id from app_private.analytics_journeys
   ) order by p.product_id,p.version desc`)).rows;
   if(productId&&!products.some(p=>p.product_id===productId))return failure(422,'INVALID_PRODUCT','Choose a product in the captured history.');
   // A committed design request is the service intent (MFG-11 Â§5.3); its facts come from a narrow Sales Admin function.
   const source=service?(await client.query(`with svc as (select app_private.analytics_service_journeys($1::timestamptz,$2::timestamptz,$3::uuid) facts),
    units as (select u from svc,jsonb_array_elements(svc.facts) u),
    linked_orders as (select o.order_id,o.created_at,o.status,o.design_version_id,o.current_sample_cycle from app_private.orders o
     where o.order_id in (select (u->'orders'->0->>'order_id')::uuid from units where jsonb_array_length(u->'orders')>0) and o.created_at<=statement_timestamp() order by o.created_at,o.order_id)
    select statement_timestamp() as_of,${paymentAttemptsSql('linked_orders')},(select facts from svc) units,(select count(*) from units) child_count,${waitingSql},
     null::timestamptz first_entry,(select min((u->>'entry_at')::timestamptz) from units) first_intent`,[window!.start_at,window!.end_at_exclusive,productId])).rows[0]:(await client.query(`with cohort as (
    select journey_id id,occurred_at entry_at from app_private.analytics_journeys where $3='journey' and template=$4 and occurred_at>=$1::timestamptz and occurred_at<$2::timestamptz and occurred_at<=statement_timestamp() and ($5::uuid is null or product_id=$5)
    union all select product_entry_id,occurred_at from app_private.analytics_product_entries where $3='product_entry' and occurred_at>=$1::timestamptz and occurred_at<$2::timestamptz and occurred_at<=statement_timestamp() and ($5::uuid is null or product_id=$5)
   ), limited as (select * from cohort order by entry_at,id limit 10001), children as (
    select c.id parent_id,j.* from limited c join app_private.analytics_journeys j on (($3='journey' and j.journey_id=c.id) or ($3='product_entry' and j.product_entry_id=c.id))
    where j.template=$4 and j.occurred_at<=statement_timestamp()
   ), linked_orders as (
    select distinct o.order_id,o.created_at,o.status,o.design_version_id,o.current_sample_cycle
    from children j join app_private.analytics_order_attribution a using(journey_id) join app_private.orders o using(order_id)
    where a.occurred_at<=statement_timestamp() and o.created_at<=statement_timestamp()
    order by o.created_at,o.order_id limit 10001
   ), facts as (
    select j.parent_id,jsonb_build_object('journey_id',j.journey_id,'entry_at',j.occurred_at,
     'saved_at',(select min(a.occurred_at) from app_private.analytics_design_attribution a where a.journey_id=j.journey_id and a.occurred_at<=statement_timestamp()),
     'checkout_at',(select c.occurred_at from app_private.analytics_checkouts c where c.journey_id=j.journey_id and c.occurred_at<=statement_timestamp()),
     'orders',(select coalesce(jsonb_agg(jsonb_build_object('order_id',o.order_id,'created_at',o.created_at) order by o.created_at,o.order_id),'[]'::jsonb) from app_private.analytics_order_attribution a join app_private.orders o using(order_id) where a.journey_id=j.journey_id and a.occurred_at<=statement_timestamp() and o.created_at<=statement_timestamp())) fact from children j
   ) select statement_timestamp() as_of,${paymentAttemptsSql('linked_orders')},
    (select count(*) from children) child_count,
    ${waitingSql},
    (select min(occurred_at) from app_private.analytics_product_entries) first_entry,
    (select min(occurred_at) from app_private.analytics_journeys where template=$4) first_intent,
    coalesce((select jsonb_agg(case when $3='journey' then (select fact from facts f where f.parent_id=c.id) else
     jsonb_build_object('product_entry_id',c.id,'entry_at',c.entry_at,'journeys',coalesce((select jsonb_agg(fact) from facts f where f.parent_id=c.id),'[]'::jsonb)) end order by c.entry_at,c.id) from limited c),'[]'::jsonb) units`,[window!.start_at,window!.end_at_exclusive,unit,template,productId])).rows[0];
   if(source.units.length>10000||Number(source.child_count)>10000||source.waiting_orders.length>10000)return failure(422,'COHORT_LIMIT','Choose a smaller cohort (maximum 10,000 entries, linked intents and linked orders).');
   const asOf=new Date(source.as_of).toISOString(),observation=mode==='fixed_follow_up'?{mode:'fixed_follow_up' as const,observed_until:asOf,follow_up_days:days}:{mode:'as_of' as const,observed_until:asOf};
   // Only the first lineage order is the service conversion; later orders from the delivered design are repeat orders.
   const units=service?source.units.map((u:ServiceFact)=>({...u,orders:u.orders.slice(0,1)})):source.units;
   const calculated=journeyFunnel(unit as 'journey'|'product_entry',template as 'self_design'|'existing_design_checkout'|'design_service',units,observation,source.waiting_orders);
   const waiting=orderWaiting(source.waiting_orders,asOf);
   const limitations=service?['Design-service journey: each committed design request is one intent, through request approval (Simple assessment or Complex fee acceptance), first customer-approved delivery, first non-revision quote (checkout started), first order from that requestâ€™s design lineage and the same-order lifecycle to Completed.','Requests are committed business records, not opt-in tracking. Rejected, cancelled and unassessed requests stay in the denominator as nonprogression.','Later orders from the delivered design are repeat orders and are counted separately, not as additional conversions. Buyer-segment filtering is unavailable.']:['Partial journey report: explicitly recorded entries/intents through the same-order lifecycle to Completed (digital and sample approval, contract Ready/Signed, accepted deposit, InProduction, receipt). Design-service requests are reported under the Design service template.','Tracking is an opt-in local synthetic test deployment, with incomplete collection coverage. Rates describe the captured cohort only, not all customers or visits.','Missing historical links are never inferred from customer/product/design matches. Guest traffic and buyer-segment filtering are unavailable.','Linked-intent/order counts use the full observed cohort and are not fixed-follow-up conversion denominators. Current waiting inventory counts distinct explicitly linked orders from this full observed cohort, including immature entries. It does not count entries or intents; unlinked orders are excluded.'];
   const payload={payment_attempts:source.payment_attempts,kind:'intent_funnel',unit,template,dataset:'Development / synthetic classroom data',window,filters:{product_id:productId},products,cohort_incomplete:Date.parse(window!.end_at_exclusive)>Date.parse(asOf),effective_entry_end:Date.parse(window!.end_at_exclusive)>Date.parse(asOf)?asOf:window!.end_at_exclusive,waiting:waiting.summary,as_of:asOf,source_watermark:asOf,definition_version:'mfg11-explicit-intent-lifecycle-v4',supported_datasets:['funnel'],first_recorded_entry:source.first_entry,first_recorded_intent:source.first_intent,collection_coverage:service?'Committed design-request records':'Incomplete; captured cohort only',...(service?{service_detail:serviceDetail(source.units)}:{}),limitations,...calculated};
   const rows=approvalExportRows({...calculated,waiting:waiting.summary}).map(row=>({...row,unit,template,product_label:products.find(p=>p.product_id===productId)?.name??'All captured products',buyer_segment:'Unknown / unavailable'}));
   const saved=(await client.query('insert into app_private.analytics_results(payload,source_projection) values($1::jsonb,$2::jsonb) returning result_id,generated_at,expires_at',[JSON.stringify(payload),JSON.stringify({funnel:rows,waiting:waiting.rows})])).rows[0];
   return Response.json({...payload,...saved,replayed:false},{headers});
  });
 }catch(error){return error instanceof ExportRequestError?failure(error.status,error.message,error.status===401?'Your session has ended. Please sign in again.':'Sales Admin access is required.'):failure(503,'INTENTS_UNAVAILABLE','Intent conversion is temporarily unavailable.');}
}

type ServiceFact={journey_id:string;entry_at:string;complexity:string|null;state:string;assigned:boolean;fee_accepted:boolean;approved_at:string|null;delivered_at:string|null;checkout_at:string|null;orders:{order_id:string;created_at:string}[]};
// MFG-11 Â§5.3 detail: assessment, fee acceptance and assignment are shown beside, not inside, the funnel.
export function serviceDetail(units:ServiceFact[]){
 const count=(f:(u:ServiceFact)=>boolean)=>units.filter(f).length;
 return {requests:units.length,simple:count(u=>u.complexity==='Simple'),complex:count(u=>u.complexity==='Complex'),unassessed:count(u=>!u.complexity),
  fee_accepted:count(u=>u.fee_accepted),assigned:count(u=>u.assigned),rejected:count(u=>u.state==='Rejected'),cancelled:count(u=>u.state==='Cancelled'),
  repeat_orders:units.reduce((n,u)=>n+Math.max(0,u.orders.length-1),0)};
}
