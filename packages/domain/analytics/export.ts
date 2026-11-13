// Server-owned projections only. Authorization and source pinning belong to the job service.
export const exportColumns = {
  revenue: ['date','value','cash_collected_vnd','design_fee_revenue_vnd','currency'],
  orders: ['order_id','created_at','status','product_id','product_name','quantity','subtotal','discount','shipping','design_fee_vnd','total','accepted_settled_amount','accepted_refund_amount'],
  customers: ['customer_id','display_name','masked_email','first_order_date','order_count'],
  funnel: ['scope','template','unit','row_kind','stage','observation_mode','follow_up_days','observed_until','entries','eligible','immature','unknown_coverage','eligible_entry_from','eligible_entry_through','product_label','buyer_segment','count','entry_denominator','previous_denominator','overall_conversion','step_conversion','not_yet_progressed','transition_median_seconds','transition_sample_size','current_state','current_state_order_count','open_wait_median_seconds','open_wait_min_seconds','open_wait_max_seconds','open_wait_sample_size','unknown_wait_count','waiting_status'],
} as const;
export type ExportDataset = keyof typeof exportColumns;
type Cell = string | number | null;
export type ExportContext = {
  result_id:string; generated_at:string; source_watermark:string; definition_version:string;
  start_date:string; end_date:string; buyer_type:string|null; product_id:string|null;
  coverage:string; organization_id?:string|null;
};
const uuid=/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i;
const date=/^\d{4}-\d{2}-\d{2}$/;
const bases = {
  revenue:'Daily revenue by completion/refund time; net accepted cash by settlement/refund time; design fees included in revenue.',
  orders:'Orders created in period; status and lifetime accepted settlements/refunds through source cutoff. Settlement columns are not the period cash KPI.',
  customers:'First submitted Dony order in period; filters apply to that first global order; order count is lifetime through source cutoff.',
  funnel:'Entries selected by the named cohort unit and template; stage prefixes use the applied conversion observation. Rates are fractions (0–1). Current-state rows, when supported, use all observed linked cohort orders through observed_until, including immature units; timing without evidence stays empty.',
};
const numeric=new Set(['value','cash_collected_vnd','design_fee_revenue_vnd','quantity','subtotal','discount','shipping','design_fee_vnd','total','accepted_settled_amount','accepted_refund_amount','order_count']);
const signed=new Set(['value','cash_collected_vnd','design_fee_revenue_vnd']);
const funnelIntegers=new Set(['follow_up_days','entries','eligible','immature','unknown_coverage','count','entry_denominator','previous_denominator','not_yet_progressed','transition_sample_size','current_state_order_count','open_wait_sample_size','unknown_wait_count']);
const fractions=new Set(['overall_conversion','step_conversion']);
const durations=new Set(['transition_median_seconds','open_wait_median_seconds','open_wait_min_seconds','open_wait_max_seconds']);
const legacyFunnelDefaults:Record<string,string|null>={row_kind:'conversion_stage',current_state:null,open_wait_min_seconds:null,open_wait_max_seconds:null,open_wait_sample_size:null,unknown_wait_count:null};
const cleanText=(value:unknown):value is string=>typeof value==='string'&&value.length<=32767&&!/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(value);
export function maskExportEmail(email:string) {
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))throw new Error('INVALID_CUSTOMER_EMAIL');
  const [local,domain]=email.split('@');
  return `${local[0]}***@${domain}`;
}
function validDate(value:unknown) {
  return typeof value==='string'&&date.test(value)&&Number.isFinite(Date.parse(`${value}T00:00:00Z`))&&new Date(`${value}T00:00:00Z`).toISOString().slice(0,10)===value;
}
function validTime(value:unknown) {return typeof value==='string'&&/^\d{4}-\d\d-\d\dT/.test(value)&&Number.isFinite(Date.parse(value));}

