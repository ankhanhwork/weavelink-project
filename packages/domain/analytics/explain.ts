// Saved facts stay on the server. The selector receives available action IDs and their descriptions.
export type Fact={id:string;label:string;value:number|string|null;unit:'count'|'vnd'|'ratio'|'hours'|'seconds'|'text'};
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

export type ExplanationSelection={stage?:string;waiting_state?:string};
type WaitSource={responsible:string|null;source:string|null;count:number};

/** Builds the minimum aggregate evidence; no customer, order, journey or organization identifiers. */
export function explanationEvidence(p:Payload,selection:ExplanationSelection={},waitSources:WaitSource[]=[]):Evidence{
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
  const stage=p.stages?.find((s:Payload)=>s.stage===selection.stage);
  const group=p.waiting?.groups?.find((g:Payload)=>g.status===selection.waiting_state);
  const context={selected_stage:stage?.stage??null,selected_waiting_state:group?.status??null,unit:funnel?(p.unit??'order'):null,report:p.kind==='intent_funnel'?`Journey report (${p.unit}, ${p.template})`:p.kind==='order_approval_funnel'?'Order lifecycle conversion':'Overview',
    period_start:p.window?.start_date??null,period_end_exclusive:p.window?.end_date??null,observed_until:p.as_of??null,
    observation:funnel?(p.observation?.mode==='fixed_follow_up'?`fixed ${p.observation.follow_up_days}-day follow-up`:'as of cutoff'):null,
    product,buyer_group:p.filters?.buyer_type??(funnel?null:'All buyer groups'),organization:p.filters?.organization_id?'One organization (filtered)':null,
    dataset:p.dataset??null,definition_version:p.definition_version??null};
  const rules=[...definitions[funnel?'funnel':'overview']];
  if(!funnel){
    rules.push('Dates use Asia/Ho_Chi_Minh, from the inclusive start to the exclusive end. Creation selects new orders; completion selects recognized revenue even if creation occurred in another period. Recent completed order values are gross contract values; refunds affect net revenue and settlements affect cash.',
      'A customer with any earlier Dony order is not new, even if this is their first order for the filtered product. Activity includes orders, customers or money. Net revenue for a day can be negative when recognized refunds exceed revenue.');
    const m=p.metrics??{};
    add('Orders created',m.orders,'count');add('Cancelled from these orders',m.cancellations,'count');add('New ordering customers',m.new_customers,'count');
    add('Recognized revenue',m.revenue_vnd??null,'vnd');add('Net cash collected',m.cash_vnd??null,'vnd');add('Included design fees',m.design_fee_revenue_vnd??null,'vnd');
    add('Days with activity',Array.isArray(p.series)?p.series.length:null,'count');
    if(period&&Array.isArray(p.series)){
      const start=Date.parse(p.window.start_date),end=Date.parse(p.window.end_date),week=7*86400000;
      const count=Math.ceil((end-start)/week);
      if(count>0&&count<=53&&p.series.every((row:Payload)=>Number.isInteger(row.new_customers)&&row.new_customers>=0)){
        const buckets=Array<number>(count).fill(0);
        for(const row of p.series){
          const index=Math.floor((Date.parse(row.date)-start)/week);
          if(index>=0&&index<count)buckets[index]+=row.new_customers;
        }
        if(buckets.reduce((a,b)=>a+b,0)===m.new_customers){
          const peak=Math.max(...buckets),first=start+buckets.indexOf(peak)*week;
          add('First highest new-customer week, inclusive dates',new Date(first).toISOString().slice(0,10)+' – '+new Date(Math.min(end,first+week)-86400000).toISOString().slice(0,10),'text');
          add('New customers in the highest week',peak,'count');
          add('Number of report weeks tied for most new customers',buckets.filter(n=>n===peak).length,'count');
        }
      }
    }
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
      if(first&&total===m.revenue_vnd&&[...daily.values()].every(Number.isFinite)){
        add('Days with positive recognized revenue',[...daily.values()].filter(n=>n>0).length,'count');
        add('Highest daily recognized order revenue',peak,'vnd');
        add('First date with the highest daily recognized order revenue',first,'text');
        add('Number of days at the highest daily recognized order revenue (one means a unique peak)',ties,'count');
      }
    }
  }else{
    rules.push('Only the unit in context is counted: order = distinct orders, journey = distinct journeys, product_entry = distinct captured product entries (not people, journeys or page reloads). One journey linked to multiple orders reaches the order-created milestone once. Reloading or saving another version does not repeat a milestone.',
      'As-of observes to the cutoff with unequal follow-up. Fixed follow-up observes the same number of days after entry for each mature unit.',
      'Current open waiting age is time since entry into the current state. Completed and Cancelled are terminal, excluded from open waits. Approval duration is a finished interval from creation to approval, including rework. Never substitute approval duration for open waiting age. Without a cycle start or decision the duration for that revision is unknown.',
      'A completed order can have zero balance due and no balance attempt. Payment counts describe attempts across the entire observed order cohort. Fixed follow-up conversion counts distinct eligible units. A zero previous-stage denominator makes step conversion undefined (N/A).');
    if(p.template==='design_service')rules.push('Simple requests pass approval on Simple assessment. Fee acceptance is needed only for Complex requests.');
    add('Counting unit for this saved funnel',context.unit,'text');
    if(stage)add('Selected funnel stage',stage.stage,'text');
    if(group){
      add('Selected inventory state',group.status,'text');
      add('Orders with measurable open waiting age in selected state',group.timed_count,'count');
      for(const [key,label] of [['min_seconds','Minimum'],['median_seconds','Median'],['max_seconds','Maximum']]){
        add(label+' current open waiting age in selected state (seconds)',group[key],'seconds');
      }
      for(const item of waitSources){
        add('Selected state evidence: '+(item.source??'missing event')+' / '+(item.responsible??'responsibility unavailable'),item.count,'count');
      }
    }
    add('Entries in cohort',p.entries,'count');add('Eligible entries',p.eligible,'count');add('Immature entries',p.immature??null,'count');add('Unknown coverage entries',p.unknown_coverage,'count');
    if(p.linked_intents!==undefined)add('Linked intents',p.linked_intents,'count');
    if(p.linked_orders!==undefined)add('Linked orders',p.linked_orders,'count');
    for(const [index,s] of (p.stages??[]).entries()){
      add(`${s.stage}: count`,s.count,'count');add(`${s.stage}: overall conversion`,s.overall_conversion,'ratio');
      if(s.step_conversion!==null)add(`${s.stage}: step conversion from previous stage`,s.step_conversion,'ratio');
      if(s.not_yet_progressed!=null)add(`Reached ${p.stages[index-1]?.stage??'entry'} but not ${s.stage}`,s.not_yet_progressed,'count');
      if(s.transition_median_seconds!=null){
        const short=s.transition_median_seconds<3600;
        add(`${s.stage}: median ${short?'elapsed time':'hours'} from previous stage`,s.transition_median_seconds,short?'seconds':'hours');
      }
    }
    if(p.waiting?.approval_sample_size!==undefined){
      add('Median elapsed time from creation to sample approval including rework, full observed order cohort',p.waiting.approval_median_seconds,'seconds');
      add('Observed orders with sample approval timing',p.waiting.approval_sample_size,'count');
    }
    if(Array.isArray(p.payment_attempts)){
      rules.push('Payment attempt groups are exhaustive. An absent purpose/status pair has zero attempts.');
      for(const purpose of ['DEPOSIT','BALANCE'])for(const status of ['Pending','Failed','Succeeded']){
        if(!p.payment_attempts.some((a:Payload)=>a.purpose===purpose&&a.status===status))add(purpose+' payment attempts with status '+status+', full observed order cohort',0,'count');
      }
    }
    for(const outcome of p.payment_attempts??[])add(`${outcome.purpose} payment attempts with status ${outcome.status}, full observed order cohort`,outcome.count,'count');
    for(const g of p.waiting?.groups??[])add(`Current orders in ${g.status}${g.terminal?' (terminal, excluded from open waiting)':''}`,g.count,'count');
    for(const [k,v] of Object.entries(p.service_detail??{}))add(`Design requests: ${k.replace(/_/g,' ')}`,v,'count');
  }
  return {context,facts,definitions:rules,limitations:(Array.isArray(p.limitations)?p.limitations:[]).filter((l:unknown)=>typeof l==='string').slice(0,10)};
}

