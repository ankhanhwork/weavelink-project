'use client';
import {useCallback,useEffect,useRef,useState} from 'react';
import styles from '../overview.module.css';
import {ExportPanel} from '../export-panel';
import {ExplainPanel} from '../explain-panel';
import {WaitingInventory} from './waiting';
import type {WaitingSummary} from './waiting';
import {duration} from './waiting';
const unitLabel:Record<string,string>={journey:'Journey intent',product_entry:'Product-page entry'},templateLabel:Record<string,string>={self_design:'Self design',existing_design_checkout:'Existing-design checkout',design_service:'Design service'};
type Stage={stage:string;count:number;entry_denominator:number;previous_denominator:number|null;overall_conversion:number|null;step_conversion:number|null;not_yet_progressed:number|null;transition_median_seconds:number|null;transition_sample_size:number};
type Result={filters?:{product_id:string|null};products?:{product_id:string;name:string}[];result_id:string;expires_at:string;as_of:string;replayed:boolean;window:{start_date:string;end_date:string};observation:{mode:string;follow_up_days?:number};entries:number;eligible:number;immature:number|null;unknown_coverage:number;eligible_entry_from:string|null;eligible_entry_through:string|null;cohort_incomplete:boolean;effective_entry_end:string;stages:Stage[];limitations:string[];dataset:string};
const shift=(date:string,n:number)=>new Date(Date.parse(`${date}T00:00:00Z`)+n*86400000).toISOString().slice(0,10);
const percent=(value:number|null)=>value===null?'N/A':`${(value*100).toFixed(1)}%`;
export function OrderConversion({intents=false}:{intents?:boolean}){
 const [result,setResult]=useState<Result|null>(null),[error,setError]=useState(''),[busy,setBusy]=useState(false);
 const [start,setStart]=useState(''),[end,setEnd]=useState(''),[mode,setMode]=useState('as_of'),[days,setDays]=useState('7');
 const [product,setProduct]=useState('');
 const [unit,setUnit]=useState('journey'),[template,setTemplate]=useState('self_design');
 const controller=useRef<AbortController|null>(null),saved=useRef(''),applied=useRef('');
 const load=useCallback(async(query:string,inputs=false)=>{
  controller.current?.abort();const abort=new AbortController();controller.current=abort;setBusy(true);setError('');
  try{
   const response=await fetch(`/api/admin/analytics/${intents?'intents':'funnel'}${query}`,{cache:'no-store',signal:abort.signal}),body=await response.json();
   if(abort.signal.aborted)return;
   if(!response.ok){if([401,403,410].includes(response.status))setResult(null);throw Error(body.error?.message??'Unable to load conversion.');}
   setResult(body);saved.current=`?result_id=${body.result_id}`;
   applied.current=`?${new URLSearchParams({start_date:body.window.start_date,end_date:body.window.end_date,observation_mode:body.observation.mode,...(body.filters?.product_id?{product_id:body.filters.product_id}:{}),...(intents?{unit:body.unit,template:body.template}:{}),...(body.observation.mode==='fixed_follow_up'?{follow_up_days:String(body.observation.follow_up_days)}:{})})}`;
   window.history.replaceState(null,'',`/admin/analytics/${intents?'intents':'journey'}${saved.current}`);
   if(inputs){setProduct(body.filters?.product_id??'');setStart(body.window.start_date);setEnd(shift(body.window.end_date,-1));setMode(body.observation.mode);setDays(String(body.observation.follow_up_days??7));if(intents){setUnit(body.unit);setTemplate(body.template);}}
  }catch(e){if(!abort.signal.aborted)setError(e instanceof Error?e.message:'Unable to load conversion.');}
  finally{if(!abort.signal.aborted)setBusy(false);}
 },[intents]);
 useEffect(()=>{
  const id=new URLSearchParams(window.location.search).get('result_id');void load(id?`?result_id=${encodeURIComponent(id)}`:'',true);
  const clear=()=>{controller.current?.abort();setResult(null);};
  const focus=()=>{void load(saved.current||applied.current);};
  const visibility=()=>{if(document.visibilityState==='hidden')clear();else focus();};
  // Blur alone keeps the figures (e.g. switching to a spreadsheet); hidden tabs clear and every return revalidates.
    window.addEventListener('focus',focus);document.addEventListener('visibilitychange',visibility);
  return()=>{controller.current?.abort();window.removeEventListener('focus',focus);document.removeEventListener('visibilitychange',visibility);};
 },[load]);
 useEffect(()=>{if(!result)return;const timer=setTimeout(()=>{setResult(null);setError('Result expired. Refresh to create a new report.');},Math.max(0,Date.parse(result.expires_at)-Date.now()));return()=>clearTimeout(timer);},[result]);
 const context=result as (Result&{unit?:string;template?:string;linked_intents?:number;linked_orders?:number;collection_coverage?:string;first_recorded_entry?:string|null;first_recorded_intent?:string|null;service_detail?:Record<"requests"|"simple"|"complex"|"unassessed"|"fee_accepted"|"assigned"|"rejected"|"cancelled"|"repeat_orders",number>})|null;
 const dirty=result&&(product!==(result.filters?.product_id??'')||start!==result.window.start_date||end!==shift(result.window.end_date,-1)||mode!==result.observation.mode||(mode==='fixed_follow_up'&&Number(days)!==result.observation.follow_up_days)||(intents&&(unit!==context?.unit||template!==context?.template)));
 return <main className={styles.page}>
  <nav aria-label="Analytics reports"><a href="/admin/analytics">Overview</a> · <a href="/admin/analytics/journey" aria-current={!intents?'page':undefined}>Order conversion</a> · <a href="/admin/analytics/intents" aria-current={intents?'page':undefined}>Entry &amp; intent conversion</a></nav>
  <h1>{intents?'Entry & intent conversion':'Order lifecycle conversion'}</h1><p>{!intents?'Unit: orders · Authenticated customers only.':context?.template==='design_service'?'Design-service requests · Every committed request counts; authenticated customers only.':'Partial captured-cohort report · Authenticated customers only. Collection is incomplete; rates do not represent all visitors.'}</p>
  <form className={styles.filters} onSubmit={e=>{e.preventDefault();void load(`?${new URLSearchParams({start_date:start,end_date:shift(end,1),observation_mode:mode,...(product?{product_id:product}:{}),...(intents?{unit,template}:{}),...(mode==='fixed_follow_up'?{follow_up_days:days}:{})})}`);}}>
   {intents&&<><label>Unit<select value={unit} onChange={e=>{setUnit(e.target.value);if(e.target.value==='product_entry')setTemplate('self_design');}}><option value="journey">Journey intent</option><option value="product_entry">Product-page entry</option></select></label><label>Template<select value={template} onChange={e=>setTemplate(e.target.value)}><option value="self_design">Self design</option><option value="existing_design_checkout" disabled={unit==='product_entry'}>Existing-design checkout</option><option value="design_service" disabled={unit==='product_entry'}>Design service</option></select></label></>}
   <label>Product<select value={product} onChange={e=>setProduct(e.target.value)}><option value="">All products</option>{result?.products?.map(p=><option key={p.product_id} value={p.product_id}>{p.name}</option>)}</select></label>
   <label>From<input type="date" required value={start} onChange={e=>setStart(e.target.value)}/></label>
   <label>Through (inclusive)<input type="date" required value={end} min={start} onChange={e=>setEnd(e.target.value)}/></label>
   <label>Observation<select value={mode} onChange={e=>setMode(e.target.value)}><option value="as_of">Through the report cutoff</option><option value="fixed_follow_up">Same follow-up for every cohort unit</option></select></label>
   {mode==='fixed_follow_up'&&<label>Follow-up days<input type="number" required min="1" max="366" value={days} onChange={e=>setDays(e.target.value)}/></label>}
   <button disabled={busy}>Apply</button><button type="button" disabled={busy} onClick={()=>void load(applied.current,!start)}>Refresh applied result</button>
  </form>
  {dirty&&<p role="status">Filters changed — select Apply. The displayed report still uses the previous filters.</p>}
  {busy&&<p role="status">Loading authorized conversion evidence…</p>}
  {error&&<p role="alert" className={styles.error}>{error} {result?'The previous snapshot remains displayed.':''}</p>}
  {result&&<>
   <p>{result.dataset} · {intents?`Applied unit: ${unitLabel[context?.unit??'']??context?.unit} · ${templateLabel[context?.template??'']??context?.template} · Entries`:'Orders created'} {result.window.start_date} – {shift(result.window.end_date,-1)} · Asia/Ho_Chi_Minh.</p>
   {context?.service_detail&&<p>Design requests: {context.service_detail.requests} · Simple {context.service_detail.simple} · Complex {context.service_detail.complex} · not yet assessed {context.service_detail.unassessed} · fee accepted {context.service_detail.fee_accepted} · assigned {context.service_detail.assigned} · rejected {context.service_detail.rejected} · cancelled {context.service_detail.cancelled} · later repeat orders {context.service_detail.repeat_orders}.</p>}
   <p>Applied product: {result.filters?.product_id?(result.products?.find(p=>p.product_id===result.filters?.product_id)?.name??result.filters.product_id):'All products'}.</p>
   {intents&&<p>{context?.collection_coverage} · Linked intents: {context?.linked_intents} · Linked orders: {context?.linked_orders} (full observed cohort).</p>}
   {intents&&context?.template!=='design_service'&&<p>Earliest captured {context?.unit==='product_entry'?'product entry':'intent'}: {(context?.unit==='product_entry'?context.first_recorded_entry:context?.first_recorded_intent)?new Date((context?.unit==='product_entry'?context.first_recorded_entry:context?.first_recorded_intent)!).toLocaleString('en-GB',{timeZone:'Asia/Ho_Chi_Minh'}):'No captured evidence'}. This does not establish uninterrupted collection.</p>}
   <p>Applied observation: {result.observation.mode==='as_of'?'As of cutoff (unequal follow-up)':`${result.observation.follow_up_days} calendar days per cohort unit`}. Cutoff: {new Date(result.as_of).toLocaleString('en-GB',{timeZone:'Asia/Ho_Chi_Minh'})}. Today is partial.</p>
   <p>{result.replayed?'Saved snapshot replay':'New saved snapshot'} · Expires {new Date(result.expires_at).toLocaleString('en-GB',{timeZone:'Asia/Ho_Chi_Minh'})}.</p>
   <p>{result.cohort_incomplete?'Incomplete entry period':'Closed entry period'} · Entries observed through {new Date(result.effective_entry_end).toLocaleString('en-GB',{timeZone:'Asia/Ho_Chi_Minh'})}. Eligible observed entry range: {result.eligible_entry_from&&result.eligible_entry_through?`${new Date(result.eligible_entry_from).toLocaleString('en-GB',{timeZone:'Asia/Ho_Chi_Minh'})} – ${new Date(result.eligible_entry_through).toLocaleString('en-GB',{timeZone:'Asia/Ho_Chi_Minh'})}`:'N/A'}.</p>
   <section className={styles.cards} aria-label="Cohort coverage">{[['Entries',result.entries],['Eligible units',result.eligible],['Immature units',result.immature??'N/A'],['Unknown evidence',result.unknown_coverage]].map(([label,value])=><article key={label}><h2>{label}</h2><strong>{value}</strong></article>)}</section>
   <section className={styles.panel}><h2>Achieved stages</h2><p>Each cohort unit counts once. Not-yet-progressed units are not classified as abandoned.</p>
    <div className={styles.chart} aria-hidden="true">{result.stages.map(s=><div key={s.stage} className={`${styles.barRow} ${styles.stageRow}`}><span>{s.stage}</span><div className={styles.bar} style={{width:`${result.eligible?s.count/result.eligible*100:0}%`}}/><strong>{s.count}</strong></div>)}</div>
    <div className={styles.table} role="region" aria-label="Cohort conversion table" tabIndex={0}><table><caption>Same eligible cohort population at every stage</caption><thead><tr>{['Stage','Units','From previous','From entry','Not yet progressed','Median transition','Sample size'].map(h=><th scope="col" key={h}>{h}</th>)}</tr></thead><tbody>{result.stages.map(s=><tr key={s.stage}><th scope="row">{s.stage}</th><td>{s.count}</td><td>{percent(s.step_conversion)}{s.previous_denominator!==null&&` (${s.count}/${s.previous_denominator})`}</td><td>{percent(s.overall_conversion)} ({s.count}/{s.entry_denominator})</td><td>{s.not_yet_progressed??'N/A'}</td><td>{duration(s.transition_median_seconds)}</td><td>{s.transition_sample_size}</td></tr>)}</tbody></table></div>
   </section>{'waiting' in result&&<WaitingInventory key={`waiting-${result.result_id}`} resultId={result.result_id} summary={result.waiting as WaitingSummary}/>}<ExplainPanel resultId={result.result_id}/><ExportPanel key={result.result_id} resultId={result.result_id} datasets={'supported_datasets' in result?result.supported_datasets as string[]:[]}/><aside className={styles.panel}><h2>Coverage and limitations</h2><ul>{result.limitations.map(l=><li key={l}>{l}</li>)}</ul></aside>
  </>}
 </main>;
}
