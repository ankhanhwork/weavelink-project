'use client';
import {useEffect,useState} from 'react';
import { TableFooter } from "@weavelink/auth/table-footer";
import {StatusBadge} from '@weavelink/auth/status-badge';
import styles from '../overview.module.css';
export type WaitingSummary={unit:string;observed_until:string;total:number;approval_median_seconds?:number|null;approval_sample_size?:number;groups:{status:string;count:number;terminal:boolean;timed_count:number;unknown_wait_count:number;median_seconds:number|null;min_seconds:number|null;max_seconds:number|null}[]};
type Row={order_id:string;status:string;entered_at:string|null;open_wait_seconds:number|null;coverage:string;source?:string;responsible?:string;cycle?:number;approval_seconds?:number|null;approved_cycle_seconds?:number|null;revisions?:{cycle:number|null;requested_at:string;cycle_seconds?:number|null}[]};
// Readable durations: short synthetic transitions read as minutes, long waits as hours/days.
export const duration=(value:number|null)=>value===null?'N/A':value<60?'<1 min':value<3600?`${Math.round(value/60)} min`:value<86400?`${(value/3600).toFixed(1)} h`:`${(value/86400).toFixed(1)} days`;
export const words=(status:string)=>status.replace(/([a-z])([A-Z])/g,'$1 $2');
const stamp=(v:string)=>new Date(v).toLocaleString('en-GB',{timeZone:'Asia/Ho_Chi_Minh',day:'2-digit',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit'});
export function WaitingInventory({resultId,summary,state,onState}:{resultId:string;summary:WaitingSummary;state:string;onState:(state:string)=>void}){
 const [page,setPage]=useState(1),[data,setData]=useState<{rows:Row[];total:number}|null>(null),[error,setError]=useState(''),[retry,setRetry]=useState(0);
 useEffect(()=>{const abort=new AbortController();setData(null);setError('');
  void fetch(`/api/admin/analytics/waiting?${new URLSearchParams({result_id:resultId,page:String(page),...(state?{state}:{})})}`,{cache:'no-store',signal:abort.signal}).then(async response=>{const body=await response.json();if(!response.ok)throw Error(body.error?.message??'Unable to load waiting records.');if(!abort.signal.aborted)setData(body);}).catch(e=>{if(!abort.signal.aborted)setError(e.message);});return()=>abort.abort();
 },[resultId,state,page,retry]);
 const choose=(s:string)=>{onState(state===s?'':s);setPage(1);};
 return <div className={styles.stack}>
  <section className={styles.panel}>
   <div className={styles.panelHead}><h2>Current order states</h2><span className={styles.muted}>{summary.total} orders · As of {stamp(summary.observed_until)}</span></div>
   <div className={styles.states} role="group" aria-label="Filter orders by current state">
    {summary.groups.map(g=><button key={g.status} type="button" aria-pressed={state===g.status} className={g.status==='Cancelled'?styles.cancelledState:g.terminal?styles.closedState:undefined} onClick={()=>choose(g.status)}>
     <span className={styles.stateName}>{words(g.status)}</span>
     <strong>{g.count}</strong>
     {g.terminal?<small>Closed · No open wait</small>:<small>
      <span>Median wait <b>{duration(g.median_seconds)}</b></span>
      <span>Range {g.min_seconds===g.max_seconds?duration(g.min_seconds):`${duration(g.min_seconds)} – ${duration(g.max_seconds)}`}</span>
      <span>{g.timed_count} timed · {g.unknown_wait_count} unknown</span>
     </small>}
    </button>)}
   </div>
   <details className={`${styles.details} ${styles.stateNote}`}><summary>How waiting time is measured</summary>
    <p className={styles.muted}>Counts include all observed orders in the cohort, including immature ones. They are separate from stage conversion counts. Waiting time starts at the recorded entry into the current state. Sample transit and customer approval are measured separately.</p>
   </details>
  </section>
  <section className={styles.panel}><div className={styles.panelHead}><h2>{state?`Orders in ${words(state)}`:'Orders in all current states'}</h2>{state&&<button type="button" className={styles.ghost} onClick={()=>choose(state)}>Show all</button>}</div>
   {error?<><p role="alert" className={styles.error}>{error}</p><button type="button" className={styles.ghost} onClick={()=>setRetry(n=>n+1)}>Retry saved orders</button></>:!data?<p role="status" className={styles.muted}>Loading saved orders…</p>:<>
    <div className={`${styles.table} ${styles.records}`} tabIndex={0} role="region" aria-label="Current state orders">
     <table><thead><tr>{['Order','Current state','Waiting age','Responsible party','Sample cycles','Evidence'].map(h=><th key={h} scope="col">{h}</th>)}</tr></thead>
      <tbody>{data.rows.map(row=><tr key={row.order_id}>
       <th scope="row"><a href={`/admin/orders/${row.order_id}`} aria-label={`View order ${row.order_id.slice(0,8)}`}>#{row.order_id.slice(0,8)}</a></th>
       <td><StatusBadge status={row.status}/></td>
       <td data-label="Waiting age">{duration(row.open_wait_seconds)}</td>
       <td data-label="Responsible party">{row.responsible??(row.coverage==='Terminal'?'Closed':'Responsibility unavailable')}</td>
       <td data-label="Sample cycles"><div>{row.cycle?`Cycle ${row.cycle}`:'Cycle unavailable'}{row.revisions?.map((revision,i)=><div key={i}>Revision of {revision.cycle??'unknown cycle'} · {stamp(revision.requested_at)} · elapsed {duration(revision.cycle_seconds??null)}</div>)}{row.cycle&&row.cycle>1&&(row.revisions?.length??0)<row.cycle-1&&<div>Incomplete revision history</div>}<div>Creation to sample approval: {duration(row.approval_seconds??null)}</div>{row.approval_seconds!=null&&<div>Approved cycle: {duration(row.approved_cycle_seconds??null)}</div>}</div></td>
       <td data-label="Evidence">{row.source?words(row.source):'Event unavailable'} · {row.coverage}</td>
      </tr>)}</tbody>
     </table>
    </div>
    {!data.total&&<p className={styles.muted}>No matching orders.</p>}
    <TableFooter page={page} pageSize={25} total={data.total} onPage={setPage}/>
   </>}
  </section>
 </div>;
}