/** Produces an allowlisted rectangular projection shared by CSV and future XLSX writing. */
export function exportTable(dataset:ExportDataset, rows:readonly Record<string,unknown>[], context:ExportContext) {
  if(!Object.hasOwn(exportColumns,dataset))throw new Error('UNSUPPORTED_EXPORT_DATASET');
  if(rows.length>100000)throw new Error('EXPORT_ROW_LIMIT');
  const contextKeys=['result_id','generated_at','source_watermark','definition_version','start_date','end_date','buyer_type','product_id','organization_id','coverage'];
  if(Object.keys(context).some(k=>!contextKeys.includes(k))||!uuid.test(context.result_id)||!validTime(context.generated_at)||!validTime(context.source_watermark)||
    !validDate(context.start_date)||!validDate(context.end_date)||context.start_date>=context.end_date||
    !cleanText(context.definition_version)||!context.definition_version||!cleanText(context.coverage)||!context.coverage||
    (context.product_id!==null&&!uuid.test(context.product_id))||
    (context.organization_id!=null&&!uuid.test(context.organization_id))||
    (context.buyer_type!==null&&!['BusinessBuyer','ResellerShop'].includes(context.buyer_type)))throw new Error('INVALID_EXPORT_CONTEXT');
  const columns:readonly string[]=exportColumns[dataset];
  const metadata={...context,timezone:'Asia/Ho_Chi_Minh',date_basis:bases[dataset]};
  const values=rows.map(source=>{
    const row=dataset==='funnel'?{...legacyFunnelDefaults,...source}:source;
    if(Object.keys(row).some(k=>!columns.includes(k))||columns.some(k=>!Object.hasOwn(row,k)))throw new Error('INVALID_EXPORT_COLUMNS');
    return columns.map(key=>{
      const v=row[key];
      // Unknown source facts remain empty; the projection's coverage must explain them.
      if(v===null)return null;
      if(fractions.has(key)||durations.has(key)) {
        if(typeof v!=='number'||!Number.isFinite(v)||v<0||(fractions.has(key)&&v>1))throw new Error('INVALID_EXPORT_NUMBER');
      }else if(numeric.has(key)||funnelIntegers.has(key)) {
        if(typeof v!=='number'||!Number.isSafeInteger(v)||(!signed.has(key)&&v<0))throw new Error('INVALID_EXPORT_NUMBER');
      }else {
        if(!cleanText(v))throw new Error('INVALID_EXPORT_TEXT');
        if(key.endsWith('_id')&&!uuid.test(v))throw new Error('INVALID_EXPORT_ID');
        if((key==='date'||key==='first_order_date')&&!validDate(v))throw new Error('INVALID_EXPORT_DATE');
        if(['created_at','observed_until','eligible_entry_from','eligible_entry_through'].includes(key)&&!validTime(v))throw new Error('INVALID_EXPORT_DATE');
        if(key==='currency'&&v!=='VND')throw new Error('INVALID_EXPORT_CURRENCY');
        if(key==='masked_email'&&!/^[^\s@]\*{3}@[^\s@]+\.[^\s@]+$/.test(v))throw new Error('UNMASKED_EXPORT_EMAIL');
      }
      return v as Cell;
    });
  });
  return {columns,rows:values,metadata};
}

function csvCell(value:Cell) {
  if(value===null)return '';
  if(typeof value==='number')return String(value);
  // Leading whitespace/control characters must not hide a spreadsheet formula.
  const safe=/^[\s\uFEFF]*[=+\-@]/u.test(value)||/^[\t\r\n]/.test(value)?`'${value}`:value;
  return `"${safe.replaceAll('"','""')}"`;
}
export function exportCsv(dataset:ExportDataset,rows:readonly Record<string,unknown>[],context:ExportContext) {
  const table=exportTable(dataset,rows,context);
  // Repeat context columns so every CSV record remains machine-readable and self-describing.
  const keys=Object.keys(table.metadata),values=Object.values(table.metadata);
  const lines=[([...table.columns,...keys]).map(csvCell).join(',')];
  for(const row of table.rows)lines.push([...row,...values].map(csvCell).join(','));
  // Empty exports still carry their context without manufacturing a business-data row.
  return {csv:'\uFEFF'+lines.join('\r\n')+'\r\n',metadata:table.metadata,rowCount:table.rows.length};
}

export function exportDownloadLifetime(issuedAt:Date,expiresAt:Date) {
  if(!Number.isFinite(+issuedAt)||!Number.isFinite(+expiresAt))throw new Error('INVALID_EXPORT_TIME');
  const seconds=Math.min(600,Math.floor((+expiresAt-+issuedAt)/1000));
  if(seconds<1)throw new Error('EXPORT_EXPIRED');
  return seconds;
}
