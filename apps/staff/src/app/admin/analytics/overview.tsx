'use client';
import {useCallback,useContext,useEffect,useRef,useState,type CSSProperties} from 'react';
import {AnalyticsFilters} from './tab-filters';
import {reportingWindow} from '../../../../../../packages/domain/analytics/reporting-window';
import styles from './overview.module.css';
import {AnalyticsFrame} from './frame';
import {SupportingOrders} from './records';
import {BarChart,Donut,LineChart} from './charts';
import {Icon} from './icons';
type Day={date:string;orders:number;new_customers:number;revenue_vnd?:number;cash_vnd?:number;design_fee_revenue_vnd?:number};
type Result={result_id:string;generated_at:string;expires_at:string;replayed:boolean;window:{start_date:string;end_date:string;available_start:string;available_end_exclusive:string};filters:{buyer_type:string|null;product_id?:string|null;organization_id?:string|null};products?:{product_id:string;name:string}[];organizations?:{organization_id:string;name:string}[];as_of:string;dataset:string;metrics:{orders:number;cancellations:number;new_customers:number;revenue_vnd?:number|null;cash_vnd?:number|null;design_fee_revenue_vnd?:number|null};series:Day[];limitations:string[];supported_datasets?:string[]};
// Older saved results have no money fields: show Unavailable rather than zero.
const vnd=(v:number|null|undefined)=>typeof v==='number'?`${v<0?'-':''}₫${Math.abs(v).toLocaleString('en-US')}`:'Unavailable';
const shift=(date:string,days:number)=>new Date(Date.parse(`${date}T00:00:00Z`)+days*86400000).toISOString().slice(0,10);
const day=(date:string,opts:Intl.DateTimeFormatOptions={day:'numeric',month:'short'})=>new Date(`${date}T00:00:00Z`).toLocaleDateString('en-GB',{...opts,timeZone:'UTC'});
const stamp=(v:string)=>new Date(v).toLocaleString('en-GB',{timeZone:'Asia/Ho_Chi_Minh',day:'2-digit',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit'});
const buyerLabel=(b:string|null)=>b==='BusinessBuyer'?'Business buyers':b==='ResellerShop'?'Reseller shops':'All segments';
// Every local day of the window (missing days count zero), grouped into 1- or 7-day buckets from the window start.
function buckets(r:Result,size:number){
 const byDate=new Map(r.series.map(d=>[d.date,d])),out:{label:string;orders:number;new_customers:number;revenue:number;fee:number;cash:number}[]=[];
 for(let d=r.window.start_date,i=0;d<r.window.end_date&&i<400;d=shift(d,1),i++){
  const s=byDate.get(d),b=Math.floor(i/size);
  if(!out[b])out[b]={label:size===1?day(d):`${day(d,{day:'2-digit'})} – ${day([shift(d,size-1),shift(r.window.end_date,-1)].sort()[0])}`,orders:0,new_customers:0,revenue:0,fee:0,cash:0};
  out[b].orders+=s?.orders??0;out[b].new_customers+=s?.new_customers??0;out[b].revenue+=s?.revenue_vnd??0;out[b].fee+=s?.design_fee_revenue_vnd??0;out[b].cash+=s?.cash_vnd??0;
 }
 return out;
}
const sizes={Daily:1,Weekly:7} as const;
const D:Intl.DateTimeFormatOptions={day:'2-digit',month:'short',year:'numeric'};
const dot=(color:string)=>({'--c':color}) as CSSProperties;
export function AnalyticsOverview(){
  const [result,setResult]=useState<Result|null>(null),[start,setStart]=useState(''),[end,setEnd]=useState(''),[busy,setBusy]=useState(false),[error,setError]=useState('');
  const [buyer,setBuyer]=useState(''),[product,setProduct]=useState(''),[organization,setOrganization]=useState('');
  const [revenueBy,setRevenueBy]=useState<keyof typeof sizes>('Daily'),[cashBy,setCashBy]=useState<keyof typeof sizes>('Daily'),[ordersBy,setOrdersBy]=useState<keyof typeof sizes>('Weekly');
 const memory=useContext(AnalyticsFilters);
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
   if(updateInputs){
    const returning=!new URLSearchParams(query).has('result_id');
    const draft=returning?memory.current.overview?.draft:undefined;
    setStart(draft?.start??body.window.start_date);setEnd(draft?.end??shift(body.window.end_date,-1));setProduct(draft?.product??body.filters?.product_id??'');
    setBuyer(draft?.buyer??body.filters.buyer_type??'');setOrganization(draft?.organization??body.filters.organization_id??'');
   }
    }catch(e){if(!pending.signal.aborted)setError(e instanceof Error?e.message:'Could not load analytics.');}
    finally{if(!pending.signal.aborted)setBusy(false);}
  },[]);
  useEffect(()=>{
    const initial=new URLSearchParams(window.location.search).get('result_id');
    const initialQuery=initial?`?result_id=${encodeURIComponent(initial)}`:window.location.search;
    void load(initialQuery,true);
    const clear=()=>{controller.current?.abort();setResult(null);};
    const focus=()=>{if(savedQuery.current)void load(savedQuery.current);else void load(initialQuery,true);};
    const check=()=>{if(document.visibilityState==='hidden')clear();else focus();};
    // Blur alone keeps the figures (e.g. switching to a spreadsheet); hidden tabs clear and every return revalidates.
    window.addEventListener('focus',focus);document.addEventListener('visibilitychange',check);
    return()=>{controller.current?.abort();window.removeEventListener('focus',focus);document.removeEventListener('visibilitychange',check);};
  },[load]);
  useEffect(()=>{
    if(!result)return;
    const timer=setTimeout(()=>{
      setResult(null);setError('Result expired. Select Apply to create a new report.');
    },Math.max(0,Date.parse(result.expires_at)-Date.now()));
    return()=>clearTimeout(timer);
  },[result]);
  const clearFilters=()=>{
    const defaults=reportingWindow(new Date());
    setStart(defaults.start_date);setEnd(shift(defaults.end_date,-1));setProduct('');
    setBuyer('');setOrganization('');
    void load(`?${new URLSearchParams({start_date:defaults.start_date,end_date:defaults.end_date})}`);
  };
  const m=result?.metrics,money=typeof m?.revenue_vnd==='number';
  const revenue=m?.revenue_vnd??0,fee=m?.design_fee_revenue_vnd??0,productRevenue=revenue-fee;
  // MFG-11/S47: no share or donut when revenue is nonpositive or the components cannot form a valid share.
  const share=money&&revenue>0&&fee>=0&&fee<=revenue;
  const productName=result?.products?.find(p=>p.product_id===result.filters.product_id)?.name??(result?.filters.product_id?'Historical product':'All products');
  const period=result?`${day(result.window.start_date,{day:'2-digit',month:'short',year:'numeric'})} – ${day(shift(result.window.end_date,-1),{day:'2-digit',month:'short',year:'numeric'})}`:'';
  const select=(value:keyof typeof sizes,set:(v:keyof typeof sizes)=>void,label:string)=><select aria-label={label} value={value} onChange={e=>set(e.target.value as keyof typeof sizes)}>{Object.keys(sizes).map(s=><option key={s} value={s}>{s}</option>)}</select>;
  return <AnalyticsFrame tab="overview" tabFilters={{draft:{start,end,product,buyer,organization},query:applied.current,path:'/admin/analytics'}} resultId={result?.result_id??null} datasets={result?.supported_datasets??[]} chips={result?['Overview',period,productName,buyerLabel(result.filters.buyer_type)]:[]} suggestions={['Why is cash collected different from revenue?','How much of revenue is design fees?','Which week had the most new customers?']}>
    <form className={styles.stack} onSubmit={e=>{e.preventDefault();if(start&&end)void load(`?${new URLSearchParams({start_date:start,end_date:shift(end,1),...(buyer?{buyer_type:buyer}:{}),...(product?{product_id:product}:{}),...(organization?{organization_id:organization}:{})})}`);}}>
     <div className={`${styles.filters} ${styles.overviewFilters}`}>
      <div className={styles.field}><span id="overview-range">Date range</span>
       <details className={styles.rangePick}><summary className={styles.control} aria-describedby="overview-range"><Icon name="calendar"/><span>{start&&end?`${day(start,D)} – ${day(end,D)}`:'Choose dates'}</span><span className={styles.caret}><Icon name="chevron"/></span></summary>
        <div className={styles.menuBody}><label>From<input type="date" required value={start} min={result?.window.available_start} max={result?shift(result.window.available_end_exclusive,-1):undefined} onChange={e=>setStart(e.target.value)}/></label><label>Through (inclusive)<input type="date" required value={end} min={start||result?.window.available_start} max={result?shift(result.window.available_end_exclusive,-1):undefined} onChange={e=>setEnd(e.target.value)}/></label></div>
       </details></div>
      <label>Product<span className={styles.control}><Icon name="shirt"/><select className={`${styles.product} ${styles.ovProduct}`} value={product} onChange={e=>setProduct(e.target.value)}><option value="">All products</option>{result?.products?.map(p=><option key={p.product_id} value={p.product_id}>{p.name}</option>)}</select></span></label>
      <label>Buyer segment<span className={styles.control}><Icon name="users"/><select className={styles.segment} value={buyer} onChange={e=>setBuyer(e.target.value)}><option value="">All segments</option><option value="BusinessBuyer">Business buyers</option><option value="ResellerShop">Reseller shops</option></select></span></label>
      <label className={styles.grow}>Organization<span className={styles.control}><Icon name="building"/><select className={styles.fill} value={organization} onChange={e=>setOrganization(e.target.value)}><option value="">All organizations</option>{result?.organizations?.map(o=><option key={o.organization_id} value={o.organization_id}>{o.name} · {o.organization_id.slice(0,8)}</option>)}</select></span></label>
      <div className={styles.filterActions}>
       <button type="submit" className={styles.apply} disabled={busy}>Apply</button>
       <button className={styles.ghost} type="button" disabled={busy} onClick={clearFilters}>Clear filters</button>
      </div>
     </div>
     {result&&<dl className={styles.infoStrip}>
      <div><dt><Icon name="calendar"/>Period</dt><dd><strong>{period}</strong></dd><dd>Asia/Ho_Chi_Minh · today is partial</dd></div>
      <div><dt><Icon name="clock"/>Updated</dt><dd><strong>{stamp(result.as_of)}</strong></dd><dd>{result.replayed?'Saved snapshot replay':'New saved snapshot'}</dd></div>
      <div><dt><Icon name="database"/>Data</dt><dd><strong>{result.dataset}</strong></dd><dd>Payments and refunds are simulated</dd></div>
      <div><dt><Icon name="info"/>History</dt><dd><strong>Last 12 months</strong></dd><dd>Result expires {stamp(result.expires_at)}</dd></div>
     </dl>}
    </form>
    {busy&&<p role="status" className={styles.muted}>Loading authorized order history…</p>}
    {/* First load can take several seconds: show the report's shape instead of a blank page. */}
    {busy&&!result&&!error&&<div aria-hidden="true"><section className={styles.cards}>{[0,1,2,3].map(i=><article key={i} className={styles.skeletonCard}><div><i className={styles.skeleton} style={{width:'70%'}}/><i className={styles.skeleton} style={{width:'45%',height:22}}/></div><i className={styles.skeleton} style={{width:48,height:48,borderRadius:10}}/></article>)}</section><div className={styles.skeletonPanels}>{[0,1].map(i=><section key={i} className={styles.panel}><i className={styles.skeleton} style={{width:'35%'}}/><i className={styles.skeleton} style={{width:'25%',height:24}}/><i className={styles.skeleton} style={{height:180}}/></section>)}</div></div>}
    {error&&<p role="alert" className={styles.error}>{error} {result?'The previous result remains below; it has not been refreshed.':''}</p>}
    {result&&m&&<>
      <section className={styles.cards} aria-label="Key metrics">
        {([['Recognized order revenue',vnd(m.revenue_vnd),'receipt','#fff4d6','#946300'],['Cash collected',vnd(m.cash_vnd),'wallet','#e6f0ff','#2f80ed'],['Created orders',m.orders.toLocaleString(),'bag','#e3f7ea','#1f9d55'],['New customers',m.new_customers.toLocaleString(),'userPlus','#eeeafd','#6a5acd']] as const).map(([label,value,icon,bg,fg])=><article key={label}><div><h2>{label}</h2><strong>{value}</strong></div><span className={styles.icon} style={{background:bg,color:fg}} aria-hidden="true"><Icon name={icon} size={24}/></span></article>)}
      </section>
      <div className={styles.grid2}>
        <section className={styles.panel}><div className={styles.panelHead}><h2>Order revenue</h2>{select(revenueBy,setRevenueBy,'Order revenue interval')}</div><strong className={styles.big}>{vnd(m.revenue_vnd)}</strong>
          {money?<><BarChart label="Recognized order revenue by period" colors={['#14336b','#f4b400']} points={buckets(result,sizes[revenueBy]).map(b=>{const f=Math.min(Math.max(b.fee,0),Math.max(b.revenue,0));return {label:b.label,parts:b.revenue>=0?[b.revenue-f,f]:[0,0],neg:Math.min(0,b.revenue)};})}/>
          <ul className={styles.legend}><li style={dot('#14336b')}>Product revenue (excl. design fee)</li><li style={dot('#f4b400')}>Design fee (included)</li><li style={dot('#ef8a93')}>Net negative (refunds exceed revenue)</li></ul></>:<p className={styles.muted}>Unavailable in this older saved result. Refresh to create a new result.</p>}
        </section>
        <section className={styles.panel}><div className={styles.panelHead}><h2>Cash collected</h2>{select(cashBy,setCashBy,'Cash collected interval')}</div><strong className={styles.big}>{vnd(m.cash_vnd)}</strong>
          {money?<><BarChart label="Net cash collected by period" colors={['#2f80ed']} points={buckets(result,sizes[cashBy]).map(b=>({label:b.label,parts:[Math.max(0,b.cash)],neg:Math.min(0,b.cash)}))}/>
          <ul className={styles.legend}><li style={dot('#2f80ed')}>Accepted payments less refunds</li><li style={dot('#ef8a93')}>Net negative (refunds exceed payments)</li></ul></>:<p className={styles.muted}>Unavailable in this older saved result.</p>}
        </section>
      </div>
      <div className={styles.grid2}>
        <section className={`${styles.panel} ${styles.composition}`}><h2>Revenue composition (completed orders)</h2>
          <div className={styles.donutRow}>
            {share&&<Donut parts={[{value:productRevenue,color:'#14336b'},{value:fee,color:'#f4b400'}]} center={vnd(revenue)} sub="Total order revenue"/>}
            <table aria-label="Revenue composition"><thead><tr><th scope="col">Component</th><th scope="col">Amount</th><th scope="col">Share</th></tr></thead><tbody>
              <tr><td><span className={styles.dot} style={{background:'#14336b'}}/>Product revenue (excl. design fee)</td><td>{money?vnd(productRevenue):'Unavailable'}</td><td>{share?`${(productRevenue/revenue*100).toFixed(1)}%`:''}</td></tr>
              <tr><td><span className={styles.dot} style={{background:'#f4b400'}}/>Design fee (included)</td><td>{vnd(m.design_fee_revenue_vnd)}</td><td>{share?`${(fee/revenue*100).toFixed(1)}%`:''}</td></tr>
            </tbody></table>
          </div>
          {money&&!share&&<p className={styles.muted}>Shares are not shown because revenue is zero or negative, or its components do not form a valid share.</p>}
        </section>
        <div style={{display:'grid',gap:14}}>
          <aside className={styles.about}><h2>ⓘ About net revenue</h2><p>Net revenue can be negative when refunds exceed revenue (e.g. cancelled orders or post-completion refunds). This is expected and reflected in the charts and reports.</p></aside>
          <div className={styles.notes}>
            <section className={styles.panel}><h2 style={{fontSize:'.9rem'}}>Notes on calculations</h2><ul>
              <li>Recognized revenue = completed-order amounts less recognized refunds.</li>
              <li>Cash collected = accepted payments less refunds.</li>
              <li>Design fee is included in revenue, never added twice.</li>
              <li>Cancelled orders = orders created in this period and cancelled by the cutoff.</li>
            </ul></section>
            <div className={styles.stat}><span className={styles.icon} style={{background:'#fdecee',color:'#c0392b'}} aria-hidden="true">✕</span><div><span>Cancelled orders</span><strong>{m.cancellations.toLocaleString()}</strong></div></div>
          </div>
        </div>
      </div>
      <div className={styles.grid2}>
        <section className={styles.panel}><div className={styles.panelHead}><h2>Created orders and new customers</h2>{select(ordersBy,setOrdersBy,'Orders and customers interval')}</div>
          <LineChart label="Created orders and new customers by period" names={['Orders','Customers']} points={buckets(result,sizes[ordersBy]).map(b=>({label:b.label,a:b.orders,b:b.new_customers}))}/>
          <ul className={`${styles.legend} ${styles.lineLegend}`}><li style={dot('#14336b')}>Created orders (left axis)</li><li style={dot('#f4b400')}>New customers (right axis)</li></ul>
        </section>
      </div>
      <SupportingOrders key={`completed-${result.result_id}`} resultId={result.result_id} completed/>
      <SupportingOrders key={result.result_id} resultId={result.result_id}/>
      <details className={`${styles.panel} ${styles.details}`}><summary>Daily data table and coverage</summary>
        <p className={styles.muted}>{result.dataset} · {period} · Asia/Ho_Chi_Minh · Observed through {stamp(result.as_of)}; today is partial. Buyer segment: {buyerLabel(result.filters.buyer_type)} (new customers use their first order’s segment). Product: {productName} · Organization: {result.organizations?.find(o=>o.organization_id===result.filters.organization_id)?.name??(result.filters.organization_id?'Historical organization':'All organizations')} (matched by tax ID recorded when ordering).</p>
        <div className={`${styles.table} ${styles.matrix}`} tabIndex={0} role="region" aria-label="Daily metrics"><table><caption>Daily orders, first-time ordering customers and money (VND)</caption><thead><tr><th scope="col">Local date</th><th scope="col">Orders</th><th scope="col">New customers</th><th scope="col">Revenue</th><th scope="col">Net cash</th><th scope="col">Design fees</th></tr></thead><tbody>{result.series.map(d=><tr key={d.date}><th scope="row">{d.date}</th><td>{d.orders}</td><td>{d.new_customers}</td><td>{vnd(money?d.revenue_vnd:null)}</td><td>{vnd(money?d.cash_vnd:null)}</td><td>{vnd(money?d.design_fee_revenue_vnd:null)}</td></tr>)}</tbody></table></div>
        <ul>{result.limitations.map(l=><li key={l}>{l}</li>)}</ul>
        <p className={styles.muted}>Customer counts use all available order history to find each customer’s first order. Guest behavior is not collected.</p>
      </details>
    </>}
  </AnalyticsFrame>;
}
