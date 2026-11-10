import 'server-only';
import {timingSafeEqual} from 'node:crypto';
import {withOrdersConnection} from '@weavelink/auth/orders-db';
import {storageRequest} from '@weavelink/auth/storage';
import {failure,headers} from '@weavelink/auth/server';
import {runAnalyticsExport} from './analytics-export-worker.ts';
export async function maintainAnalytics(request:Request){
 const secret=process.env.ANALYTICS_WORKER_SECRET,supplied=request.headers.get('authorization')??'';
 if(!secret||!/^[a-f0-9]{64}$/.test(secret))return failure(503,'WORKER_UNCONFIGURED','Analytics maintenance is not configured.');
 const expected=`Bearer ${secret}`;
 if(Buffer.byteLength(expected)!==Buffer.byteLength(supplied)||!timingSafeEqual(Buffer.from(expected),Buffer.from(supplied)))return failure(403,'FORBIDDEN','This request is not allowed.');
 try{
  const jobs=await withOrdersConnection(async client=>{
   await client.query('reset role; set local role weavelink_analytics_worker');
   await client.query(`update app_private.analytics_export_requests set state='Failed',lease_id=null,lease_expires_at=null,finished_at=statement_timestamp(),safe_error_code='SOURCE_UNAVAILABLE',source_projection=null where state='Running' and lease_expires_at<statement_timestamp() and attempt>=5`);
   return (await client.query(`select export_id from app_private.analytics_export_requests where attempt<5 and (state='Queued' or (state='Running' and lease_expires_at<statement_timestamp()) or (state='Failed' and safe_error_code in ('TRANSIENT','STORAGE_FAILED') and finished_at<statement_timestamp()-interval '1 minute')) order by created_at limit 5`)).rows;
  });
  for(const job of jobs)await runAnalyticsExport(job.export_id);
  const expired=await withOrdersConnection(async client=>{
   await client.query('reset role; set local role weavelink_analytics_worker');
   return (await client.query(`select export_id,storage_key from app_private.analytics_export_requests where (state='Succeeded' and file_expires_at<=statement_timestamp()) or (state='Failed' and finished_at+interval '168 hours'<=statement_timestamp()) order by finished_at limit 25`)).rows;
  });
  let removed=0;
  for(const job of expired){
   if(job.storage_key){
    if(!/^analytics-exports\/[a-f0-9-]{36}\.(csv|xlsx)$/.test(job.storage_key))continue;
    const response=await storageRequest(`/object/${job.storage_key}`,{method:'DELETE'});
    if(!response.ok&&response.status!==404)continue;
   }
   await withOrdersConnection(async client=>{await client.query('reset role; set local role weavelink_analytics_worker');await client.query('delete from app_private.analytics_export_requests where export_id=$1',[job.export_id]);});removed++;
  }
  const results=await withOrdersConnection(async client=>{
   await client.query('reset role; set local role weavelink_analytics_worker');
   return (await client.query(`delete from app_private.analytics_results where result_id in (select r.result_id from app_private.analytics_results r where r.expires_at<=statement_timestamp() and not exists(select 1 from app_private.analytics_export_requests e where e.result_id=r.result_id) order by r.expires_at limit 100)`)).rowCount;
  });
  // MFG-11 §5.7: analytics-only journey facts past 13 months, never needed by an in-window cohort or open order.
  // Retention failure (e.g. function not yet deployed) must not stop export recovery or cleanup.
  const retired=await withOrdersConnection(async client=>{
   await client.query('reset role; set local role weavelink_analytics_worker');
   return (await client.query('select app_private.analytics_retire_journey_facts(500) counts')).rows[0]?.counts??null;
  }).catch(()=>'unavailable');
  return Response.json({processed:jobs.length,removed_exports:removed,removed_results:results,retired_journey_facts:retired},{headers});
 }catch{return failure(503,'MAINTENANCE_UNAVAILABLE','Analytics maintenance will retry later.');}
}
