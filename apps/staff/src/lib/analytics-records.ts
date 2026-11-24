import 'server-only';
import {withOrdersConnection} from '@weavelink/auth/orders-db';
import {failure,headers} from '@weavelink/auth/server';
import {salesAdmin} from './analytics-export.ts';
import {ExportRequestError} from '../../../../packages/domain/analytics/export-request.ts';
import {uuid} from './product-input.ts';
export async function analyticsRecords(request:Request){
 try{
  const actor=await salesAdmin(request),q=new URL(request.url).searchParams,id=q.get('result_id'),page=q.get('page')??'1';
  const basis=q.get('basis')??'created';
  if(!['created','completed'].includes(basis))return failure(422,'INVALID_BASIS','Choose created or completed orders.');
  const completed=basis==='completed';
  if(!id||!uuid.test(id)||!/^\d{1,6}$/.test(page)||Number(page)<1||[...q.keys()].some(k=>!['result_id','page','basis'].includes(k)||q.getAll(k).length!==1))return failure(422,'INVALID_PAGE','Choose a saved result and valid page.');
  return await withOrdersConnection(async client=>{
   await client.query("select set_config('app.order_actor',$1,true),set_config('app.order_role','SalesAdmin',true)",[actor.user_id]);
   const row=(await client.query(`select payload->'filters' filters,payload->>'as_of' as_of,
    jsonb_array_length(source_projection->$3::text) total,
    (select coalesce(jsonb_agg(jsonb_build_object('order_id',item->>'order_id',${completed?"'completed_at',item->>'completed_at'":"'created_at',item->>'created_at'"},'status',item->>'status','product_name',item->>'product_name','quantity',item->'quantity','total',item->'total') order by ordinal),'[]'::jsonb)
     from jsonb_array_elements(source_projection->$3::text) with ordinality as r(item,ordinal) where ordinal>$2::bigint and ordinal<=$2::bigint+25) rows
    from app_private.analytics_results where result_id=$1 and expires_at>statement_timestamp()`,[id,(Number(page)-1)*25,completed?'completed_orders':'orders'])).rows[0];
   if(!row)return failure(410,'RESULT_UNAVAILABLE','The saved result expired or is unavailable.');
   if(row.total===null)return failure(422,'UNSUPPORTED_RESULT','Refresh the report to create supporting records.');
   return Response.json({...row,result_id:id,page:Number(page),page_size:25,date_basis:completed?'Completed in the applied period, newest completion first. Amount is the signed contract total.':'Orders created in the applied period; values frozen at the saved cutoff.'},{headers});
  });
 }catch(error){return error instanceof ExportRequestError?failure(error.status,error.message,error.status===401?'Your session has ended. Please sign in again.':'Sales Admin access is required.'):failure(503,'RECORDS_UNAVAILABLE','Supporting records are temporarily unavailable.');}
}
