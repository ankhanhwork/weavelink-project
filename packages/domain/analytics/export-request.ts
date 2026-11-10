const uuid=/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i;
export type ExportRequest={result_id:string;dataset:'revenue'|'orders'|'customers'|'funnel';format:'csv'|'xlsx'};
export class ExportRequestError extends Error {
  status:number;
  constructor(status:number,code:string){super(code);this.status=status;}
}
export function parseExportRequest(value:unknown,key:string|null):ExportRequest {
  if(!key||!uuid.test(key))throw new ExportRequestError(422,'INVALID_IDEMPOTENCY_KEY');
  if(!value||typeof value!=='object'||Array.isArray(value))throw new ExportRequestError(422,'INVALID_EXPORT_REQUEST');
  const b=value as Record<string,unknown>;
  if(Object.keys(b).some(k=>!['result_id','dataset','format'].includes(k))||typeof b.result_id!=='string'||!uuid.test(b.result_id)||
    typeof b.dataset!=='string'||!['revenue','orders','customers','funnel'].includes(b.dataset)||typeof b.format!=='string'||!['csv','xlsx'].includes(b.format))throw new ExportRequestError(422,'INVALID_EXPORT_REQUEST');
  return {result_id:b.result_id.toLowerCase(),dataset:b.dataset as ExportRequest['dataset'],format:b.format as ExportRequest['format']};
}
export type ExportJob={request:ExportRequest;state:'Queued'|'Running'|'Succeeded'|'Failed';failure:'transient'|'row_limit'|'source_unavailable'|null};
/** Caller authorizes first and locks the actor/key record transactionally before this decision.
 * A queued/running job owns a pinned projection, independent of the result's later expiry.
 */
export function exportRequestAction(request:ExportRequest,existing:ExportJob|undefined,source:{expires_at:string;supported_datasets:readonly string[]}|undefined,now:Date):'create'|'replay'|'retry' {
  if(!Number.isFinite(+now))throw new ExportRequestError(422,'INVALID_EXPORT_TIME');
  if(existing) {
    const prior=existing.request;
    if(prior.result_id!==request.result_id||prior.dataset!==request.dataset||prior.format!==request.format)throw new ExportRequestError(409,'IDEMPOTENCY_CONFLICT');
    if(existing.state==='Failed'&&existing.failure==='transient')return 'retry';
    return 'replay';
  }
  if(!source||!Number.isFinite(Date.parse(source.expires_at))||Date.parse(source.expires_at)<=+now)throw new ExportRequestError(410,'RESULT_UNAVAILABLE');
  if(!source.supported_datasets.includes(request.dataset))throw new ExportRequestError(422,'UNSUPPORTED_RESULT_DATASET');
  return 'create';
}
