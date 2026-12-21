import 'server-only';
import {withOrdersConnection} from '@weavelink/auth/orders-db';
import {failure,headers} from '@weavelink/auth/server';
import {log} from '@weavelink/auth/telemetry';
import {salesAdmin} from './analytics-export.ts';
import {ExportRequestError} from '../../../../packages/domain/analytics/export-request.ts';
import {orderStates} from '../../../../packages/domain/orders/model.ts';
import {uuid} from './product-input.ts';
export async function analyticsWaiting(request:Request){
 try{
  const actor=await salesAdmin(request),q=new URL(request.url).searchParams,id=q.get('result_id'),page=q.get('page')??'1',state=q.get('state')||null;
  if(!id||!uuid.test(id)||!/^\d{1,6}$/.test(page)||Number(page)<1||(state&&!orderStates.includes(state as typeof orderStates[number]))||[...q.keys()].some(k=>!['result_id','page','state'].includes(k)||q.getAll(k).length!==1))return failure(422,'INVALID_FILTER','Choose a saved result, current state and page.');
  return await withOrdersConnection(async client=>{
   await client.query("select set_config('app.order_actor',$1,true),set_config('app.order_role','SalesAdmin',true)",[actor.user_id]);
   const row=(await client.query(`select payload->>'as_of' as_of,source_projection ? 'waiting' supported,
    (select count(*)::integer from jsonb_array_elements(source_projection->'waiting') item where $3::text is null or item->>'status'=$3) total,
    (select coalesce(jsonb_agg(jsonb_build_object('order_id',item->>'order_id','created_at',item->>'created_at','status',item->>'status','entered_at',item->'entered_at','open_wait_seconds',item->'open_wait_seconds','coverage',item->>'coverage','source',item->'source','responsible',item->'responsible','cycle',item->'cycle','revisions',item->'revisions','approval_seconds',item->'approval_seconds','approved_cycle_seconds',item->'approved_cycle_seconds') order by ordinal),'[]'::jsonb)
     from (select item,ordinal from jsonb_array_elements(source_projection->'waiting') with ordinality r(item,ordinal) where $3::text is null or item->>'status'=$3 order by ordinal limit 25 offset $2) selected) rows
    from app_private.analytics_results where result_id=$1 and expires_at>statement_timestamp() and payload->>'kind' in ('order_approval_funnel','intent_funnel')`,[id,(Number(page)-1)*25,state])).rows[0];
   if(!row)return failure(410,'RESULT_UNAVAILABLE','This saved result expired or is unavailable.');
   if(!row.supported)return failure(422,'UNSUPPORTED_RESULT','Refresh to create a result with current inventory.');
   return Response.json({result_id:id,as_of:row.as_of,total:row.total,rows:row.rows,page:Number(page),page_size:25,state},{headers});
  });
 }catch(error){
  if(error instanceof ExportRequestError)return failure(error.status,error.message,error.status===401?'Your session has ended. Please sign in again.':'Sales Admin access is required.');
  const response=failure(503,'WAITING_UNAVAILABLE','Saved waiting records are temporarily unavailable.');
  const diagnostic=await response.clone().json();
  const code=error&&typeof error==='object'&&'code' in error?error.code:null;
  const category=typeof code==='string'&&['53300','57014','08006','ECONNRESET','ETIMEDOUT','ECONNREFUSED'].includes(code)?code:
   error instanceof Error&&/timeout|timed out/i.test(error.message)?'TIMEOUT':'UNEXPECTED';
  log('error','analytics.waiting.failed',{request_id:diagnostic.error.request_id,category});
  return response;
 }
}
