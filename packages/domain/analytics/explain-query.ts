// MFG-11 §5.5: the model proposes a typed plan; the server resolves dates and filters, and computes every figure.
import {reportingWindow} from './reporting-window.ts';
import {approvalStages} from './order-approval.ts';

type Payload=Record<string,any>;
export type Period={id:string;start:string;end:string}; // calendar dates, both inclusive
type Filters={buyer_type?:string|null;product_id?:string|null;organization_id?:string|null};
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
const buyers:Record<string,string[]>={BusinessBuyer:['Business buyers','Doanh nghiệp'],Individual:['Individual buyers','Khách cá nhân']};

// Metrics whose per-product parts add up to the Overview total. New customers do not: first orders are counted across Dony.
const rankable=['orders','cancellations','revenue','cash','design_fees'];
const stageNames:Record<string,string>={'Order created':'Đã tạo đơn','Digital design approved':'Đã duyệt thiết kế số','Physical sample approved':'Đã duyệt mẫu thật','Contract ready':'Hợp đồng sẵn sàng','Contract signed':'Hợp đồng đã ký','Deposit accepted':'Đã nhận cọc','Production started':'Đã bắt đầu sản xuất','Receipt recorded':'Đã ghi nhận nhận hàng','Completed':'Hoàn tất'};
// An open-funnel plan can name just one stage. Only expand unambiguous lists of counts,
// never a question with dates, filters, a conversion rate or an additional instruction.
export function requestedStageCounts(question:string){
  const text=question.toLowerCase().normalize('NFC').replace(/[?.!]+$/,'').trim();
  if(!/^(?:có )?bao nhiêu đơn |^how many orders? /.test(text))return [];
  const parts=text.split(/ (?:và|and) |,\s*/);
  if(parts.length<2||parts.length>5)return [];
  const stages=new Set<string>();
  for(const part of parts){
    const name=part.replace(/^(?:(?:có )?bao nhiêu |how many )?(?:đơn hàng |đơn |orders? )?(?:đã |were |have been |reached )?/,'');
    const stage=Object.keys(stageNames).find(s=>s.toLowerCase()===name||stageNames[s].toLowerCase().replace(/^đã /,'')===name);
    if(stage)stages.add(stage);
    else if(['ký hợp đồng','hợp đồng đã ký','signed','signed a contract'].includes(name))stages.add('Contract signed');
    else if(name==='hoàn thành')stages.add('Completed');
    else return [];
  }
  return stages.size>1?[...stages]:[];
}

const states:Record<string,string[]>={AwaitingDigitalApproval:['Awaiting digital approval','Chờ duyệt thiết kế số'],DigitalDesignApproved:['Digital design approved, sample not started','Đã duyệt thiết kế số, chưa làm mẫu'],SampleInPreparation:['Sample in preparation','Đang làm mẫu'],SampleShipped:['Sample shipped','Đã gửi mẫu'],PendingContract:['Pending contract','Chờ hợp đồng'],AwaitingDeposit:['Awaiting deposit','Chờ đặt cọc'],Confirmed:['Confirmed, production not started','Đã xác nhận, chưa sản xuất'],InProduction:['In production','Đang sản xuất'],Shipped:['Shipped','Đang giao hàng'],DeliveredAwaitingBalance:['Delivered, awaiting balance','Đã giao, chờ thanh toán phần còn lại']};
export const queryStages=approvalStages.map((topic,i)=>({id:`stage_${i+1}`,topic}));
export const queryStates=Object.values(states).map(([topic],i)=>({id:`state_${i+1}`,topic}));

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

type Report='overview'|'ranking'|'funnel'|'waiting';
type Context={now:Date;periods:Period[];products:{id:string;product_id:string}[];filters:Filters;
  // The open report. A plan for exactly this context needs no confirmation.
  kind:'overview'|'funnel';window:{start_date:string;end_date:string};observation?:{mode:string;follow_up_days?:number}};
export type QueryPlan={report:Report;metrics:string[];stage:number|null;state:string|null;queries:URLSearchParams[];filters:Required<Filters>;sameContext:boolean;
  // Alias form with fixed dates, returned with a proposal and validated again when the Sales Admin confirms it.
  plan:{report:Report;metrics:string[];periods:{start:string;end:string}[];buyer_type:string;product:string;stage:string|null;state:string|null}};
