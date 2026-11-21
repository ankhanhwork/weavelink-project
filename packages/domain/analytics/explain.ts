// MFG-11 US-4 / §5.5: the model sees only aggregate facts of one saved result and may cite numbers only by placeholder.
export type Fact={id:string;label:string;value:number|string|null;unit:'count'|'vnd'|'ratio'|'hours'|'text'};
export type Evidence={context:Record<string,string|null>;facts:Fact[];definitions:string[];limitations:string[]};
type Payload=Record<string,any>;

/** Redacts contact-like data before any external request; returns null when nothing usable remains. */
export function sanitizeQuestion(value:unknown){
  if(typeof value!=='string')return null;
  const text=value.replace(/[\u0000-\u001f\u007f]/g,' ')
    .replace(/[^\s@]+@[^\s@]+\.[^\s@]+/g,'[redacted]')
    .replace(/\+?\d[\d .-]{7,}\d/g,'[redacted]')
    .replace(/\s+/g,' ').trim();
  return text.length>=3&&text.length<=500?text:null;
}

const definitions:Record<string,string[]>={
  overview:['Orders: orders created in the period (Asia/Ho_Chi_Minh dates).','Cancellations: orders created in the period that are Cancelled at the cutoff.','New customers: customers whose first Dony order falls in the period, not registrations.','Revenue: signed contract total recognized at completion, less refunds of completed orders.','Net cash: accepted deposit/balance by settlement time less their refunds by refund time; late or duplicate receipts and their refunds are excluded.','Design fees: the part of revenue that is design fees; never added again.'],
  funnel:['Each stage counts distinct eligible cohort units reaching that stage on the same chain; overall conversion = stage / eligible entries, step conversion = stage / previous stage.','Not yet progressed is not proven abandonment.','Unknown coverage units are excluded from the denominator; immature units are excluded in fixed follow-up mode.','Current waiting counts orders by their current state at the cutoff; it is separate from conversion.'],
};

/** Builds the minimum aggregate evidence; no customer, order, journey or organization identifiers. */
export function explanationEvidence(p:Payload):Evidence{
  const facts:Fact[]=[];
  const add=(label:string,value:unknown,unit:Fact['unit'])=>{
    if(facts.length>=120)return;
    const v=typeof value==='number'&&Number.isFinite(value)?value:typeof value==='string'?value.slice(0,120):null;
    facts.push({id:`f${facts.length+1}`,label:period?`${label} (${period})`:label,value:unit==='hours'&&typeof v==='number'?Math.round(v/360)/10:v,unit});
  };
  const funnel=p.kind==='order_approval_funnel'||p.kind==='intent_funnel';
  // Self-contained labels stop the model attaching a value to another period.
  const period=p.window?.start_date&&p.window?.end_date?`kỳ báo cáo ${p.window.start_date} đến trước ${p.window.end_date}`:null;
  const product=p.filters?.product_id?(p.products??[]).find((x:any)=>x.product_id===p.filters.product_id)?.name??'Selected product':'All products';
  const context={report:p.kind==='intent_funnel'?`Journey report (${p.unit}, ${p.template})`:p.kind==='order_approval_funnel'?'Order lifecycle conversion':'Overview',
    period_start:p.window?.start_date??null,period_end_exclusive:p.window?.end_date??null,observed_until:p.as_of??null,
    observation:funnel?(p.observation?.mode==='fixed_follow_up'?`fixed ${p.observation.follow_up_days}-day follow-up`:'as of cutoff'):null,
    product,buyer_group:p.filters?.buyer_type??(funnel?null:'All buyer groups'),organization:p.filters?.organization_id?'One organization (filtered)':null,
    dataset:p.dataset??null,definition_version:p.definition_version??null};
  if(!funnel){
    const m=p.metrics??{};
    add('Orders created',m.orders,'count');add('Cancelled from these orders',m.cancellations,'count');add('New ordering customers',m.new_customers,'count');
    add('Recognized revenue',m.revenue_vnd??null,'vnd');add('Net cash collected',m.cash_vnd??null,'vnd');add('Included design fees',m.design_fee_revenue_vnd??null,'vnd');
    add('Days with activity',Array.isArray(p.series)?p.series.length:null,'count');
    // Rank the same local calendar days as the chart, including zero-activity days.
    if(Number.isFinite(m.revenue_vnd)&&Array.isArray(p.series)&&period){
      const daily=new Map<string,number>();
      for(const row of p.series)daily.set(row.date,row.revenue_vnd);
      const start=Date.parse(p.window.start_date),end=Date.parse(p.window.end_date);
      const dayMs=86400000;
      let peak=-Infinity,first='',ties=0,total=0;
      if(end-start<=366*dayMs){
        for(let time=start;time<end;time+=dayMs){
          const date=new Date(time).toISOString().slice(0,10);
          const value=daily.has(date)?daily.get(date)!:0;
          total+=value;
          if(value>peak){peak=value;first=date;ties=1;}
          else if(value===peak)ties++;
        }
      }
      if(first&&total===m.revenue_vnd){
        add('Highest daily recognized order revenue',peak,'vnd');
        add('First date with the highest daily recognized order revenue',first,'text');
        add('Number of days at the highest daily recognized order revenue (one means a unique peak)',ties,'count');
      }
    }
  }else{
    add('Entries in cohort',p.entries,'count');add('Eligible entries',p.eligible,'count');add('Immature entries',p.immature??null,'count');add('Unknown coverage entries',p.unknown_coverage,'count');
    if(p.linked_intents!==undefined)add('Linked intents',p.linked_intents,'count');
    if(p.linked_orders!==undefined)add('Linked orders',p.linked_orders,'count');
    for(const s of p.stages??[]){
      add(`${s.stage}: count`,s.count,'count');add(`${s.stage}: overall conversion`,s.overall_conversion,'ratio');
      if(s.step_conversion!==null)add(`${s.stage}: step conversion from previous stage`,s.step_conversion,'ratio');
      if(s.not_yet_progressed!==null)add(`${s.stage}: not yet progressed from previous stage`,s.not_yet_progressed,'count');
      if(s.transition_median_seconds!==null)add(`${s.stage}: median hours from previous stage`,s.transition_median_seconds,'hours');
    }
    for(const g of p.waiting?.groups??[])add(`Current orders in ${g.status}`,g.count,'count');
    for(const [k,v] of Object.entries(p.service_detail??{}))add(`Design requests: ${k.replace(/_/g,' ')}`,v,'count');
  }
  return {context,facts,definitions:definitions[funnel?'funnel':'overview'],limitations:(Array.isArray(p.limitations)?p.limitations:[]).filter((l:unknown)=>typeof l==='string').slice(0,10)};
}

