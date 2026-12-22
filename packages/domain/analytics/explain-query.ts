// MFG-11 §5.5: the model proposes a typed plan; the server resolves dates and filters, and computes every figure.
import {reportingWindow} from './reporting-window.ts';

type Payload=Record<string,any>;
export type Period={id:string;start:string;end:string}; // calendar dates, both inclusive
type Filters={buyer_type:string|null;product_id:string|null;organization_id:string|null};
const DAY=86400000;
const shift=(date:string,days:number)=>new Date(Date.parse(date)+days*DAY).toISOString().slice(0,10);
const month=(date:string,offset:number)=>new Date(Date.UTC(+date.slice(0,4),+date.slice(5,7)-1+offset,1)).toISOString().slice(0,10);

const metrics:Record<string,{en:string;vi:string;field:string;money?:true}>={
  orders:{en:'Created orders',vi:'Đơn mới tạo',field:'orders'},
  cancellations:{en:'Cancelled from these orders',vi:'Đơn đã hủy trong số đơn mới tạo',field:'cancellations'},
  new_customers:{en:'New customers',vi:'Khách mới',field:'new_customers'},
  revenue:{en:'Recognized revenue',vi:'Doanh thu ghi nhận',field:'revenue_vnd',money:true},
  cash:{en:'Net cash collected',vi:'Tiền thực thu ròng',field:'cash_vnd',money:true},
  design_fees:{en:'Design fees within revenue',vi:'Phí thiết kế trong doanh thu',field:'design_fee_revenue_vnd',money:true},
};
export const queryMetrics=Object.entries(metrics).map(([id,m])=>({id,topic:m.en}));
const buyers:Record<string,string[]>={BusinessBuyer:['Business buyers','Doanh nghiệp'],ResellerShop:['Reseller shops','Cửa hàng bán lại'],Individual:['Individual buyers','Khách cá nhân']};

/** Named periods the model may pick, so it never does calendar arithmetic. Ongoing periods end today. */
export function queryPeriods(now:Date,report:{start_date:string;end_date:string}):Period[]{
  const w=reportingWindow(now),today=shift(w.available_end_exclusive,-1);
  const monday=shift(today,-((new Date(today).getUTCDay()+6)%7)),thisMonth=month(today,0);
  const quarter=month(today,-((+today.slice(5,7)-1)%3)),length=(Date.parse(report.end_date)-Date.parse(report.start_date))/DAY;
  const list:[string,string,string][]=[
    ['report_period',report.start_date,shift(report.end_date,-1)],['before_report_period',shift(report.start_date,-length),shift(report.start_date,-1)],
    ['today',today,today],['yesterday',shift(today,-1),shift(today,-1)],
    ['this_week',monday,today],['last_week',shift(monday,-7),shift(monday,-1)],
    ['this_month',thisMonth,today],['last_month',month(today,-1),shift(thisMonth,-1)],
    ['this_quarter',quarter,today],['last_quarter',month(quarter,-3),shift(quarter,-1)],['this_year',today.slice(0,4)+'-01-01',today],
  ];
  for(let i=1;i<12;i++)list.push([`month_${month(today,-i).slice(0,7).replace('-','_')}`,month(today,-i),shift(month(today,1-i),-1)]);
  return list.filter(([,start])=>start>=w.available_start).map(([id,start,end])=>({id,start,end}));
}

type Context={now:Date;periods:Period[];products:{id:string;product_id:string}[];filters:Filters};
export type QueryPlan={metrics:string[];queries:URLSearchParams[]};