export type PlanProblem='range'|'filter'|'one_period';

/** Returns null for any plan outside the allowlist, or the reason a well-formed plan cannot run. */
export function resolvePlan(raw:unknown,c:Context):QueryPlan|PlanProblem|null{
  if(!raw||typeof raw!=='object')return null;
  const p=raw as Payload;
  if(Object.keys(p).some(k=>!['report','metrics','periods','buyer_type','product','stage','state'].includes(k)))return null;
  if(typeof p.report!=='string'||!['overview','ranking','funnel','waiting'].includes(p.report))return null;
  const report=p.report as Report,journey=report==='funnel'||report==='waiting';
  if(!Array.isArray(p.metrics)||p.metrics.length>6||new Set(p.metrics).size!==p.metrics.length||p.metrics.some((m:unknown)=>typeof m!=='string'||!Object.hasOwn(metrics,m)))return null;
  if(!journey&&(!p.metrics.length||report==='ranking'&&p.metrics.some((m:string)=>!rankable.includes(m))))return null;
  if(!Array.isArray(p.periods)||p.periods.length<1||p.periods.length>2)return null;
  const stage=p.stage??null,state=p.state??null;
  const stageIndex=stage===null?null:queryStages.findIndex(x=>x.id===stage),stateIndex=state===null?null:queryStates.findIndex(x=>x.id===state);
  if(stageIndex===-1||stateIndex===-1||stage!==null&&report!=='funnel'||state!==null&&report!=='waiting')return null;
  const buyer=p.buyer_type==='current'?c.filters.buyer_type??null:p.buyer_type==='all'?null:p.buyer_type;
  if(buyer!==null&&(typeof buyer!=='string'||!Object.hasOwn(buyers,buyer)))return null;
  // A ranking always lists every product.
  const product=p.product==='all'||report==='ranking'?null:p.product==='current'?c.filters.product_id??null:c.products.find(x=>x.id===p.product)?.product_id;
  if(product===undefined)return null;
  const organization=c.filters.organization_id??null;
  // Order conversion has no buyer or organization filter: refuse instead of silently widening the question.
  if(journey&&(buyer!==null||organization!==null))return 'filter';
  if(p.periods.length===2&&(report==='ranking'||report==='waiting'))return 'one_period';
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
  const fixed=c.observation?.mode==='fixed_follow_up';
  return {report,metrics:journey?[]:p.metrics,stage:stageIndex,state:stateIndex===null?null:Object.keys(states)[stateIndex],filters:{buyer_type:buyer,product_id:product,organization_id:organization},
    sameContext:windows.length===1&&journey===(c.kind==='funnel')&&windows[0].start_date===c.window.start_date&&windows[0].end_date===c.window.end_date&&buyer===(c.filters.buyer_type??null)&&product===(c.filters.product_id??null),
    queries:windows.map(w=>new URLSearchParams({...w,...(product?{product_id:product}:{}),
      ...(journey?(fixed?{observation_mode:'fixed_follow_up',follow_up_days:String(c.observation!.follow_up_days)}:{}):{...(buyer?{buyer_type:buyer}:{}),...(organization?{organization_id:organization}:{})})})),
    plan:{report,metrics:journey?[]:p.metrics,periods:windows.map(w=>({start:w.start_date,end:shift(w.end_date,-1)})),buyer_type:buyer??'all',product:c.products.find(x=>x.product_id===product)?.id??'all',stage,state}};
}

const date=(d:string)=>d.split('-').reverse().join('/');
const periodLabel=(w:{start_date:string;end_date:string})=>`${date(w.start_date)} – ${date(shift(w.end_date,-1))}`;
function scope(plan:QueryPlan,products:Payload[],english:boolean){
  const f=plan.filters,journey=plan.report==='funnel'||plan.report==='waiting',t=(en:string,vi:string)=>english?en:vi;
  const product=f.product_id?products.find(x=>x.product_id===f.product_id)?.name??t('Selected product','Sản phẩm đang chọn'):t('All products','Tất cả sản phẩm');
  if(journey)return [t('Order journey','Hành trình đơn hàng'),product].join(' · ');
  return [product,f.buyer_type?buyers[f.buyer_type][english?0:1]:t('All buyer groups','Tất cả nhóm khách'),f.organization_id?t('One organization (as in the open report)','Một tổ chức (theo báo cáo đang mở)'):t('All organizations','Tất cả tổ chức')].join(' · ');
}
const blank={findings:[] as {kind:'fact';text:string;evidence:{label:string;value:string}[]}[],caveats:[] as string[],clarification:null};