const format=(f:Fact)=>f.value===null?'không có dữ liệu':typeof f.value==='string'?f.value:
  f.unit==='vnd'?`${f.value.toLocaleString('vi-VN')} ₫`:f.unit==='ratio'?`${(f.value*100).toLocaleString('vi-VN',{maximumFractionDigits:1})}%`:
  f.unit==='hours'?`${f.value.toLocaleString('vi-VN')} giờ`:f.value.toLocaleString('vi-VN');
// The report owns its period; any other or relative period needs a refreshed report (MFG-11 US-4.2).
const otherPeriod=/(?<![\p{L}\p{N}])(tháng trước|tháng này|tháng sau|tuần trước|tuần này|hôm qua|hôm nay|ngày mai|năm ngoái|năm trước|năm nay|quý trước|quý này|last (month|week|year|quarter)|this (month|week|year|quarter)|yesterday|today|quarter|tháng (một|hai|ba|tư|năm|sáu|bảy|tám|chín|mười|giêng|chạp)|tháng \d{1,2}|\d{1,2}\/\d{4}|năm \d{4})(?![\p{L}\p{N}])/iu;
export const asksOtherPeriod=(question:string)=>otherPeriod.test(question);
export function otherPeriodAnswer(evidence:Evidence){
  return {answer_status:'unsupported' as const,findings:[],clarification:null,
    caveats:[`Trợ lý chỉ trả lời về số liệu của báo cáo đang xem (kỳ ${evidence.context.period_start??'?'} đến trước ${evidence.context.period_end_exclusive??'?'}). Nếu bạn cần số liệu của kỳ khác, hãy đổi khoảng thời gian trong bộ lọc, làm mới báo cáo rồi hỏi lại.`]};
}
const statuses=['answered','insufficient_data','unsupported','clarification'] as const;
const placeholder=/\{\{(f\d{1,3})\}\}/g;
// Speculative wording is a hypothesis even when the model calls it a fact (MFG-11 US-4.4).
const hedge=/(?<![\p{L}\p{N}])(có thể|có lẽ|dường như|phải chăng|nhiều khả năng|might|likely|possibly|perhaps|probably)(?![\p{L}\p{N}])/iu;
const labelled=/^\s*(giả thuyết|hypothesis)\s*[:：-]\s*/iu;

/** Every number shown comes from a cited fact; findings with free digits or unknown citations are dropped. */
export function renderExplanation(raw:any,evidence:Evidence){
  if(!raw||raw.contract_version!==1||!statuses.includes(raw.answer_status)||!Array.isArray(raw.findings)||!Array.isArray(raw.caveats))throw Error('INVALID_AI_RESPONSE');
  const byId=new Map(evidence.facts.map(f=>[f.id,f]));let dropped=0;
  const findings=raw.findings.slice(0,5).flatMap((f:any)=>{
    if(typeof f?.text!=='string'||!Array.isArray(f.evidence)){dropped++;return [];}
    const cited=[...f.text.matchAll(placeholder)].map(m=>m[1]);
    const valid=f.text.replace(placeholder,'').search(/\d/)<0&&cited.every(id=>byId.has(id)&&f.evidence.includes(id))&&f.evidence.every((id:unknown)=>typeof id==='string'&&byId.has(id));
    if(!valid||!f.text.trim()||otherPeriod.test(f.text)){dropped++;return [];}
    const ids=[...new Set<string>(f.evidence)];
    const body=f.text.replace(labelled,'');
    const kind:'fact'|'hypothesis'=f.kind==='hypothesis'||labelled.test(f.text)||hedge.test(body)?'hypothesis':'fact';
    const text=body.replace(placeholder,(_:string,id:string)=>format(byId.get(id)!));
    return [{kind,text:(kind==='hypothesis'?`Giả thuyết: ${text}`:text).slice(0,620),evidence:ids.map(id=>({label:byId.get(id)!.label.replace(/ \(kỳ báo cáo [^)]*\)$/,''),value:format(byId.get(id)!)}))}];
  });
  const clean=(t:unknown)=>typeof t==='string'&&t.trim()&&!/\d/.test(t)?t.slice(0,400):null;
  const caveats=raw.caveats.map(clean).filter(Boolean) as string[];
  if(dropped)caveats.push('Một số nhận định đã bị loại vì không khớp với số liệu của báo cáo.');
  const status=raw.answer_status==='answered'&&!findings.length?'insufficient_data':raw.answer_status;
  return {answer_status:status as typeof statuses[number],findings,caveats:caveats.slice(0,9),clarification:clean(raw.clarification)};
}
