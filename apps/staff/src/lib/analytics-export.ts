import 'server-only';
import {createHash,createHmac,timingSafeEqual} from 'node:crypto';
import {withAuthConnection,withOrdersConnection} from '@weavelink/auth/orders-db';
import {readSessionToken,sameOrigin,tokenHash} from '@weavelink/auth/security';
import {failure,headers,originFor,readBody} from '@weavelink/auth/server';
import {exportRequestAction,ExportRequestError,parseExportRequest} from '../../../../packages/domain/analytics/export-request.ts';
import {exportDownloadLifetime,exportTable} from '../../../../packages/domain/analytics/export.ts';
import {uuid} from './product-input.ts';
import {storageConfig,storageRequest} from '@weavelink/auth/storage';

type Identity={user_id:string;capability:string};
type ExportRow={export_id:string;result_id:string;dataset:'revenue'|'orders'|'customers'|'funnel';format:'csv'|'xlsx';state:'Queued'|'Running'|'Succeeded'|'Failed';safe_error_code:string|null;row_count:number|null;created_at:string;finished_at:string|null;file_expires_at:string|null};

export async function salesAdmin(request:Request):Promise<Identity> {
  const token=readSessionToken(request.headers.get('cookie'),'Staff');
  if(!token)throw new ExportRequestError(401,'AUTHENTICATION_REQUIRED');
  const identity=await withAuthConnection(async client=>(await client.query("select user_id,capability from app_private.resolve_session($1,'Staff')",[tokenHash(token)])).rows[0]);
  if(!identity)throw new ExportRequestError(401,'AUTHENTICATION_REQUIRED');
  if(identity.capability!=='SalesAdmin')throw new ExportRequestError(403,'FORBIDDEN');
  return identity;
}
const failureKind=(code:string|null)=>code==='TRANSIENT'?'transient':code==='ROW_LIMIT'?'row_limit':'source_unavailable';
const responseRow=(row:ExportRow)=>({export_id:row.export_id,result_id:row.result_id,dataset:row.dataset,format:row.format,state:row.state,row_count:row.row_count,created_at:row.created_at,finished_at:row.finished_at,file_expires_at:row.file_expires_at,error_code:row.safe_error_code});
const errorMessage=(code:string)=>({AUTHENTICATION_REQUIRED:'Please sign in.',FORBIDDEN:'Sales Admin access is required.',ORIGIN_DENIED:'This request is not allowed.',INVALID_EXPORT_REQUEST:'Choose a saved result, dataset and file format.',INVALID_IDEMPOTENCY_KEY:'Supply a UUID idempotency key.',IDEMPOTENCY_CONFLICT:'This idempotency key already belongs to another export.',RESULT_UNAVAILABLE:'The saved result expired or is unavailable.',UNSUPPORTED_RESULT_DATASET:'That dataset is not available in this saved result.'}[code]??'Analytics export is temporarily unavailable.');
function fail(error:unknown) {
  if(error instanceof ExportRequestError)return failure(error.status,error.message,errorMessage(error.message));
  return failure(503,'ANALYTICS_EXPORT_UNAVAILABLE',errorMessage('ANALYTICS_EXPORT_UNAVAILABLE'));
}