/** MFG-11 US-4.2: a different context is shown first and queried only after the Sales Admin confirms it. */
export function proposeQuery(plan:QueryPlan,products:Payload[],english:boolean){
  return {...blank,answer_status:'proposal',proposal:{plan:plan.plan,periods:plan.queries.map(q=>periodLabel({start_date:q.get('start_date')!,end_date:q.get('end_date')!})),applied:scope(plan,products,english)}};
}

export function planProblem(problem:PlanProblem|'breakdown',english:boolean){
  const words={
    range:['Analytics covers the last 12 months only.','Analytics chỉ có dữ liệu trong 12 tháng gần nhất.'],
    filter:['The order journey cannot be filtered by buyer group or organization. Clear that filter and ask again.','Hành trình đơn hàng chưa lọc được theo nhóm khách hoặc tổ chức. Hãy bỏ bộ lọc đó rồi hỏi lại.'],
    one_period:['Rankings and waiting times cover one period at a time.','Xếp hạng và thời gian chờ chỉ xem được từng kỳ một.'],
    breakdown:['This breakdown is not supported yet. You can ask about a period, a product or a buyer group.','Trợ lý chưa tách được số liệu theo cách này. Bạn có thể hỏi theo kỳ, sản phẩm hoặc nhóm khách.'],
  }[problem];
  return {...blank,answer_status:'unsupported',caveats:[words[english?0:1]]};
}