export function formatFact(f:Fact,english=false){
  const v=f.value,locale=english?'en-GB':'vi-VN';
  if(v===null)return english?'unavailable':'không có dữ liệu';
  if(typeof v==='string')return v;
  if(f.unit==='vnd')return v.toLocaleString(locale)+' ₫';
  if(f.unit==='ratio')return (v*100).toLocaleString(locale,{maximumFractionDigits:1})+'%';
  if(f.unit==='seconds'||f.unit==='hours'){
    const seconds=f.unit==='hours'?v*3600:v;
    const divisor=seconds>=3600?3600:seconds>=60?60:1;
    const unit=divisor===3600?(english?'h':'giờ'):divisor===60?(english?'min':'phút'):(english?'s':'giây');
    return (seconds/divisor).toLocaleString(locale,{maximumFractionDigits:3})+' '+unit;
  }
  return v.toLocaleString(locale);
}
const fold=(s:string)=>s.normalize('NFD').replace(/\p{M}/gu,'').replaceAll('đ','d').toLowerCase();
const otherPeriod=/(?<![\p{L}\p{N}])(tháng trước|tháng này|tháng sau|tuần trước|tuần này|hôm qua|hôm nay|ngày mai|năm ngoái|năm trước|năm nay|quý trước|quý này|last (month|week|year|quarter)|this (month|week|year|quarter)|yesterday|today|quarter|tháng (một|hai|ba|tư|năm|sáu|bảy|tám|chín|mười|giêng|chạp)|tháng \d{1,2}|\d{1,2}\/\d{4}|năm \d{4})(?![\p{L}\p{N}])/iu;
export function asksOtherPeriod(question:string){
  const words=fold(question);
  const dateBasis=/duoc tinh (o dau|vao|the nao)|tinh (vao|theo) (ky|ngay)|which (period|date)|how (is|are).*counted/.test(words)&&/tao|hoan tat|creat|complet/.test(words);
  if(!otherPeriod.test(question)||dateBasis)return false;
  const metric=/\b(order|orders|sales|revenue|cash|cohort|conversion|customer|customers|report|compare|don|khach|doanh thu|doanh so|tien|ty le|bao cao|so sanh)\b/.test(words);
  const followUp=/^(?:con |what about |how about )?(?:hom qua|hom nay|ngay mai|thang truoc|tuan truoc|yesterday|today|last (?:month|week|year))(?: thi sao)?\s*[?!.]*$/.test(words);
  return metric||followUp;
}

export function englishQuestion(question:string){
  return !/[\u00c0-\u1ef9]/u.test(question.normalize('NFC').replace(/[^\p{L}]/gu,''))&&!/\b(toi|minh|don|khach|thu|ky|thoi tiet|hay|viet|ke|gi|bao nhieu)\b/i.test(fold(question));
}