export async function createAnalyticsExport(request:Request) {
  try {
    if(!sameOrigin(request.headers.get('origin'),originFor('Staff')))throw new ExportRequestError(403,'ORIGIN_DENIED');
    const identity=await salesAdmin(request);
    let body:Record<string,unknown>;
    try{body=await readBody(request,1024);}catch{throw new ExportRequestError(422,'INVALID_EXPORT_REQUEST');}
    const parsed=parseExportRequest(body,request.headers.get('idempotency-key'));
    if(!['revenue','orders','customers','funnel'].includes(parsed.dataset))throw new ExportRequestError(422,'UNSUPPORTED_RESULT_DATASET');
    const dataset=parsed.dataset;
    return await withOrdersConnection(async client=>{
      await client.query("select set_config('app.order_actor',$1,true),set_config('app.order_role','SalesAdmin',true)",[identity.user_id]);
      const fields='export_id,result_id,dataset,format,state,safe_error_code,row_count,created_at,finished_at,file_expires_at';
      let existing=(await client.query(`select ${fields} from app_private.analytics_export_requests where actor_user_id=$1 and idempotency_key=$2`,[identity.user_id,request.headers.get('idempotency-key')])).rows[0] as ExportRow|undefined;
      if(existing){
        exportRequestAction(parsed,{request:{result_id:existing.result_id,dataset:existing.dataset,format:existing.format},state:existing.state,failure:existing.state==='Failed'?failureKind(existing.safe_error_code):null},undefined,new Date());
        // The worker owns transient retries; this endpoint safely replays the durable job identity.
        return Response.json(responseRow(existing),{status:200,headers});
      }
      const source=(await client.query(`select result_id,generated_at,expires_at,payload,source_projection -> $2::text as projection
        from app_private.analytics_results where result_id=$1 and expires_at>statement_timestamp()`,[parsed.result_id,parsed.dataset])).rows[0];
      exportRequestAction(parsed,undefined,source?{expires_at:source.expires_at,supported_datasets:Array.isArray(source.payload?.supported_datasets)?source.payload.supported_datasets:[]}:undefined,new Date());
      if(!source||!Array.isArray(source.projection))throw new ExportRequestError(410,'RESULT_UNAVAILABLE');
      const context={result_id:source.result_id,generated_at:new Date(source.generated_at).toISOString(),source_watermark:String(source.payload?.source_watermark),definition_version:String(source.payload?.definition_version),start_date:String(source.payload?.window?.start_date),end_date:String(source.payload?.window?.end_date),buyer_type:source.payload?.filters?.buyer_type??null,product_id:source.payload?.filters?.product_id??null,organization_id:source.payload?.filters?.organization_id??null,coverage:String(parsed.dataset==='revenue'?source.payload?.coverage?.financial:source.payload?.coverage?.orders)};
      if(dataset==='funnel')context.coverage=Array.isArray(source.payload?.limitations)?source.payload.limitations.join(' '):'Partial approval report; coverage unavailable.';
      // Oversize sources become durable ROW_LIMIT failures in the worker.
      if(source.projection.length<=100000)exportTable(dataset,source.projection,context);
      const pinned={rows:source.projection,context};
      const requestHash=createHash('sha256').update(JSON.stringify(parsed)).digest('hex');
      const inserted=(await client.query(`insert into app_private.analytics_export_requests(actor_user_id,idempotency_key,result_id,dataset,format,request_hash,source_projection)
        values($1,$2,$3,$4,$5,$6,$7::jsonb) on conflict(actor_user_id,idempotency_key) do nothing returning ${fields}`,
        [identity.user_id,request.headers.get('idempotency-key'),parsed.result_id,parsed.dataset,parsed.format,requestHash,JSON.stringify(pinned)])).rows[0] as ExportRow|undefined;
      if(inserted)return Response.json(responseRow(inserted),{status:202,headers});
      existing=(await client.query(`select ${fields} from app_private.analytics_export_requests where actor_user_id=$1 and idempotency_key=$2`,[identity.user_id,request.headers.get('idempotency-key')])).rows[0] as ExportRow|undefined;
      if(!existing)throw new Error('EXPORT_INSERT_RACE');
      exportRequestAction(parsed,{request:{result_id:existing.result_id,dataset:existing.dataset,format:existing.format},state:existing.state,failure:existing.state==='Failed'?failureKind(existing.safe_error_code):null},undefined,new Date());
      return Response.json(responseRow(existing),{status:200,headers});
    });
  }catch(error){return fail(error);}
}

export async function analyticsExportStatus(request:Request,id:string) {
  try {
    if(!uuid.test(id))throw new ExportRequestError(404,'RESULT_UNAVAILABLE');
    const identity=await salesAdmin(request);
    const row=await withOrdersConnection(async client=>{
      await client.query("select set_config('app.order_actor',$1,true),set_config('app.order_role','SalesAdmin',true)",[identity.user_id]);
      return (await client.query(`select export_id,result_id,dataset,format,state,safe_error_code,row_count,created_at,finished_at,file_expires_at,storage_key
        from app_private.analytics_export_requests where export_id=$1`,[id])).rows[0] as (ExportRow&{storage_key:string|null})|undefined;
    });
    if(!row)throw new ExportRequestError(404,'RESULT_UNAVAILABLE');
    const now=new Date(),expiry=row.file_expires_at?new Date(row.file_expires_at):null;
    const expired=expiry!==null&&+expiry<=+now;
    const available=row.state==='Succeeded'&&expiry&&!expired&&row.storage_key===`analytics-exports/${id}.${row.format}`;
    const query=new URL(request.url).searchParams;
    const session=readSessionToken(request.headers.get('cookie'),'Staff')!;
    const signature=(until:string)=>createHmac('sha256',storageConfig().secret)
      .update(['analytics-download',id,until,tokenHash(session)].join(':')).digest('hex');
    if(query.has('download')){
      const until=query.get('download')??'',token=query.get('signature')??'';
      if(!available||!/^\d{13}$/.test(until)||Number(until)<=+now||Number(until)>+expiry!||!/^[0-9a-f]{64}$/.test(token)||!timingSafeEqual(Buffer.from(token),Buffer.from(signature(until))))throw new ExportRequestError(410,'RESULT_UNAVAILABLE');
      const file=await storageRequest('/object/authenticated/'+row.storage_key);
      if(!file.ok||!file.body)throw Error('DOWNLOAD_UNAVAILABLE');
      return new Response(file.body,{headers:{...headers,'Content-Type':row.format==='csv'?'text/csv':'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet','Content-Disposition':`attachment; filename="WeaveLink-report.${row.format}"`}});
    }
    let download_url=null;
    if(available&&+expiry!-+now>=1000){
      const until=String(+now+1000*exportDownloadLifetime(now,expiry!));
      const url=new URL('/api/admin/analytics/exports/'+id,originFor('Staff'));
      url.search=new URLSearchParams({download:until,signature:signature(until)}).toString();
      download_url=url.href;
    }
    return Response.json({...responseRow(row),download_url,expired},{headers});
  }catch(error){return fail(error);}
}