/** Words the answer from saved reports, oldest first; a comparison reads the later period against the earlier one. */
export function renderQuery(plan:QueryPlan,reports:Payload[],english:boolean){
  const t=(en:string,vi:string)=>english?en:vi,locale=english?'en-GB':'vi-VN';
  const num=(v:number,digits=1)=>v.toLocaleString(locale,{maximumFractionDigits:digits}),pct=(v:number|null)=>v===null?'N/A':num(v*100)+'%';
  const label=(r:Payload)=>periodLabel(r.window),days=(r:Payload)=>(Date.parse(r.window.end_date)-Date.parse(r.window.start_date))/DAY;
  const latest=reports[reports.length-1],earlier=reports.length===2?reports[0]:null;
  const show=(id:string,v:number|null)=>v===null?t('unavailable','không có dữ liệu'):num(v)+(metrics[id].money?' ₫':'');
  const name=(id:string)=>t(metrics[id].en,metrics[id].vi);
  const wait=(seconds:number)=>seconds>=DAY/1000?num(seconds/86400)+t(' days',' ngày'):seconds>=3600?num(seconds/3600)+t(' h',' giờ'):seconds>=60?num(seconds/60)+t(' min',' phút'):num(seconds,0)+t(' s',' giây');
  const findings=[...blank.findings],caveats:string[]=[];
  const fact=(text:string,evidence:{label:string;value:string}[])=>findings.push({kind:'fact',text,evidence});

  if(plan.report==='overview')for(const id of plan.metrics){
    const value=(r:Payload)=>typeof r.metrics[metrics[id].field]==='number'?r.metrics[metrics[id].field] as number:null;
    const now=value(latest),before=earlier?value(earlier):null;
    let text=`${name(id)} (${label(latest)}): ${show(id,now)}.`;
    if(earlier){
      text+=` ${t('Earlier period','Kỳ trước đó')} (${label(earlier)}): ${show(id,before)}.`;
      if(now!==null&&before!==null){
        const change=now-before;
        // A percentage of a zero or negative base would mislead.
        const share=before>0?` (${num(Math.abs(change)/before*100)}%)`:'';
        text+=change?` ${change>0?t('Up','Tăng'):t('Down','Giảm')} ${show(id,Math.abs(change))}${share}.`:` ${t('No change','Không đổi')}.`;
      }
    }
    fact(text,reports.map(r=>({label:label(r),value:show(id,value(r))})));
  }
  if(plan.report==='ranking')for(const id of plan.metrics){
    const field=metrics[id].field,rows=(latest.by_product as Payload[]).filter(x=>x[field]!==0),head=`${name(id)} (${label(latest)}): `;
    if(rows.some(x=>x[field]===null)){fact(head+show(id,null)+'.',[]);continue;}
    if(!rows.length){fact(head+t('no product has any in this period.','không sản phẩm nào có số liệu trong kỳ.'),[]);continue;}
    rows.sort((a,b)=>b[field]-a[field]||String(a.name).localeCompare(String(b.name)));
    const top=rows.filter(x=>x[field]===rows[0][field]);
    fact(head+(top.length>1?t(`${top.length} products share the lead with `,`${top.length} sản phẩm cùng dẫn đầu với `):t(`${top[0].name} leads with `,`dẫn đầu là ${top[0].name} với `))+show(id,rows[0][field])+'.',
      rows.slice(0,10).map((x,i)=>({label:`${i+1}. ${x.name}`,value:show(id,x[field])})));
    if(rows.length>10)caveats.push(t(`${name(id)}: 10 of ${rows.length} products are listed.`,`${name(id)}: chỉ liệt kê 10 trong ${rows.length} sản phẩm.`));
  }
  if(plan.report==='funnel'){
    const stageName=(s:string)=>english?s:stageNames[s]??s,at=plan.stage??approvalStages.length-1;
    const reached=(r:Payload)=>`${pct(r.stages[at].overall_conversion)} (${num(r.stages[at].count)}/${num(r.eligible)} ${t('orders','đơn')})`;
    const now=latest.stages[at];
    let text=`${t('Reached','Đạt bước')} “${stageName(now.stage)}” (${label(latest)}): ${reached(latest)}.`;
    if(earlier){
      const before=earlier.stages[at];
      text+=` ${t('Earlier period','Kỳ trước đó')} (${label(earlier)}): ${reached(earlier)}.`;
      if(now.overall_conversion!==null&&before.overall_conversion!==null){
        const change=now.overall_conversion-before.overall_conversion;
        text+=change?` ${change>0?t('Up','Tăng'):t('Down','Giảm')} ${num(Math.abs(change)*100)} ${t('percentage points','điểm phần trăm')}.`:` ${t('No change','Không đổi')}.`;
      }
    }else if(plan.stage){
      text+=` ${t('From','Từ bước')} “${stageName(latest.stages[at-1].stage)}”: ${pct(now.step_conversion)}.`;
      if(now.transition_median_seconds!==null)text+=` ${t('Median time from that step','Thời gian trung vị từ bước đó')}: ${wait(now.transition_median_seconds)} (${num(now.transition_sample_size)} ${t('orders','đơn')}).`;
    }
    fact(text,plan.stage!==null?reports.map(r=>({label:label(r),value:reached(r)})):latest.stages.map((s:Payload,i:number)=>({label:stageName(s.stage),value:earlier?`${pct(earlier.stages[i].overall_conversion)} → ${pct(s.overall_conversion)}`:`${num(s.count)} · ${pct(s.overall_conversion)}`})));
    const steps=earlier||plan.stage!==null?[]:latest.stages.filter((s:Payload)=>s.step_conversion!==null),low=Math.min(...steps.map((s:Payload)=>s.step_conversion));
    if(steps.length&&low<1)fact(`${t('Lowest step conversion','Tỷ lệ chuyển tiếp thấp nhất')}: ${steps.filter((s:Payload)=>s.step_conversion===low).map((s:Payload)=>`“${stageName(latest.stages[latest.stages.indexOf(s)-1].stage)}” → “${stageName(s.stage)}” ${pct(low)} (${num(s.count)}/${num(s.previous_denominator)})`).join(', ')}.`,[]);
    caveats.push(latest.observation.mode==='fixed_follow_up'?t(`Each order is followed for ${latest.observation.follow_up_days} days; newer orders are left out.`,`Mỗi đơn được theo dõi ${latest.observation.follow_up_days} ngày; đơn chưa đủ thời gian không được tính.`)
      :t('Orders are followed until the report cutoff, so later orders had less time to progress.','Đơn được theo dõi đến lúc chốt báo cáo, nên đơn tạo sau có ít thời gian hơn để đi tiếp.'));
    const unknown=reports.reduce((n,r)=>n+r.unknown_coverage,0);
    if(unknown)caveats.push(t(`${num(unknown)} orders lack complete evidence and are not in these rates.`,`${num(unknown)} đơn thiếu bằng chứng nên không nằm trong các tỷ lệ này.`));
  }
  if(plan.report==='waiting'){
    const stateName=(s:string)=>states[s]?.[english?0:1]??s;
    const open=(latest.waiting.groups as Payload[]).filter(g=>!g.terminal&&(plan.state===null||g.status===plan.state)).sort((a,b)=>b.count-a.count);
    const measured=open.filter(g=>g.timed_count);
    const total=open.reduce((n,g)=>n+g.count,0),where=plan.state?` “${stateName(plan.state)}”`:'';
    fact(`${t('Orders created in','Đơn tạo trong')} ${label(latest)} ${t('and still waiting','và đang chờ')}${where}: ${num(total)}.`,
      open.map(g=>({label:stateName(g.status),value:`${num(g.count)} ${t('orders','đơn')} · ${g.timed_count?t('median ','trung vị ')+wait(g.median_seconds)+(g.timed_count<g.count?t(` (${num(g.timed_count)} measured)`,` (đo được ${num(g.timed_count)} đơn)`):''):t('time unknown','chưa đo được')}`})));
    if(measured.length){
      const longest=measured.reduce((a,b)=>b.median_seconds>a.median_seconds?b:a);
      fact(plan.state?`${t('Waiting time: shortest','Thời gian chờ: ngắn nhất')} ${wait(longest.min_seconds)}, ${t('median','trung vị')} ${wait(longest.median_seconds)}, ${t('longest','dài nhất')} ${wait(longest.max_seconds)} (${num(longest.timed_count)} ${t('measured orders','đơn đo được')}).`
        :`${t('Longest median wait','Nhóm chờ lâu nhất tính theo trung vị')}: “${stateName(longest.status)}”, ${wait(longest.median_seconds)} (${num(longest.timed_count)} ${t('measured orders','đơn đo được')}).`,[]);
    }
    const unknown=open.reduce((n,g)=>n+g.unknown_wait_count,0);
    if(unknown)caveats.push(t(`Waiting time is unknown for ${num(unknown)} orders.`,`Có ${num(unknown)} đơn chưa đủ dữ liệu để đo thời gian chờ.`));
    caveats.push(t('Waiting is counted from entry into the current state to the report cutoff.','Thời gian chờ tính từ lúc đơn vào trạng thái hiện tại đến lúc chốt báo cáo.'));
  }

  const journey=plan.report==='funnel'||plan.report==='waiting';
  if(earlier&&days(earlier)!==days(latest))caveats.push(t(`The periods differ in length: ${days(earlier)} and ${days(latest)} days.`,`Hai kỳ dài khác nhau: ${days(earlier)} ngày và ${days(latest)} ngày.`));
  if(reports.some(r=>r.window.end_date===r.window.available_end_exclusive))caveats.push(t('Figures include today, which is not over yet.','Số liệu có tính hôm nay, ngày chưa kết thúc.'));
  if(plan.metrics.some(id=>metrics[id].money)&&reports.some(r=>!String(r.coverage?.financial).startsWith('Complete')))caveats.push(t('Money figures are incomplete. See the source report for its coverage.','Số liệu tiền chưa đầy đủ. Xem phạm vi dữ liệu trong báo cáo nguồn.'));
  return {...blank,answer_status:'answered',findings,caveats,applied:scope(plan,latest.products??[],english),
    queried:reports.map(r=>({result_id:r.result_id,href:`/admin/analytics${journey?'/journey':''}?result_id=${r.result_id}`,label:label(r),observed_until:r.as_of,expires_at:r.expires_at}))};
}
