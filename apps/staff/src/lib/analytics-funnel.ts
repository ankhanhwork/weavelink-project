import 'server-only';
import {withOrdersConnection} from '@weavelink/auth/orders-db';
import {failure,headers} from '@weavelink/auth/server';
import {salesAdmin} from './analytics-export.ts';
import {ExportRequestError} from '../../../../packages/domain/analytics/export-request.ts';
import {reportingWindow} from '../../../../packages/domain/analytics/reporting-window.ts';
import {orderApprovalFunnel} from '../../../../packages/domain/analytics/order-approval.ts';
import {approvalExportRows} from '../../../../packages/domain/analytics/funnel-export.ts';
import {orderWaiting} from '../../../../packages/domain/analytics/waiting.ts';
import {paymentAttemptsSql} from './analytics-payment-attempts.ts';
import {ProductError,uuid} from './product-input.ts';
import {errorResponse} from './product-admin.ts';
export async function analyticsFunnel(request:Request){
 try{
  const actor=await salesAdmin(request),q=new URL(request.url).searchParams;
  if(!q.has('result_id'))return Response.json(await createFunnel(actor.user_id,q),{headers});
  const id=q.get('result_id');
  if(!id||!uuid.test(id)||[...q.keys()].length!==1)return failure(422,'INVALID_RESULT','Use one saved result without changed filters.');
  return await withOrdersConnection(async client=>{
   await client.query("select set_config('app.order_actor',$1,true),set_config('app.order_role','SalesAdmin',true)",[actor.user_id]);
   const saved=(await client.query("select result_id,generated_at,expires_at,payload from app_private.analytics_results where result_id=$1 and expires_at>statement_timestamp() and payload->>'kind'='order_approval_funnel'",[id])).rows[0];
   if(!saved)return failure(410,'RESULT_UNAVAILABLE','This conversion result expired or is unavailable.');
   return Response.json({...saved.payload,result_id:saved.result_id,generated_at:saved.generated_at,expires_at:saved.expires_at,replayed:true},{headers});
  });
 }catch(error){
  if(error instanceof ProductError)return errorResponse(error);
  return error instanceof ExportRequestError?failure(error.status,error.message,error.status===401?'Your session has ended. Please sign in again.':'Sales Admin access is required.'):failure(503,'FUNNEL_UNAVAILABLE','Order conversion is temporarily unavailable.');
 }
}

