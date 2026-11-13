import 'server-only';
import {randomUUID} from 'node:crypto';
import ExcelJS from 'exceljs';
import {withAuthConnection,withOrdersConnection} from '@weavelink/auth/orders-db';
import {storageRequest,storageConfig} from '@weavelink/auth/storage';
import {exportCsv,exportTable,exportDownloadLifetime} from '../../../../packages/domain/analytics/export.ts';
import type {ExportContext,ExportDataset} from '../../../../packages/domain/analytics/export.ts';

export async function exportFile(dataset:ExportDataset,format:'csv'|'xlsx',rows:Record<string,unknown>[],context:ExportContext){
 const table=exportTable(dataset,rows,context);
 if(format==='csv')return {data:Buffer.from(exportCsv(dataset,rows,context).csv),mime:'text/csv',count:rows.length};
 const book=new ExcelJS.Workbook(),sheet=book.addWorksheet('Report'),metadata=book.addWorksheet('Context');
 sheet.addRow([...table.columns]);for(const row of table.rows)sheet.addRow(row);
 sheet.getRow(1).font={bold:true};sheet.views=[{state:'frozen',ySplit:1}];
 sheet.columns.forEach(c=>{c.width=24;});
 for(const [key,value] of Object.entries(table.metadata))metadata.addRow([key,value]);
 metadata.columns=[{width:26},{width:100}];
 return {data:Buffer.from(await book.xlsx.writeBuffer()),mime:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',count:rows.length};
}
export async function runAnalyticsExport(id:string){
 const lease=randomUUID();
 const job=await withOrdersConnection(async client=>{
  await client.query('reset role; set local role weavelink_analytics_worker');
  return (await client.query(`update app_private.analytics_export_requests set state='Running',lease_id=$2,lease_expires_at=statement_timestamp()+interval '2 minutes',started_at=statement_timestamp(),finished_at=null,safe_error_code=null,attempt=attempt+1
   where export_id=$1 and attempt<5 and (state='Queued' or (state='Running' and lease_expires_at<statement_timestamp()) or (state='Failed' and safe_error_code in ('TRANSIENT','STORAGE_FAILED')))
   returning export_id,actor_user_id,dataset,format,source_projection`,[id,lease])).rows[0];
 });
 if(!job)return;
 try{
  const authorized=await withAuthConnection(async client=>(await client.query("select 1 from app_private.users u join app_private.staff_accounts s using(user_id) where u.user_id=$1 and u.active and u.closed_at is null and s.status='Active' and s.role='SalesAdmin'",[job.actor_user_id])).rowCount);
  if(!authorized)throw Error('SOURCE_UNAVAILABLE');
  if(!job.source_projection||!Array.isArray(job.source_projection.rows))throw Error('SOURCE_UNAVAILABLE');
  const file=await exportFile(job.dataset,job.format,job.source_projection.rows,job.source_projection.context);
  if(file.data.length>52428800)throw Error('INVALID_PROJECTION');
  const key=`analytics-exports/${id}.${job.format}`;
  const uploaded=await storageRequest(`/object/${key}`,{method:'POST',headers:{'Content-Type':file.mime,'x-upsert':'true'},body:new Uint8Array(file.data)});
  if(!uploaded.ok)throw Error('STORAGE_FAILED');
  await withOrdersConnection(async client=>{
   await client.query('reset role; set local role weavelink_analytics_worker');
   await client.query(`update app_private.analytics_export_requests set state='Succeeded',lease_id=null,lease_expires_at=null,finished_at=statement_timestamp(),file_expires_at=statement_timestamp()+interval '168 hours',storage_key=$3,row_count=$4,source_projection=null
    where export_id=$1 and lease_id=$2 and state='Running'`,[id,lease,key,file.count]);
  });
 }catch(error){
  const message=error instanceof Error?error.message:'';
  const code=message==='EXPORT_ROW_LIMIT'?'ROW_LIMIT':message==='SOURCE_UNAVAILABLE'?'SOURCE_UNAVAILABLE':message.startsWith('INVALID_')||message.startsWith('UNMASKED_')?'INVALID_PROJECTION':message==='STORAGE_FAILED'?'STORAGE_FAILED':'TRANSIENT';
  await withOrdersConnection(async client=>{
   await client.query('reset role; set local role weavelink_analytics_worker');
   await client.query(`update app_private.analytics_export_requests set state='Failed',lease_id=null,lease_expires_at=null,finished_at=statement_timestamp(),safe_error_code=$3 where export_id=$1 and lease_id=$2 and state='Running'`,[id,lease,code]);
  });
 }
}
export async function exportDownloadUrl(key:string,expiry:string){
 if(!/^analytics-exports\/[a-f0-9-]{36}\.(csv|xlsx)$/.test(key))throw Error('INVALID_EXPORT_KEY');
 const expiresIn=exportDownloadLifetime(new Date(),new Date(expiry));
 const response=await storageRequest(`/object/sign/${key}`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({expiresIn,download:`WeaveLink-report.${key.endsWith('.csv')?'csv':'xlsx'}`})});
 if(!response.ok)throw Error('DOWNLOAD_UNAVAILABLE');
 const body=await response.json(),{origin}=storageConfig();
 if(typeof body.signedURL!=='string'||!body.signedURL.startsWith(`/object/sign/${key}?`))throw Error('INVALID_DOWNLOAD_URL');
 return new URL(`/storage/v1${body.signedURL}`,origin).toString();
}
