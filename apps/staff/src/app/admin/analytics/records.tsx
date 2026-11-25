'use client';
import {useEffect,useState} from 'react';
import { TableFooter } from "@weavelink/auth/table-footer";
import {StatusBadge} from '@weavelink/auth/status-badge';
import styles from './overview.module.css';
type Row={order_id:string;created_at:string;completed_at:string;status:string;product_name:string;quantity:number;total:number|null};
export function SupportingOrders({resultId,completed=false}:{resultId:string;completed?:boolean}){
 const [page,setPage]=useState(1),[data,setData]=useState<{rows:Row[];total:number;date_basis:string}|null>(null),[error,setError]=useState(''),[retry,setRetry]=useState(0);
 useEffect(()=>{const abort=new AbortController();setData(null);setError('');void fetch(`/api/admin/analytics/records?result_id=${resultId}&page=${page}&basis=${completed?'completed':'created'}`,{signal:abort.signal,cache:'no-store'}).then(async r=>{const body=await r.json();if(!r.ok)throw Error(body.error?.message??'Unable to load records.');if(!abort.signal.aborted)setData(body);}).catch(e=>{if(!abort.signal.aborted)setError(e.message);});return()=>abort.abort();},[resultId,page,completed,retry]);
 return <section className={styles.panel}><h2>{completed?'Recent completed orders':'Orders created in this report'}</h2>{error?<p role="alert" className={styles.error}>{error} <button type="button" className={styles.ghost} onClick={()=>setRetry(n=>n+1)}>Retry</button></p>:!data?<p role="status" className={styles.muted}>Loading saved records…</p>:<>
  <p className={styles.tableNote}>{data.date_basis}</p>
  <div className={`${styles.table} ${styles.records}`} tabIndex={0} role="region" aria-label={completed?'Recent completed orders':'Orders created in this report'}>
   <table><thead><tr><th scope="col">Order</th><th scope="col">Status</th><th scope="col">Product</th><th scope="col">{completed?'Completed':'Created'}</th><th scope="col" className={styles.amount}>Order total (VND)</th></tr></thead>
    <tbody>{data.rows.map(r=><tr key={r.order_id}>
     <th scope="row"><a href={`/admin/orders/${r.order_id}`}>#{r.order_id.slice(0,8)}</a></th>
     <td><StatusBadge status={r.status}/></td>
     <td data-label="Product">{r.product_name} × {r.quantity}</td>
     <td data-label={completed?'Completed':'Created'}>{new Date(completed?r.completed_at:r.created_at).toLocaleDateString('en-GB',{timeZone:'Asia/Ho_Chi_Minh',day:'2-digit',month:'short',year:'numeric'})}</td>
     <td data-label="Order total" className={styles.amount}>{r.total==null?'Unavailable':`₫${r.total.toLocaleString('en-US')}`}</td>
    </tr>)}</tbody>
   </table>
  </div>
  {!data.total&&<p className={styles.muted}>No matching orders.</p>}
  <TableFooter page={page} pageSize={25} total={data.total} onPage={setPage}/>
 </>}</section>;
}
