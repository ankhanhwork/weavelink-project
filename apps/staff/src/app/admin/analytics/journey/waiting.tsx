'use client';
import {useEffect,useState} from 'react';
import styles from '../overview.module.css';
export type WaitingSummary={unit:string;observed_until:string;total:number;groups:{status:string;count:number;terminal:boolean;timed_count:number;unknown_wait_count:number;median_seconds:number|null;min_seconds:number|null;max_seconds:number|null}[]};
type Row={order_id:string;status:string;entered_at:string|null;open_wait_seconds:number|null;coverage:string;source?:string;responsible?:string;cycle?:number;revisions?:{cycle:number|null;requested_at:string}[]};
// Readable durations: short synthetic transitions read as minutes, long waits as hours/days.
export const duration=(value:number|null)=>value===null?'N/A':value<60?'<1 min':value<3600?`${Math.round(value/60)} min`:value<86400?`${(value/3600).toFixed(1)} h`:`${(value/86400).toFixed(1)} days`;
export const words=(status:string)=>status.replace(/([a-z])([A-Z])/g,'$1 $2');
const stamp=(v:string)=>new Date(v).toLocaleString('en-GB',{timeZone:'Asia/Ho_Chi_Minh',day:'2-digit',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit'});
export function WaitingInventory({resultId,summary,state,onState}:{resultId:string;summary:WaitingSummary;state:string;onState:(value:string)=>void}){
 const [page,setPage]=useState(1),[data,setData]=useState<{rows:Row[];total:number}|null>(null),[error,setError]=useState(''),[retry,setRetry]=useState(0);
 useEffect(()=>{const abort=new AbortController();setData(null);setError('');
  void fetch(`/api/admin/analytics/waiting?${new URLSearchParams({result_id:resultId,page:String(page),...(state?{state}:{})})}`,{cache:'no-store',signal:abort.signal}).then(async response=>{const body=await response.json();if(!response.ok)throw Error(body.error?.message??'Unable to load waiting records.');if(!abort.signal.aborted)setData(body);}).catch(e=>{if(!abort.signal.aborted)setError(e.message);});return()=>abort.abort();
 },[resultId,state,page,retry]);
 const choose=(s:string)=>{onState(state===s?'':s);setPage(1);};
 return <div className={styles.grid2}>
  <section className={styles.panel}><div className={styles.panelHead}><h2>Current order states</h2><span className={styles.muted}>Unit: order · as of {stamp(summary.observed_until)}</span></div>
   <div className={styles.states} role="group" aria-label="Filter orders by current state">{summary.groups.map(g=><button key={g.status} type="button" aria-pressed={state===g.status} className={g.status==="Cancelled"?styles.terminal:g.terminal?styles.done:undefined} onClick={()=>choose(g.status)}>
    <span>{words(g.status)}{g.terminal?' (terminal)':''}</span><strong>{g.count}</strong><small>{g.terminal?'No open wait':`Median open ${duration(g.median_seconds)}${g.unknown_wait_count?` · ${g.unknown_wait_count} unknown`:''}`}</small>
   </button>)}</div>
   <p className={styles.muted}>ⓘ {summary.total} orders from the full observed cohort, including immature ones. Current states are not the unconverted remainder — do not add them to journey counts. Open age is time since the evidenced entry into the current state; sample transit is not customer approval delay.</p>
  </section>
  <section className={styles.panel}><div className={styles.panelHead}><h2>{state?`Orders in ${words(state)}`:'Orders in all current states'}</h2>{state&&<button type="button" className={styles.ghost} onClick={()=>choose(state)}>Show all</button>}</div>
   {error?<><p role="alert" className={styles.error}>{error}</p><button type="button" className={styles.ghost} onClick={()=>setRetry(n=>n+1)}>Retry saved orders</button></>:!data?<p role="status" className={styles.muted}>Loading saved orders…</p>:<>
    <div className={`${styles.table} ${styles.records}`} tabIndex={0} role="region" aria-label="Current state orders"><table><thead><tr><th scope="col">Order</th><th scope="col">Current state</th><th scope="col">Waiting age</th><th scope="col">Responsible party</th><th scope="col">Sample cycles</th><th scope="col">Evidence</th><th scope="col">Action</th></tr></thead><tbody>{data.rows.map(row=><tr key={row.order_id}><td>#{row.order_id.slice(0,8)}</td><td>{words(row.status)}</td><td>{duration(row.open_wait_seconds)}</td><td>{row.responsible??(row.coverage==='Terminal'?'Closed':'Responsibility unavailable')}</td><td>{row.cycle?`Cycle ${row.cycle}`:'Cycle unavailable'}{row.revisions?.map((revision,i)=><div key={i}>Revision of {revision.cycle??'unknown cycle'} · {stamp(revision.requested_at)}</div>)}{row.cycle&&row.cycle>1&&(row.revisions?.length??0)<row.cycle-1&&<div>Incomplete revision history</div>}</td><td>{row.source?words(row.source):'Event unavailable'} · {row.coverage}</td><td><a href={`/admin/orders/${row.order_id}`}>View order</a></td></tr>)}</tbody></table></div>
    {!data.total&&<p className={styles.muted}>No matching orders.</p>}
    <div className={styles.pager}><span>{data.total?`${(page-1)*25+1} – ${Math.min(page*25,data.total)} of ${data.total}`:'0 orders'}</span><span><button aria-label="Previous page" disabled={page===1} onClick={()=>setPage(p=>p-1)}>‹</button>{' '}<button aria-label="Next page" disabled={page*25>=data.total} onClick={()=>setPage(p=>p+1)}>›</button></span></div>
   </>}
  </section>
 </div>;
}
