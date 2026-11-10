'use client';
import {useCallback,useEffect,useRef,useState} from 'react';
import styles from './overview.module.css';
import {ExportPanel} from './export-panel';
import {ExplainPanel} from './explain-panel';
import {SupportingOrders} from './records';
type Result={result_id:string;generated_at:string;expires_at:string;replayed:boolean;window:{start_date:string;end_date:string;available_start:string;available_end_exclusive:string};filters:{buyer_type:string|null;product_id?:string|null;organization_id?:string|null};products?:{product_id:string;name:string}[];organizations?:{organization_id:string;name:string}[];as_of:string;dataset:string;metrics:{orders:number;cancellations:number;new_customers:number;revenue_vnd?:number|null;cash_vnd?:number|null;design_fee_revenue_vnd?:number|null};series:{date:string;orders:number;new_customers:number;revenue_vnd?:number;cash_vnd?:number;design_fee_revenue_vnd?:number}[];limitations:string[]};
// Older saved results have no money fields: show Unavailable rather than zero.
const vnd=(v:number|null|undefined)=>typeof v==='number'?`${v.toLocaleString('vi-VN')} ₫`:'Unavailable';
const shift=(date:string,days:number)=>new Date(Date.parse(`${date}T00:00:00Z`)+days*86400000).toISOString().slice(0,10);
export function AnalyticsOverview(){
  const [result,setResult]=useState<Result|null>(null),[start,setStart]=useState(''),[end,setEnd]=useState(''),[busy,setBusy]=useState(false),[error,setError]=useState('');
  const [buyer,setBuyer]=useState(''),[product,setProduct]=useState(''),[organization,setOrganization]=useState('');
  const controller=useRef<AbortController|null>(null),applied=useRef(''),savedQuery=useRef('');
  const load=useCallback(async(query:string,updateInputs=false)=>{
    controller.current?.abort();const pending=new AbortController();controller.current=pending;
    setBusy(true);setError('');
    try {
      const response=await fetch(`/api/admin/analytics${query}`,{cache:'no-store',signal:pending.signal}),body=await response.json();
      if(pending.signal.aborted)return;
      if(!response.ok){if(response.status===401||response.status===403||response.status===410)setResult(null);throw Error(`${body.error?.message??'Could not load analytics.'}${body.error?.request_id?` Reference: ${body.error.request_id}`:''}`);}
      setResult(body);
      applied.current=`?${new URLSearchParams({start_date:body.window.start_date,end_date:body.window.end_date,...(body.filters.buyer_type?{buyer_type:body.filters.buyer_type}:{}),...(body.filters.product_id?{product_id:body.filters.product_id}:{}),...(body.filters.organization_id?{organization_id:body.filters.organization_id}:{})})}`;
      savedQuery.current=`?result_id=${body.result_id}`;
      window.history.replaceState(null,'',`/admin/analytics${savedQuery.current}`);
      if(updateInputs){setStart(body.window.start_date);setEnd(shift(body.window.end_date,-1));setBuyer(body.filters.buyer_type??'');setProduct(body.filters.product_id??'');setOrganization(body.filters.organization_id??'');}
    }catch(e){if(!pending.signal.aborted)setError(e instanceof Error?e.message:'Could not load analytics.');}
    finally{if(!pending.signal.aborted)setBusy(false);}
  },[]);
  useEffect(()=>{
    const initial=new URLSearchParams(window.location.search).get('result_id');
    void load(initial?`?result_id=${encodeURIComponent(initial)}`:'',true);
    const clear=()=>{controller.current?.abort();setResult(null);};
    const check=()=>{if(document.visibilityState==='hidden')clear();else void load(savedQuery.current||applied.current);};
    const focus=()=>{void load(savedQuery.current||applied.current);};
    // Blur alone keeps the figures (e.g. switching to a spreadsheet); hidden tabs clear and every return revalidates.
    window.addEventListener('focus',focus);document.addEventListener('visibilitychange',check);
    return()=>{controller.current?.abort();window.removeEventListener('focus',focus);document.removeEventListener('visibilitychange',check);};
  },[load]);
  useEffect(()=>{
    if(!result)return;
    const timer=setTimeout(()=>{
      setResult(null);setError('Result expired. Refresh the applied filters to create a new result.');
    },Math.max(0,Date.parse(result.expires_at)-Date.now()));
    return()=>clearTimeout(timer);
  },[result]);
  const dirty=!!result&&(start!==result.window.start_date||end!==shift(result.window.end_date,-1)||buyer!==(result.filters.buyer_type??'')||product!==(result.filters.product_id??'')||organization!==(result.filters.organization_id??''));
  const max=Math.max(1,...(result?.series.map(d=>d.orders)??[]));
  return <main className={styles.page}>
    <nav aria-label="Analytics reports"><a href="/admin/analytics" aria-current="page">Overview</a> · <a href="/admin/analytics/journey">Order conversion</a> · <a href="/admin/analytics/intents">Entry &amp; intent conversion</a></nav>
    <p className={styles.eyebrow}>Commercial / Analytics</p><h1>Business overview</h1>
    <p>Development preview · Synthetic classroom data; payments and refunds are simulated.</p>
    <form className={styles.filters} onSubmit={e=>{e.preventDefault();if(start&&end)void load(`?${new URLSearchParams({start_date:start,end_date:shift(end,1),...(buyer?{buyer_type:buyer}:{}),...(product?{product_id:product}:{}),...(organization?{organization_id:organization}:{})})}`);}}>
      <label>From<input type="date" required value={start} min={result?.window.available_start} max={result?shift(result.window.available_end_exclusive,-1):undefined} onChange={e=>setStart(e.target.value)}/></label>
      <label>Through (inclusive)<input type="date" required value={end} min={start||result?.window.available_start} max={result?shift(result.window.available_end_exclusive,-1):undefined} onChange={e=>setEnd(e.target.value)}/></label>
      <label>Product<select value={product} onChange={e=>setProduct(e.target.value)}><option value="">All historical products</option>{result?.products?.map(p=><option key={p.product_id} value={p.product_id}>{p.name}</option>)}</select></label>
      <label>Organization<select value={organization} onChange={e=>setOrganization(e.target.value)}><option value="">All organizations</option>{result?.organizations?.map(o=><option key={o.organization_id} value={o.organization_id}>{o.name} · {o.organization_id.slice(0,8)}</option>)}</select></label>
      <label>Buyer group<select value={buyer} onChange={e=>setBuyer(e.target.value)}><option value="">All buyer groups</option><option value="BusinessBuyer">Business buyers</option><option value="ResellerShop">Reseller shops</option></select></label>
      <button disabled={busy}>Apply</button><button type="button" disabled={busy} onClick={()=>void load(applied.current,!start)}>Refresh applied result</button>
    </form>
    {dirty&&<p role="status">Filters changed — select Apply to update the report.</p>}
    {busy&&<p role="status">Loading authorized order history…</p>}
    {error&&<p role="alert" className={styles.error}>{error} {result?'The previous result remains below; it has not been refreshed.':''}</p>}
    {result&&<>
      <p>{result.dataset} · {result.window.start_date} – {shift(result.window.end_date,-1)} · Asia/Ho_Chi_Minh</p>
      <p>Applied buyer group: {result.filters.buyer_type==='BusinessBuyer'?'Business buyers':result.filters.buyer_type==='ResellerShop'?'Reseller shops':'All buyer groups'}. New customers are filtered using their first order’s buyer group.</p>
      <p>Applied product: {result.products?.find(p=>p.product_id===result.filters.product_id)?.name??(result.filters.product_id?'Historical product':'All historical products')} · Organization: {result.organizations?.find(o=>o.organization_id===result.filters.organization_id)?.name??(result.filters.organization_id?'Historical organization':'All organizations')}. Organizations are matched by the tax ID recorded when ordering.</p>
      <p>Observed through {new Date(result.as_of).toLocaleString('en-GB',{timeZone:'Asia/Ho_Chi_Minh'})}. Today is partial.</p>
      <p>{result.replayed?'Saved snapshot replay':'New saved snapshot'} · Expires {new Date(result.expires_at).toLocaleString('en-GB',{timeZone:'Asia/Ho_Chi_Minh'})}. Refresh creates a new result; this page’s link reopens the saved values.</p>
      <ExportPanel key={result.result_id} resultId={result.result_id} datasets={(result as Result&{supported_datasets?:string[]}).supported_datasets??[]}/>

      <section className={styles.cards} aria-label="Key metrics">
        {[['Orders created',result.metrics.orders],['Cancelled from these orders',result.metrics.cancellations],['New ordering customers',result.metrics.new_customers],['Recognized revenue',vnd(result.metrics.revenue_vnd)],['Net cash collected',vnd(result.metrics.cash_vnd)],['Included design fees',vnd(result.metrics.design_fee_revenue_vnd)]].map(([label,value])=><article key={label}><h2>{label}</h2><strong>{typeof value==='number'?value.toLocaleString():value}</strong></article>)}
      </section>
      <section className={styles.panel}><h2>Orders created by day</h2><p>Counted by creation date. Days without entries contribute zero within the available database history.</p>
        {!result.series.length?<p>No matching orders in the available history.</p>:<><div className={styles.chart} aria-hidden="true">{result.series.map(d=><div key={d.date} className={styles.barRow}><span>{d.date}</span><div className={styles.bar} style={{width:`${d.orders/max*100}%`}}/><strong>{d.orders}</strong></div>)}</div>
        <div className={styles.table}><table><caption>Daily orders, first-time ordering customers and money (VND)</caption><thead><tr><th scope="col">Local date</th><th scope="col">Orders</th><th scope="col">New customers</th><th scope="col">Revenue</th><th scope="col">Net cash</th><th scope="col">Design fees</th></tr></thead><tbody>{result.series.map(d=><tr key={d.date}><th scope="row">{d.date}</th><td>{d.orders}</td><td>{d.new_customers}</td><td>{vnd(d.revenue_vnd)}</td><td>{vnd(d.cash_vnd)}</td><td>{vnd(d.design_fee_revenue_vnd)}</td></tr>)}</tbody></table></div></>}
      </section>
      <ExplainPanel resultId={result.result_id}/>
      <SupportingOrders key={result.result_id} resultId={result.result_id}/>
      <aside className={styles.panel}><h2>Coverage and definitions</h2><p>Cancellations refer to orders created in the selected period, using their state at the observed cutoff. Customer counts use all available order history to find each customer’s first order.</p><ul>{result.limitations.map(l=><li key={l}>{l}</li>)}</ul><p>Journey reports are under Order conversion and Entry &amp; intent conversion. Guest behavior is not collected.</p></aside>
    </>}
  </main>;
}
