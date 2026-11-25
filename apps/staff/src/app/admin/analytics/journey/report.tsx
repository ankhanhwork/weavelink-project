'use client';
import {useCallback,useContext,useEffect,useRef,useState} from 'react';
import {AnalyticsFilters} from '../tab-filters';
import {reportingWindow} from '../../../../../../../packages/domain/analytics/reporting-window';
import styles from '../overview.module.css';
import {AnalyticsFrame} from '../frame';
import {Icon} from '../icons';
import {WaitingInventory,duration,words} from './waiting';
import type {WaitingSummary} from './waiting';
const unitLabel:Record<string,string>={order:'Order',journey:'Journey intent',product_entry:'Product-page entry'},templateLabel:Record<string,string>={self_design:'Self-design',existing_design_checkout:'Existing-design checkout',design_service:'Design service'};
type Stage={stage:string;count:number;entry_denominator:number;previous_denominator:number|null;overall_conversion:number|null;step_conversion:number|null;not_yet_progressed:number|null;transition_median_seconds:number|null;transition_sample_size:number};
type Result={unit:string;template?:string;filters?:{product_id:string|null};products?:{product_id:string;name:string}[];result_id:string;expires_at:string;as_of:string;replayed:boolean;window:{start_date:string;end_date:string};observation:{mode:string;follow_up_days?:number};entries:number;eligible:number;immature:number|null;unknown_coverage:number;eligible_entry_from:string|null;eligible_entry_through:string|null;cohort_incomplete:boolean;effective_entry_end:string;stages:Stage[];limitations:string[];dataset:string;supported_datasets?:string[];waiting?:WaitingSummary;
 payment_attempts?:{purpose:string;status:string;count:number}[];linked_intents?:number;linked_orders?:number;collection_coverage?:string;first_recorded_entry?:string|null;first_recorded_intent?:string|null;service_detail?:Record<'requests'|'simple'|'complex'|'unassessed'|'fee_accepted'|'assigned'|'rejected'|'cancelled'|'repeat_orders',number>};