/** Runs one validated order-conversion query for an authorized Sales Admin and saves it as an immutable result. */
export async function createFunnel(userId:string,q:URLSearchParams){
  if([...q.keys()].some(k=>!['start_date','end_date','observation_mode','follow_up_days','product_id'].includes(k)||q.getAll(k).length!==1))throw new ProductError(422,'INVALID_FILTER','Use supported filters once each.');
  const productId=q.get('product_id')?.toLowerCase()??null;
  if(productId!==null&&!uuid.test(productId))throw new ProductError(422,'INVALID_PRODUCT','Choose a historical product.');
  let window:ReturnType<typeof reportingWindow>,mode:'as_of'|'fixed_follow_up'='as_of',days=0;
  try{window=reportingWindow(new Date(),{start_date:q.get('start_date')??undefined,end_date:q.get('end_date')??undefined});}catch{throw new ProductError(422,'INVALID_RANGE','Choose a period within the last twelve months.');}
  const raw=q.get('observation_mode')??'as_of';
  if(!['as_of','fixed_follow_up'].includes(raw))throw new ProductError(422,'INVALID_OBSERVATION','Choose a supported observation mode.');
  mode=raw as 'as_of'|'fixed_follow_up';
  if(mode==='fixed_follow_up'){
   const follow=q.get('follow_up_days')??'';days=Number(follow);
   if(!/^\d{1,3}$/.test(follow)||days<1||days>366)throw new ProductError(422,'INVALID_FOLLOW_UP','Choose 1â€“366 calendar days.');
  }else if(q.has('follow_up_days'))throw new ProductError(422,'INVALID_FOLLOW_UP','Follow-up days apply only to fixed follow-up.');
  return withOrdersConnection(async client=>{
   await client.query("select set_config('app.order_actor',$1,true),set_config('app.order_role','SalesAdmin',true)",[userId]);
   const products=(await client.query(`select distinct on (v.product_id) v.product_id,o.product_name_snapshot name from app_private.orders o join app_private.product_versions v using(product_version_id) order by v.product_id,o.created_at desc,o.order_id`)).rows;
   if(productId&&!products.some(p=>p.product_id===productId))throw new ProductError(422,'INVALID_PRODUCT','Choose a product in the available order history.');
   const source=(await client.query(`with cohort as (
     select order_id,created_at,status,design_version_id,current_sample_cycle from app_private.orders where created_at>=$1::timestamptz and created_at<$2::timestamptz and created_at<=statement_timestamp() and ($3::uuid is null or product_version_id in (select product_version_id from app_private.product_versions where product_id=$3)) order by created_at,order_id limit 10001
    ) select statement_timestamp() as_of,${paymentAttemptsSql('cohort')},coalesce(jsonb_agg(jsonb_build_object('order_id',c.order_id,'created_at',c.created_at,'status',c.status,'design_version_id',c.design_version_id,'current_sample_cycle',c.current_sample_cycle,'events',
      (select coalesce(jsonb_agg(jsonb_build_object('event_type',e.event_type,'created_at',e.created_at,'design_version_id',e.details->>'design_version_id','cycle',e.details->'cycle','purpose',e.details->>'purpose','status',e.details->>'status') order by e.created_at,e.event_id),'[]'::jsonb)
       from app_private.order_events e where e.order_id=c.order_id and e.created_at<=statement_timestamp() and e.event_type in ('OrderCreated','DigitalDesignApproved','SampleApproved','SampleRevisionRequested','SampleStarted','SampleDispatched','ContractGenerated','ContractSigned','DemoPaymentSucceeded','ProductionStarted','OrderShipped','CustomerReceiptConfirmed','ReceiptAutoConfirmed','ZeroBalanceCompleted','OrderCancelled'))
     ) order by c.created_at,c.order_id),'[]'::jsonb) orders from cohort c`,[window.start_at,window.end_at_exclusive,productId])).rows[0];
   if(source.orders.length>10000)throw new ProductError(422,'COHORT_LIMIT','Choose a smaller period (maximum 10,000 orders).');
   const asOf=new Date(source.as_of).toISOString();
   const observation=mode==='as_of'?{mode,observed_until:asOf}:{mode,observed_until:asOf,follow_up_days:days};
   const waiting=orderWaiting(source.orders,asOf);
   const payload={payment_attempts:source.payment_attempts,kind:'order_approval_funnel',unit:'order',dataset:'Development / synthetic classroom data',window,filters:{product_id:productId},products,as_of:asOf,cohort_incomplete:Date.parse(window.end_at_exclusive)>Date.parse(asOf),effective_entry_end:Date.parse(window.end_at_exclusive)>Date.parse(asOf)?asOf:window.end_at_exclusive,source_watermark:asOf,definition_version:'mfg11-order-lifecycle-v3',supported_datasets:['funnel'],
    ...orderApprovalFunnel(source.orders,observation),waiting:waiting.summary,limitations:[
     'Order funnel: creation â†’ digital approval â†’ same-version sample approval â†’ contract Ready â†’ Signed â†’ accepted deposit â†’ InProduction â†’ receipt â†’ Completed. No product views or design intents are inferred.',
     'Evidence comes from the available committed order timeline. Missing creation or version links are excluded as unknown coverage.',
     'Nonprogression is not abandonment. Later cancellation does not erase an achieved approval.',
     'A deposit recorded after cancellation is a late receipt, not an accepted deposit. Orders whose current status is beyond their recorded timeline are unknown coverage. Current inventory counts all observed cohort orders, including immature orders. Open age uses the evidenced entry into the current state; sample transit is not customer approval delay.',
     'As-of cohorts have unequal follow-up. Fixed follow-up uses calendar days in Asia/Ho_Chi_Minh.'
    ]};
   const saved=(await client.query('insert into app_private.analytics_results(payload,source_projection) values ($1::jsonb,$2::jsonb) returning result_id,generated_at,expires_at',[JSON.stringify(payload),JSON.stringify({funnel:approvalExportRows(payload).map(row=>({...row,product_label:products.find(p=>p.product_id===productId)?.name??'All historical products'})),waiting:waiting.rows})])).rows[0];
   return {...payload,...saved,replayed:false};
  });
}