/** Returns null for any plan outside the allowlist and 'range' for dates outside the reporting history. */
export function resolvePlan(raw:unknown,c:Context):QueryPlan|'range'|null{
  if(!raw||typeof raw!=='object')return null;
  const p=raw as Payload;
  if(Object.keys(p).some(k=>!['metrics','periods','buyer_type','product'].includes(k)))return null;
  if(!Array.isArray(p.metrics)||!p.metrics.length||p.metrics.length>6||new Set(p.metrics).size!==p.metrics.length||p.metrics.some((m:unknown)=>typeof m!=='string'||!Object.hasOwn(metrics,m)))return null;
  if(!Array.isArray(p.periods)||p.periods.length<1||p.periods.length>2)return null;
  const buyer=p.buyer_type==='current'?c.filters.buyer_type:p.buyer_type==='all'?null:p.buyer_type;
  if(buyer!==null&&(typeof buyer!=='string'||!Object.hasOwn(buyers,buyer)))return null;
  const product=p.product==='current'?c.filters.product_id:p.product==='all'?null:c.products.find(x=>x.id===p.product)?.product_id;
  if(product===undefined)return null;
  const windows:{start_date:string;end_date:string}[]=[];
  for(const item of p.periods){
    const period=typeof item==='string'?c.periods.find(x=>x.id===item):item;
    if(!period||typeof period.start!=='string'||typeof period.end!=='string')return null;
    if(![period.start,period.end].every(d=>/^\d{4}-\d{2}-\d{2}$/.test(d)&&Number.isFinite(Date.parse(d))))return null;
    try{const w=reportingWindow(c.now,{start_date:period.start,end_date:shift(period.end,1)});windows.push({start_date:w.start_date,end_date:w.end_date});}
    catch{return 'range';}
  }
  windows.sort((a,b)=>a.start_date.localeCompare(b.start_date)||a.end_date.localeCompare(b.end_date));
  if(windows.length===2&&windows[0].start_date===windows[1].start_date&&windows[0].end_date===windows[1].end_date)return null;
  return {metrics:p.metrics,queries:windows.map(w=>new URLSearchParams({...w,...(buyer?{buyer_type:buyer}:{}),...(product?{product_id:product}:{}),...(c.filters.organization_id?{organization_id:c.filters.organization_id}:{})}))};
}

/** Words the answer from saved reports, oldest first; a comparison reads the later period against the earlier one. */
export function renderQuery(plan:QueryPlan,reports:Payload[],english:boolean){
  const t=(en:string,vi:string)=>english?en:vi,locale=english?'en-GB':'vi-VN';
  const date=(d:string)=>d.split('-').reverse().join('/');
  const label=(r:Payload)=>`${date(r.window.start_date)} – ${date(shift(r.window.end_date,-1))}`;
  const days=(r:Payload)=>(Date.parse(r.window.end_date)-Date.parse(r.window.start_date))/DAY;
  const latest=reports[reports.length-1],earlier=reports.length===2?reports[0]:null;
  const findings=plan.metrics.map(id=>{
    const m=metrics[id],value=(r:Payload)=>typeof r.metrics[m.field]==='number'?r.metrics[m.field] as number:null;
    const show=(v:number|null)=>v===null?t('unavailable','không có dữ liệu'):v.toLocaleString(locale)+(m.money?' ₫':'');
    const now=value(latest),before=earlier?value(earlier):null;
    let text=`${t(m.en,m.vi)} (${label(latest)}): ${show(now)}.`;
    if(earlier){
      text+=` ${t('Earlier period','Kỳ trước đó')} (${label(earlier)}): ${show(before)}.`;
      if(now!==null&&before!==null){
        const change=now-before;
        // A percentage of a zero or negative base would mislead.
        const share=before>0?` (${(Math.abs(change)/before*100).toLocaleString(locale,{maximumFractionDigits:1})}%)`:'';
        text+=change?` ${change>0?t('Up','Tăng'):t('Down','Giảm')} ${show(Math.abs(change))}${share}.`:` ${t('No change','Không đổi')}.`;
      }
    }
    return {kind:'fact' as const,text,evidence:reports.map(r=>({label:label(r),value:show(value(r))}))};
  });
  const caveats:string[]=[];
  if(earlier&&days(earlier)!==days(latest))caveats.push(t(`The periods differ in length: ${days(earlier)} and ${days(latest)} days.`,`Hai kỳ dài khác nhau: ${days(earlier)} ngày và ${days(latest)} ngày.`));
  if(reports.some(r=>r.window.end_date===r.window.available_end_exclusive))caveats.push(t('Figures include today, which is not over yet.','Số liệu có tính hôm nay, ngày chưa kết thúc.'));
  if(plan.metrics.some(id=>metrics[id].money)&&reports.some(r=>!String(r.coverage?.financial).startsWith('Complete')))caveats.push(t('Money figures are incomplete. See the source report for its coverage.','Số liệu tiền chưa đầy đủ. Xem phạm vi dữ liệu trong báo cáo nguồn.'));
  const f=latest.filters,product=f.product_id?latest.products.find((x:Payload)=>x.product_id===f.product_id)?.name:null;
  const applied=[product??t('All products','Tất cả sản phẩm'),f.buyer_type?buyers[f.buyer_type][english?0:1]:t('All buyer groups','Tất cả nhóm khách'),f.organization_id?t('One organization (as in the open report)','Một tổ chức (theo báo cáo đang mở)'):t('All organizations','Tất cả tổ chức')].join(' · ');
  return {answer_status:'answered',findings,caveats,clarification:null,applied,queried:reports.map(r=>({result_id:r.result_id,label:label(r),observed_until:r.as_of,expires_at:r.expires_at}))};
}