const shift=(date:string,n:number)=>new Date(Date.parse(`${date}T00:00:00Z`)+n*86400000).toISOString().slice(0,10);
const percent=(value:number|null)=>value===null?'N/A':`${(value*100).toFixed(1)}%`;
const stamp=(v:string)=>new Date(v).toLocaleString('en-GB',{timeZone:'Asia/Ho_Chi_Minh',day:'2-digit',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit'});
// Compact range for the cohort line: "17 Oct – 15 Nov 2026" when both ends share a year.
const span=(a:string,b:string)=>a.slice(0,4)===b.slice(0,4)?`${new Date(`${a}T00:00:00Z`).toLocaleDateString('en-GB',{day:'2-digit',month:'short',timeZone:'UTC'})} – ${day(b)}`:`${day(a)} – ${day(b)}`;
const day=(d:string)=>new Date(`${d}T00:00:00Z`).toLocaleDateString('en-GB',{day:'2-digit',month:'short',year:'numeric',timeZone:'UTC'});
// Order cohorts use the funnel API; journey-intent and product-entry cohorts use the intents API.
const endpoint=(unit:string)=>unit==='order'?'funnel':'intents';
function PaymentAttempts({attempts,purpose}:{attempts:Result['payment_attempts'];purpose:string}){
 const outcomes=attempts?.filter(a=>a.purpose===purpose);
 return <section><h3>{purpose==='DEPOSIT'?'Deposit':'Balance'} attempts</h3>
  <p>All observed orders in this cohort, including retries.</p>
  {outcomes?.length?<ul>{outcomes.map(a=><li key={a.status}>{a.status}: {a.count}</li>)}</ul>:<p>{outcomes?'No attempts recorded.':'Unavailable in this saved report.'}</p>}
 </section>;
}
export function OrderConversion({intents=false}:{intents?:boolean}){
 const [result,setResult]=useState<Result|null>(null),[error,setError]=useState(''),[busy,setBusy]=useState(false);
 const [start,setStart]=useState(''),[end,setEnd]=useState(''),[mode,setMode]=useState('as_of'),[days,setDays]=useState('7');
 const [waitingState,setWaitingState]=useState('');
 const [product,setProduct]=useState(''),[selected,setSelected]=useState<number|null>(null);
 const [unit,setUnit]=useState(intents?'journey':'order'),[template,setTemplate]=useState('self_design');
 const memory=useContext(AnalyticsFilters);
 const controller=useRef<AbortController|null>(null),saved=useRef(''),applied=useRef('');
 const load=useCallback(async(path:string,inputs=false)=>{
  controller.current?.abort();const abort=new AbortController();controller.current=abort;setBusy(true);setError('');
  try{
   const response=await fetch(`/api/admin/analytics/${path}`,{cache:'no-store',signal:abort.signal}),body=await response.json();
   if(abort.signal.aborted)return;
   if(!response.ok){if([401,403,410].includes(response.status))setResult(null);throw Error(body.error?.message??'Unable to load conversion.');}
   const ep=endpoint(body.unit),query=new URLSearchParams(window.location.search);
   const replay=query.get('result_id')===body.result_id;
   const stageKey=query.get('stage');
   let stage=replay?body.stages.findIndex((s:Stage)=>s.stage===stageKey):-1;
   if(replay&&stage<0&&stageKey!==null&&/^\d+$/.test(stageKey)&&Number(stageKey)<body.stages.length)stage=Number(stageKey);
   const state=replay&&body.waiting?.groups.some((g:WaitingSummary['groups'][number])=>g.status===query.get('waiting'))?query.get('waiting')??'':'';
   setResult(body);setSelected(stage<0?null:stage);setWaitingState(state);saved.current=`${ep}?result_id=${body.result_id}`;
   applied.current=`${ep}?${new URLSearchParams({start_date:body.window.start_date,end_date:body.window.end_date,observation_mode:body.observation.mode,...(body.filters?.product_id?{product_id:body.filters.product_id}:{}),...(ep==='intents'?{unit:body.unit,template:body.template}:{}),...(body.observation.mode==='fixed_follow_up'?{follow_up_days:String(body.observation.follow_up_days)}:{})})}`;
   const sourceQuery=new URLSearchParams({result_id:body.result_id});
   if(stage>=0)sourceQuery.set('stage',body.stages[stage].stage);
   if(state)sourceQuery.set('waiting',state);
   window.history.replaceState(null,'',`/admin/analytics/${ep==='intents'?'intents':'journey'}?${sourceQuery}`);
   if(inputs){
    const returning=!new URLSearchParams(path.split("?")[1]).has('result_id');
    const draft=returning?memory.current.journey?.draft:undefined;
    setStart(draft?.start??body.window.start_date);setEnd(draft?.end??shift(body.window.end_date,-1));setProduct(draft?.product??body.filters?.product_id??'');
    setMode(draft?.mode??body.observation.mode);setDays(draft?.days??String(body.observation.follow_up_days??7));setUnit(draft?.unit??body.unit);setTemplate(draft?.template??body.template??'self_design');
   }
  }catch(e){if(!abort.signal.aborted)setError(e instanceof Error?e.message:'Unable to load conversion.');}
  finally{if(!abort.signal.aborted)setBusy(false);}
 },[]);
 useEffect(()=>{
  const id=new URLSearchParams(window.location.search).get('result_id'),ep=intents?'intents':'funnel';
  const initialPath=id?`${ep}?result_id=${encodeURIComponent(id)}`:`${ep}${window.location.search}`;
  void load(initialPath,true);
  const clear=()=>{controller.current?.abort();setResult(null);};
  const focus=()=>{if(saved.current)void load(saved.current);else void load(initialPath,true);};
  const visibility=()=>{if(document.visibilityState==='hidden')clear();else focus();};
  // Blur alone keeps the figures (e.g. switching to a spreadsheet); hidden tabs clear and every return revalidates.
  window.addEventListener('focus',focus);document.addEventListener('visibilitychange',visibility);
  return()=>{controller.current?.abort();window.removeEventListener('focus',focus);document.removeEventListener('visibilitychange',visibility);};
 },[load,intents]);
 useEffect(()=>{if(!result)return;const timer=setTimeout(()=>{setResult(null);setError('Result expired. Select Apply to create a new report.');},Math.max(0,Date.parse(result.expires_at)-Date.now()));return()=>clearTimeout(timer);},[result]);
 const isIntent=unit!=='order';
  const clearFilters=()=>{
    const defaults=reportingWindow(new Date());
    setStart(defaults.start_date);setEnd(shift(defaults.end_date,-1));setProduct('');
    setMode('as_of');setDays('7');
    const params=new URLSearchParams({start_date:defaults.start_date,end_date:defaults.end_date,observation_mode:'as_of'});
    if(isIntent){params.set('unit',unit);params.set('template',template);}
    void load(`${endpoint(unit)}?${params}`);
  };
 const rememberSelection=(key:string,value:string)=>{
  const url=new URL(window.location.href);
  if(value)url.searchParams.set(key,value);else url.searchParams.delete(key);
  window.history.replaceState(null,'',url);
 };
 const chooseStage=(i:number)=>{if(result){rememberSelection('stage',result.stages[i].stage);setSelected(i);}};
 const chooseWaiting=(value:string)=>{rememberSelection('waiting',value);setWaitingState(value);};
 const stages=result?.stages??[];
 // Default detail: the transition with the lowest observed step conversion.
 const lowest=stages.reduce<number|null>((best,s,i)=>s.step_conversion!==null&&(best===null||s.step_conversion<stages[best].step_conversion!)?i:best,null);
 const pick=selected??lowest??(stages.length?stages.length-1:null),stage=pick===null?null:stages[pick],prev=pick?stages[pick-1]:null;
 const last=stages[stages.length-1],unitName=result?(result.unit==='order'?'orders':result.unit==='product_entry'?'product entries':'journeys'):'';
 const open=result?.waiting?.groups.filter(g=>!g.terminal).sort((a,b)=>b.count-a.count)[0];
 const productName=result?.filters?.product_id?(result.products?.find(p=>p.product_id===result.filters?.product_id)?.name??'Historical product'):'All products';
 return <AnalyticsFrame tab="journey" stage={stage?.stage} waitingState={waitingState} tabFilters={{draft:{start,end,product,mode,days,unit,template},query:applied.current.split('?')[1]??'',path:result&&result.unit!=='order'?'/admin/analytics/intents':'/admin/analytics/journey'}} resultId={result?.result_id??null} datasets={result?.supported_datasets??[]} chips={result?['Journey & conversion',`${day(result.window.start_date)} – ${day(shift(result.window.end_date,-1))}`,productName,unitLabel[result.unit]??result.unit]:[]} suggestions={['Which stage has the lowest observed conversion?','Where are orders currently waiting?']}>
  <form className={styles.stack} onSubmit={e=>{e.preventDefault();const ep=endpoint(unit);void load(`${ep}?${new URLSearchParams({start_date:start,end_date:shift(end,1),observation_mode:mode,...(product?{product_id:product}:{}),...(ep==='intents'?{unit,template}:{}),...(mode==='fixed_follow_up'?{follow_up_days:days}:{})})}`);}}>
   <div className={`${styles.filters} ${styles.journeyFilters}`}>
    <div className={styles.field}><span id="journey-range">Date range</span>
     <details className={styles.rangePick}><summary className={styles.control} aria-describedby="journey-range"><Icon name="calendar"/><span>{start&&end?`${day(start)} – ${day(end)}`:'Choose dates'}</span><span className={styles.caret}><Icon name="chevron"/></span></summary>
      <div className={styles.menuBody}><label>From<input type="date" required value={start} onChange={e=>setStart(e.target.value)}/></label><label>Through (inclusive)<input type="date" required value={end} min={start} onChange={e=>setEnd(e.target.value)}/></label></div>
     </details></div>
    <label className={styles.journeyProduct}>Product<span className={styles.control}><Icon name="shirt"/><select className={styles.product} value={product} onChange={e=>setProduct(e.target.value)}><option value="">All products</option>{result?.products?.map(p=><option key={p.product_id} value={p.product_id}>{p.name}</option>)}</select></span></label>
    <label>Unit<span className={styles.control}><Icon name="database"/><select value={unit} onChange={e=>{setUnit(e.target.value);if(e.target.value==='product_entry')setTemplate('self_design');}}><option value="order">Order</option><option value="journey">Journey</option><option value="product_entry">Product-page entry</option></select></span></label>
    {isIntent&&<label>Template<span className={styles.control}><Icon name="file"/><select value={template} onChange={e=>setTemplate(e.target.value)}><option value="self_design">Self-design</option><option value="existing_design_checkout" disabled={unit==='product_entry'}>Existing-design checkout</option><option value="design_service" disabled={unit==='product_entry'}>Design service</option></select></span></label>}
    <label>Observation<span className={styles.control}><Icon name="calendar"/><select value={mode} onChange={e=>setMode(e.target.value)}><option value="as_of">As of</option><option value="fixed_follow_up">Fixed follow-up</option></select></span></label>
    {mode==='fixed_follow_up'&&<label>Follow-up days<input type="number" required min="1" max="366" value={days} onChange={e=>setDays(e.target.value)}/></label>}
    <div className={styles.filterActions}>
     <button type="submit" className={styles.apply} disabled={busy}>Apply</button>
     <button className={styles.ghost} type="button" disabled={busy} onClick={clearFilters}>Clear filters</button>
    </div>
   </div>
   {result&&<dl className={styles.infoStrip}>
    <div><dt><Icon name="users"/>Scope</dt><dd><strong>Authenticated customers only</strong></dd><dd>Guest browsing is not tracked</dd></div>
    <div><dt><Icon name="calendar"/>Cohort</dt><dd><strong>{result.unit==='order'?'Orders created':result.unit==='product_entry'?'Entries':'Journey starts'} {span(result.window.start_date,shift(result.window.end_date,-1))}</strong></dd><dd>Observed through {stamp(result.as_of)}</dd></div>
    <div><dt><Icon name="database"/>Coverage</dt><dd><strong><i className={styles.dotStatus} style={{background:(result.unknown_coverage||(result.unit!=='order'&&result.template!=='design_service'))?'#e0a100':'#1f9d55'}} aria-hidden="true"/>{result.unit!=='order'&&result.template!=='design_service'?'Partial capture':result.unit==='order'?'Order records':'Committed requests'}</strong></dd><dd>{result.entries} entries · {result.eligible} eligible · {result.unknown_coverage} with unknown evidence</dd></div>
    <div title={`Reports cover the rolling last 12 calendar months. ${result.dataset}. This saved result expires ${stamp(result.expires_at)}.`}><dt><Icon name="clock"/>History</dt><dd><strong>Last 12 months</strong></dd><dd>Immature: {result.immature??'N/A in as-of mode'}</dd></div>
   </dl>}
  </form>
  {busy&&<p role="status" className={styles.muted}>Loading authorized conversion evidence…</p>}
  {error&&<p role="alert" className={styles.error}>{error} {result?'The previous snapshot remains displayed.':''}</p>}
  {result&&<>
   {result.unit!=='order'&&<p className={styles.muted}>{result.service_detail?'Design-service requests · every committed request counts.':'Partial captured-cohort report · collection is incomplete; rates do not represent all visitors.'} {result.collection_coverage} · Linked intents: {result.linked_intents} · Linked orders: {result.linked_orders}. {result.template!=='design_service'&&`Earliest captured ${result.unit==='product_entry'?'product entry':'intent'}: ${(result.unit==='product_entry'?result.first_recorded_entry:result.first_recorded_intent)?stamp((result.unit==='product_entry'?result.first_recorded_entry:result.first_recorded_intent)!):'none'}; this does not establish uninterrupted collection.`}</p>}
   {result.service_detail&&<p className={styles.muted}>Design requests: {result.service_detail.requests} · Simple {result.service_detail.simple} · Complex {result.service_detail.complex} · not yet assessed {result.service_detail.unassessed} · fee accepted {result.service_detail.fee_accepted} · assigned {result.service_detail.assigned} · rejected {result.service_detail.rejected} · cancelled {result.service_detail.cancelled} · later repeat orders {result.service_detail.repeat_orders}.</p>}
   <section className={styles.cards} aria-label="Cohort summary">
    {([[`Started ${unitName}`,result.entries.toLocaleString(),'entry','#e6f0ff','#2f80ed'],[`Eligible ${unitName}`,result.eligible.toLocaleString(),'eligible','#e6f0ff','#2f80ed'],[stages[1]?`Reached ${stages[1].stage.toLowerCase()}`:'Unknown evidence',stages[1]?`${stages[1].count} / ${stages[1].entry_denominator} · ${percent(stages[1].overall_conversion)}`:String(result.unknown_coverage),stages[1]?'milestone':'info','#e3f7ea','#1f9d55'],[last?`Reached ${last.stage.toLowerCase()}`:'Final stage',last?`${last.count} / ${last.entry_denominator} · ${percent(last.overall_conversion)}`:'N/A','flag','#fff4d6','#946300']] as const).map(([label,value,icon,bg,fg])=><article key={label}><span className={styles.icon} style={{background:bg,color:fg}} aria-hidden="true"><Icon name={icon} size={24}/></span><div style={{flex:1}}><h2>{label}</h2><strong>{value}</strong></div></article>)}
   </section>
   <div className={styles.funnelLayout}>
    <section className={styles.panel}><div className={styles.panelHead}><h2>End-to-end {result.unit==='order'?'order':'journey'} funnel</h2><span className={styles.muted}>All stages use the same scale (0 – {result.eligible} {unitName})</span></div>
     <div className={styles.table}><table className={styles.funnel} aria-label="Achieved stages; select a stage for detail"><thead><tr><th scope="col">#</th><th scope="col">Stage</th><th scope="col" className={styles.num}>{unitName[0]?.toUpperCase()+unitName.slice(1)}</th><th scope="col"><span className="visually-hidden">Bar</span></th><th scope="col" className={styles.num}>% of previous</th><th scope="col" className={styles.num}>% of cohort</th></tr></thead>
      <tbody>{stages.map((s,i)=><tr key={s.stage} aria-selected={i===pick} onClick={()=>chooseStage(i)}>
       <td>{i+1}</td><th scope="row"><button type="button" aria-pressed={i===pick} onClick={()=>chooseStage(i)}>{s.stage}</button></th><td className={styles.num}>{s.count}<span className={styles.mobileUnit}> {unitName}</span></td>
       <td className={styles.barCell}><div className={styles.track}><div className={`${styles.bar} ${i===pick?styles.barSelected:''}`} style={{width:`${result.eligible?s.count/result.eligible*100:0}%`}}/></div></td>
       <td className={styles.num}>{s.previous_denominator===null?'—':percent(s.step_conversion)}<span className={styles.mobileUnit}> of previous</span></td><td className={styles.num}>{percent(s.overall_conversion)}<span className={styles.mobileUnit}> of cohort</span></td>
      </tr>)}</tbody></table></div>
     <p className={styles.muted}>Each cohort unit counts once. Not-yet-progressed units are not classified as abandoned.</p>
    </section>
    <section className={`${styles.panel} ${styles.detail}`} aria-live="polite">
     {stage&&<><h2>{prev?`${prev.stage} → ${stage.stage}`:stage.stage}</h2>
      <strong className={styles.big}>{stage.count} / {stage.previous_denominator??stage.entry_denominator} · {percent(stage.previous_denominator===null?stage.overall_conversion:stage.step_conversion)}</strong>
      <p className={styles.muted}>{stage.not_yet_progressed??'N/A'} {unitName} not yet progressed</p>
      <p style={{margin:0}}>⏱ Completed-transition median<br/><strong>{duration(stage.transition_median_seconds)}</strong> · n={stage.transition_sample_size} {unitName}</p>
      {stage.stage==='Physical sample approved'&&<p>Order creation to sample approval, including rework: {duration(result.waiting?.approval_median_seconds??null)} median · n={result.waiting?.approval_sample_size??'N/A'} observed orders.</p>}
      {(stage.stage==='Deposit accepted'||stage.stage==='Completed')&&<PaymentAttempts attempts={result.payment_attempts} purpose={stage.stage==='Deposit accepted'?'DEPOSIT':'BALANCE'}/>}
     </>}
     {open&&result.waiting&&<><hr className={styles.rule}/><h2>Current order waiting</h2>
      <div className={styles.waitCard}><span aria-hidden="true">🗎</span><div><strong>{words(open.status)}</strong><br/><span className={styles.muted}>{open.count} orders · open-wait median {duration(open.median_seconds)}</span></div></div>
      <p className={styles.muted}>Largest open state in this cohort at {stamp(result.waiting.observed_until)}. Waiting age is separate from completed-transition time.</p></>}
     <p className={styles.notice}>ⓘ Not yet progressed does not mean abandoned.</p>
    </section>
   </div>
   {result.waiting&&<WaitingInventory key={`waiting-${result.result_id}`} resultId={result.result_id} summary={result.waiting} state={waitingState} onState={chooseWaiting}/>}
   <details className={`${styles.panel} ${styles.details}`}><summary>Full stage table, coverage and limitations</summary>
    <p className={styles.muted}>Applied: {unitLabel[result.unit]}{result.template?` · ${templateLabel[result.template]??result.template}`:''} · {productName} · {day(result.window.start_date)} – {day(shift(result.window.end_date,-1))} · {result.observation.mode==='as_of'?'As of cutoff (unequal follow-up)':`${result.observation.follow_up_days} calendar days per cohort unit`}. Entries observed through {stamp(result.effective_entry_end)}. Eligible entry range: {result.eligible_entry_from&&result.eligible_entry_through?`${stamp(result.eligible_entry_from)} – ${stamp(result.eligible_entry_through)}`:'N/A'}.</p>
    <div className={`${styles.table} ${styles.matrix}`} tabIndex={0} role="region" aria-label="Stage metrics"><table><caption>Same eligible cohort population at every stage</caption><thead><tr>{['Stage','Units','From previous','From entry','Not yet progressed','Median transition','Sample size'].map(h=><th scope="col" key={h}>{h}</th>)}</tr></thead><tbody>{stages.map(s=><tr key={s.stage}><th scope="row">{s.stage}</th><td>{s.count}</td><td>{percent(s.step_conversion)}{s.previous_denominator!==null&&` (${s.count}/${s.previous_denominator})`}</td><td>{percent(s.overall_conversion)} ({s.count}/{s.entry_denominator})</td><td>{s.not_yet_progressed??'N/A'}</td><td>{duration(s.transition_median_seconds)}</td><td>{s.transition_sample_size}</td></tr>)}</tbody></table></div>
    <ul>{result.limitations.map(l=><li key={l}>{l}</li>)}</ul>
   </details>
  </>}
 </AnalyticsFrame>;
}
